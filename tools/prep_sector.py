"""Reusable CLI tool: fetch official 2025 annual reports from cninfo for any list of A-share stock codes
and generate a compact Markdown extraction pack + JSON prompt for low-token analysis.

Usage:
  py -3 tools/prep_sector.py <board_id> <code1> <code2> ...
Example:
  py -3 tools/prep_sector.py robotics 688017 300124 002747
"""
import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import requests
import pymupdf

ROOT = Path(__file__).resolve().parents[1]
WORK_DIR = ROOT / "tools" / "_sector_packs"


def strip_em(s):
    return (s or "").replace("<em>", "").replace("</em>", "").strip()


def query_ar(session, code, year="2025"):
    url = "http://www.cninfo.com.cn/new/hisAnnouncement/query"
    col = "sse" if code.startswith("6") else "szse"
    for kw in (f"{code} {year}年年度报告", f"{code} {year}年度报告", f"{code} 年度报告"):
        r = session.post(url, data={
            "pageNum": 1, "pageSize": 25, "column": col, "tabName": "fulltext",
            "searchkey": kw, "category": "category_ndbg_szsh;", "seDate": f"{int(year)+1}-01-01~{int(year)+1}-12-31",
        }, timeout=15)
        matches = []
        for a in (r.json().get("announcements") or []):
            if a.get("secCode") != code:
                continue
            title = strip_em(a.get("announcementTitle", ""))
            if year not in title or "年度报告" not in title:
                continue
            if any(b in title for b in ["摘要", "英文", "更正公告", "说明", "提示", "取消", "补充公告", "问询", "H股", "港股"]):
                continue
            matches.append({
                "secCode": code,
                "secName": strip_em(a.get("secName", code)),
                "title": title,
                "url": "https://static.cninfo.com.cn/" + a.get("adjunctUrl", ""),
                "time": a.get("announcementTime", 0),
            })
        if matches:
            matches.sort(key=lambda x: x["time"], reverse=True)
            return matches[0]
        time.sleep(0.15)
    return None


def compact(txt, limit=2200):
    return "\n".join(ln.strip() for ln in txt.splitlines() if ln.strip())[:limit]


def main():
    if len(sys.argv) < 3:
        print("Usage: py -3 tools/prep_sector.py <board_id> <code1> [code2 ...]")
        raise SystemExit(1)

    board = sys.argv[1]
    codes = [c.strip() for c in sys.argv[2:] if re.fullmatch(r"\d{6}", c.strip())]
    pack_dir = WORK_DIR / board
    pdf_dir = pack_dir / "pdfs"
    pdf_dir.mkdir(parents=True, exist_ok=True)

    session = requests.Session()
    session.headers.update({"User-Agent": "Mozilla/5.0", "Accept": "application/json"})

    found = []
    for code in codes:
        info = query_ar(session, code)
        if info:
            found.append(info)
            print(f"OK   {code} {info['secName']} -> {info['url']}")
        else:
            print(f"MISS {code}")
        time.sleep(0.12)

    (pack_dir / "catalog.json").write_text(json.dumps(found, ensure_ascii=False, indent=2), encoding="utf-8")

    def dl(item):
        p = pdf_dir / f"{item['secCode']}_{item['secName']}.pdf"
        if not p.exists() or p.stat().st_size < 100_000:
            r = requests.get(item["url"], headers={"User-Agent": "Mozilla/5.0"}, timeout=60)
            r.raise_for_status()
            p.write_bytes(r.content)
        return p

    with ThreadPoolExecutor(max_workers=6) as ex:
        list(ex.map(dl, found))

    digests = []
    for item in found:
        p = pdf_dir / f"{item['secCode']}_{item['secName']}.pdf"
        doc = pymupdf.open(p)
        scan = min(len(doc), 80)
        texts = {i + 1: doc[i].get_text("text") for i in range(scan)}
        flats = {k: re.sub(r"\s+", "", v) for k, v in texts.items()}
        fin = [i for i in range(1, min(28, scan) + 1) if "营业收入" in flats[i] and ("归属于上市公司股东的净利润" in flats[i] or "现金流量净额" in flats[i])][:2]
        rev = [i for i in range(9, scan + 1) if any(k in flats[i] for k in ("分产品", "营业收入构成", "分行业")) and ("占营业收入" in flats[i] or "毛利率" in flats[i])][:2]
        vol = [i for i in range(9, scan + 1) if "产销量情况分析" in flats[i] or ("生产量" in flats[i] and "销售量" in flats[i])][:1]
        lines = [
            f"## {item['secCode']} {item['secName']} (board={board})",
            f"- 标题：{item['title']}",
            f"- 链接：{item['url']}（共 {len(doc)} 页）",
            "### 财务原表",
            *[f"[PDF 第 {i} 页]\n{compact(texts[i], 2400)}" for i in fin],
            "### 分产品与产销量",
            *[f"[PDF 第 {i} 页]\n{compact(texts[i], 1400)}" for i in sorted(set(rev + vol))],
        ]
        doc.close()
        digests.append("\n".join(lines))

    out_md = pack_dir / f"{board}_digest.md"
    out_md.write_text("\n\n---\n\n".join(digests), encoding="utf-8")
    print(f"Wrote {out_md} ({len(found)} companies). Next: convert to JSON and run py -3 tools/import_companies.py <json_path>")


if __name__ == "__main__":
    main()
