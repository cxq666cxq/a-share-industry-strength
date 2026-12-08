"""Build the static A-share market snapshot from Tencent and Eastmoney.

Run after the China market closes: py -3 tools/fetch_market_data.py
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
import json
from math import isfinite
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
import time

import requests

ROOT = Path(__file__).resolve().parents[1]
COMPANIES_JS = ROOT / "dist" / "companies.js"
OUT_JS = ROOT / "dist" / "market-data.js"
QUOTE_URL = "https://qt.gtimg.cn/q="
KLINE_URL = "https://proxy.finance.qq.com/ifzqgtimg/appstock/app/newfqkline/get"
REPORT_URL = "https://datacenter-web.eastmoney.com/api/data/v1/get"
HEADERS = {"User-Agent": "Mozilla/5.0"}


def candidate_report_periods(ref_date):
    """Return quarterly/annual report periods <= ref_date, newest first."""
    specs = [
        ("12-31", "年报"),
        ("09-30", "三季报"),
        ("06-30", "半年报"),
        ("03-31", "一季报"),
    ]
    ref_iso = ref_date.isoformat()
    periods = []
    for year in (ref_date.year, ref_date.year - 1):
        for mmdd, suffix in specs:
            rep = f"{year}-{mmdd}"
            if rep <= ref_iso:
                periods.append((rep, f"{year} {suffix}"))
    return periods[:6]


def candidate_annual_dates(ref_date):
    """Query recent 6 year-ends so each stock keeps its latest 4 reported annuals."""
    return [f"{year}-12-31" for year in range(ref_date.year - 5, ref_date.year + 1)]


def stock_symbol(code):
    return ("sh" if code.startswith("6") else "sz") + code


def exchange_board(code):
    if code.startswith("688"):
        return "上交所 · 科创板"
    if code.startswith("60"):
        return "上交所 · 主板"
    if code.startswith(("300", "301")):
        return "深交所 · 创业板"
    return "深交所 · 主板"


def numeric(value, digits=2, divisor=1):
    try:
        number = float(value)
    except (ValueError, TypeError):
        return None
    return round(number / divisor, digits) if isfinite(number) else None


def cap_band(cap):
    for lower, label in [
        (2000, "2,000 亿元及以上"),
        (1000, "1,000–2,000 亿元"),
        (500, "500–1,000 亿元"),
        (200, "200–500 亿元"),
        (100, "100–200 亿元"),
        (50, "50–100 亿元"),
    ]:
        if cap >= lower:
            return label
    return "50 亿元以下"


def get(url, **kwargs):
    for attempt in range(4):
        try:
            response = requests.get(url, headers=HEADERS, timeout=12, **kwargs)
            response.raise_for_status()
            return response
        except requests.RequestException:
            if attempt == 3:
                raise
            time.sleep(0.8 * (attempt + 1))


def fetch_quotes(codes):
    quotes = {}
    for start in range(0, len(codes), 35):
        symbols = {stock_symbol(code): code for code in codes[start:start + 35]}
        try:
            text = get(QUOTE_URL + ",".join(symbols)).content.decode("gb18030")
        except (requests.RequestException, UnicodeError) as error:
            print(f"Tencent quotes {start}: {error}")
            continue
        for symbol, body in re.findall(r'v_([a-z0-9]+)="([^"]*)"', text):
            parts = body.split("~")
            if len(parts) <= 46 or symbols.get(symbol) != parts[2]:
                continue
            try:
                timestamp = datetime.strptime(parts[30], "%Y%m%d%H%M%S")
            except ValueError:
                continue
            price = numeric(parts[3])
            if price is None or price <= 0:
                continue
            cap = numeric(parts[45])
            div_yield = numeric(parts[64], 2) if len(parts) > 64 else None
            if div_yield is not None and div_yield < 0:
                div_yield = None
            quotes[parts[2]] = {
                "tradeDate": timestamp.date().isoformat(),
                "quoteTime": timestamp.time().isoformat(),
                "price": price,
                "marketCap": cap,
                "capBand": cap_band(cap) if cap is not None and cap > 0 else None,
                "pe": numeric(parts[39]),  # TTM, as opposed to dynamic PE at 52
                "pb": numeric(parts[46]),
                "divYield": div_yield,  # TTM dividend yield (%)
                "_prevClose": numeric(parts[4]),
                "_dayHigh": numeric(parts[33]),
                "_dayLow": numeric(parts[34]),
            }
    return quotes


def fetch_52w(code, quote):
    """Use 52 calendar weeks of front-adjusted daily intraday highs and lows."""
    if quote["quoteTime"] < "15:00:00":
        return {}
    end = date.fromisoformat(quote["tradeDate"])
    start = end - timedelta(weeks=52) + timedelta(days=1)
    symbol = stock_symbol(code)
    try:
        payload = get(KLINE_URL, params={
            "param": f"{symbol},day,{start},{end},260,qfq",
        }).json().get("data") or {}
        history = payload.get(symbol) or {}
        rows = history.get("qfqday") or history.get("day") or []
        rows = [r for r in rows if start.isoformat() <= r[0] <= end.isoformat()]
        if rows and rows[-1][0] < end.isoformat() and numeric(rows[-1][2]) == quote.get("_prevClose"):
            dh, dl = quote.get("_dayHigh"), quote.get("_dayLow")
            if dh is not None and dl is not None and dl <= quote["price"] <= dh:
                rows.append([end.isoformat(), None, str(quote["price"]), str(dh), str(dl)])
        if not rows or rows[-1][0] != end.isoformat() or numeric(rows[-1][2]) != quote["price"]:
            raise ValueError("K-line closing price did not match quote date and price")
        high = round(max(float(r[3]) for r in rows), 2)
        low = round(min(float(r[4]) for r in rows), 2)
        if not isfinite(high) or not isfinite(low) or high <= 0 or not low <= quote["price"] <= high:
            raise ValueError("Invalid K-line range")
        return {
            "historyStart": rows[0][0],
            "historyDays": len(rows),
            "high52": high,
            "low52": low,
            "drawdown": round((quote["price"] / high - 1) * 100, 1),
        }
    except (requests.RequestException, ValueError, IndexError) as error:
        print(f"Tencent K-line {code}: {type(error).__name__} ({error if isinstance(error, ValueError) else 'request failed'})")
        return {}


def fetch_3y_weekly(code, quote, range52):
    """Use up to 3 years of front-adjusted weekly bars for valuation/price percentile."""
    if quote["quoteTime"] < "15:00:00":
        return {}
    end = date.fromisoformat(quote["tradeDate"])
    start = end - timedelta(days=365 * 3)
    symbol = stock_symbol(code)
    try:
        time.sleep(0.05)
        payload = get(KLINE_URL, params={
            "param": f"{symbol},week,{start},{end},165,qfq",
        }).json().get("data") or {}
        history = payload.get(symbol) or {}
        rows = history.get("qfqweek") or history.get("week") or []
        rows = [r for r in rows if start.isoformat() <= r[0] <= end.isoformat()]
        if len(rows) < 12:
            return {}
        closes = [float(r[2]) for r in rows]
        highs = [float(r[3]) for r in rows]
        lows = [float(r[4]) for r in rows]
        price = quote["price"]
        dh = quote.get("_dayHigh") or price
        dl = quote.get("_dayLow") or price
        last_dt = date.fromisoformat(rows[-1][0])
        if last_dt.isocalendar()[:2] == end.isocalendar()[:2]:
            closes[-1] = price
            highs[-1] = max(highs[-1], dh, price)
            lows[-1] = min(lows[-1], dl, price)
        else:
            closes.append(price)
            highs.append(max(dh, price))
            lows.append(min(dl, price))
        high3y = round(max(max(highs), price, range52.get("high52") or 0), 2)
        low3y = round(min(min(lows), price, range52.get("low52") or float("inf")), 2)
        if not isfinite(high3y) or not isfinite(low3y) or high3y <= 0 or not low3y <= price <= high3y:
            raise ValueError("Invalid 3Y weekly range")
        n = len(closes)
        below = sum(1 for c in closes if c < price)
        equal = sum(1 for c in closes if c == price)
        pct3y = max(0, min(100, round((below + 0.5 * max(0, equal - 1)) / max(1, n - 1) * 100)))
        return {
            "start3y": rows[0][0],
            "weeks3y": n,
            "low3y": low3y,
            "high3y": high3y,
            "pct3y": pct3y,
        }
    except (requests.RequestException, ValueError, IndexError) as error:
        print(f"Tencent 3Y week {code}: {type(error).__name__} ({error if isinstance(error, ValueError) else 'request failed'})")
        return {}


def fetch_price_history(code, quote):
    range52 = fetch_52w(code, quote)
    range3y = fetch_3y_weekly(code, quote, range52)
    return {**range52, **range3y}


def fetch_annual_history(codes, ref_date):
    """Fetch latest 4-year annual financial time series from Eastmoney."""
    annual_dates = candidate_annual_dates(ref_date)
    grouped = {code: {} for code in codes}
    dates_clause = ",".join(f"'{d}'" for d in annual_dates)
    for start in range(0, len(codes), 20):
        chunk = codes[start:start + 20]
        in_clause = ",".join(f'"{code}"' for code in chunk)
        try:
            payload = get(REPORT_URL, params={
                "reportName": "RPT_LICO_FN_CPD",
                "columns": "SECURITY_CODE,REPORTDATE,TOTAL_OPERATE_INCOME,PARENT_NETPROFIT,XSMLL,WEIGHTAVG_ROE",
                "filter": f"(SECURITY_CODE in ({in_clause}))(REPORTDATE in ({dates_clause}))",
                "pageSize": 200,
                "sortColumns": "SECURITY_CODE,REPORTDATE",
                "sortTypes": "1,1",
            }).json().get("result") or {}
        except (requests.RequestException, ValueError) as error:
            print(f"Eastmoney annual history {start}: {error}")
            continue
        for row in payload.get("data") or []:
            code = row.get("SECURITY_CODE")
            rep_date = (row.get("REPORTDATE") or "")[:10]
            if code not in grouped or rep_date not in annual_dates:
                continue
            rev = numeric(row.get("TOTAL_OPERATE_INCOME"), 2, 1e8)
            profit = numeric(row.get("PARENT_NETPROFIT"), 2, 1e8)
            if rev is None and profit is None:
                continue
            year = int(rep_date[:4])
            grouped[code][year] = [
                year,
                rev,
                profit,
                numeric(row.get("XSMLL"), 1),
                numeric(row.get("WEIGHTAVG_ROE"), 1),
            ]
    result = {}
    for code, by_year in grouped.items():
        series = [by_year[y] for y in sorted(by_year)][-4:]
        if len(series) >= 2:
            result[code] = {"hist": series}
    return result


def fetch_quarterly(codes, report_date, label):
    reports = {}
    for start in range(0, len(codes), 30):
        chunk = codes[start:start + 30]
        in_clause = ",".join(f'"{code}"' for code in chunk)
        try:
            payload = get(REPORT_URL, params={
                "reportName": "RPT_LICO_FN_CPD",
                "columns": ("SECURITY_CODE,REPORTDATE,NOTICE_DATE,TOTAL_OPERATE_INCOME,"
                            "YSTZ,PARENT_NETPROFIT,SJLTZ,XSMLL,WEIGHTAVG_ROE"),
                "filter": f"(SECURITY_CODE in ({in_clause}))(REPORTDATE='{report_date}')",
                "pageSize": 100,
            }).json().get("result") or {}
        except (requests.RequestException, ValueError) as error:
            print(f"Eastmoney reports {report_date} {start}: {error}")
            continue
        for row in payload.get("data") or []:
            code = row.get("SECURITY_CODE")
            if code not in chunk or (row.get("REPORTDATE") or "")[:10] != report_date:
                continue
            reports[code] = {
                "qPeriod": label,
                "qReportDate": report_date,
                "qDisclosureDate": (row.get("NOTICE_DATE") or "")[:10] or None,
                "qRev": numeric(row.get("TOTAL_OPERATE_INCOME"), divisor=1e8),
                "qRevYoy": numeric(row.get("YSTZ"), 1),
                "qProfit": numeric(row.get("PARENT_NETPROFIT"), divisor=1e8),
                "qProfitYoy": numeric(row.get("SJLTZ"), 1),
                "grossMargin": numeric(row.get("XSMLL"), 1),
                "roe": numeric(row.get("WEIGHTAVG_ROE"), 1),
            }
    return reports


def main():
    source = COMPANIES_JS.read_text(encoding="utf-8")
    codes = list(dict.fromkeys(re.findall(r'code:\s*"(\d{6})"', source)))
    quotes = fetch_quotes(codes)
    if not quotes:
        raise SystemExit("No Tencent quotes received. The existing snapshot was kept.")

    snapshot_date = max(row["tradeDate"] for row in quotes.values())
    ref_date = date.fromisoformat(snapshot_date)

    # Pick the newest report period disclosed by at least 50% of companies as the primary
    # period (prevents early-bird disclosures from emptying comparable YoY across the dashboard),
    # then backfill any remaining companies from older periods.
    reports = {}
    primary_found = False
    for report_date, label in candidate_report_periods(ref_date):
        missing = [code for code in codes if code not in reports]
        if not missing:
            break
        batch = fetch_quarterly(missing, report_date, label)
        if not primary_found:
            if len(batch) < len(codes) * 0.5:
                continue
            primary_found = True
        reports.update(batch)
    if not reports:
        raise SystemExit("No Eastmoney reports received. The existing snapshot was kept.")

    annual_hist = fetch_annual_history(codes, ref_date)

    with ThreadPoolExecutor(max_workers=3) as workers:
        ranges = dict(zip(quotes, workers.map(fetch_price_history, quotes, quotes.values())))
    if not any("high52" in r for r in ranges.values()):
        raise SystemExit("No matching Tencent daily prices received. The existing snapshot was kept.")

    merged = {}
    for code in codes:
        entry = {
            "exchange": exchange_board(code),
            **quotes.get(code, {}),
            **ranges.get(code, {}),
            **reports.get(code, {}),
            **annual_hist.get(code, {}),
        }
        merged[code] = {key: value for key, value in entry.items() if value is not None and not key.startswith("_")}

    raw_json = json.dumps(merged, ensure_ascii=False, indent=2)
    # Compact each 5-element hist tuple [year, rev, profit, gm, roe] onto one line
    raw_json = re.sub(
        r"\[\n\s+(20\d{2}),\n\s+([^,\n]+),\n\s+([^,\n]+),\n\s+([^,\n]+),\n\s+([^\n]+)\n\s+\]",
        r"[\1, \2, \3, \4, \5]",
        raw_json,
    )
    js = (
        f'export const marketSnapshotDate = "{snapshot_date}";\n\n'
        f"export const marketData = {raw_json};\n"
    )
    with NamedTemporaryFile("w", encoding="utf-8", newline="\n", dir=OUT_JS.parent, delete=False) as temp:
        temp.write(js)
    Path(temp.name).replace(OUT_JS)
    print(f"{len(codes)} codes: {len(quotes)} quotes, {sum(1 for r in ranges.values() if 'high52' in r)} verified 52w, "
          f"{sum(1 for r in ranges.values() if 'pct3y' in r)} 3y pct, {len(reports)} Q-reports, "
          f"{len(annual_hist)} 4Y hist. Snapshot {snapshot_date}.")


if __name__ == "__main__":
    main()
