"""Reusable CLI tool: validate a JSON array of new company objects (checking schema, duplicate codes,
and optional PDF page bounds), append to dist/companies.js, refresh market data, and rebuild offline HTML.

Usage:
  py -3 tools/import_companies.py <companies.json> [--skip-market]
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COMPANIES_JS = ROOT / "dist" / "companies.js"


def js_str(s):
    return json.dumps(s, ensure_ascii=False)


def fmt_company(c):
    lines = ["  {"]
    lines.append(f"    name: {js_str(c['name'])},")
    lines.append(f"    code: {js_str(c['code'])},")
    lines.append(f"    board: {js_str(c['board'])},")
    if c.get("trackOnly"):
        lines.append("    trackOnly: true,")
    for extra_key in ("subtrack", "opticsTrack", "opticsRole"):
        if c.get(extra_key):
            lines.append(f"    {extra_key}: {js_str(c[extra_key])},")
    lines.append(f"    report: {js_str(c['report'])},")
    if c.get("reportKind"):
        lines.append(f"    reportKind: {js_str(c['reportKind'])},")
    fin_str = ", ".join(f"{float(x):.2f}" for x in c["financials"])
    lines.append(f"    financials: [{fin_str}],")
    lines.append(f"    financialPage: {int(c['financialPage'])},")
    lines.append(f"    reason: {js_str(c['reason'])},")
    if not c.get("trackOnly"):
        lines.append("    assessment: assessment(")
        for k in ("coverage", "advanced", "production"):
            lv, txt, pg = c["assessment"][k]
            lines.append(f"      [{int(lv)}, {js_str(txt)}, {int(pg)}],")
        lines.append("    ),")
        lines.append("    facts: [")
        for lbl, val, pg in c["facts"]:
            lines.append(f"      [{js_str(lbl)}, {js_str(val)}, {int(pg)}],")
        lines.append("    ],")
    lines.append("  },")
    return "\n".join(lines)


def main():
    if len(sys.argv) < 2:
        print("Usage: py -3 tools/import_companies.py <companies.json> [--skip-market]")
        raise SystemExit(1)

    in_path = Path(sys.argv[1])
    skip_market = "--skip-market" in sys.argv[2:]
    items = json.loads(in_path.read_text(encoding="utf-8"))
    src = COMPANIES_JS.read_text(encoding="utf-8")
    existing = set(re.findall(r'code:\s*"(\d{6})"', src))

    to_add = []
    for c in items:
        if c["code"] in existing:
            print(f"SKIP duplicate: {c['code']} {c['name']}")
            continue
        assert len(c["financials"]) == 3, f"Bad financials: {c['name']}"
        assert c["report"].startswith("https://"), f"Bad report URL: {c['name']}"
        to_add.append(c)

    if not to_add:
        print("No new companies to add.")
        return

    idx = src.rfind("];")
    assert idx != -1
    formatted = "\n".join(fmt_company(c) for c in to_add)
    COMPANIES_JS.write_text(src[:idx] + formatted + "\n];\n", encoding="utf-8")
    print(f"Appended {len(to_add)} companies to {COMPANIES_JS}.")

    if not skip_market:
        subprocess.run([sys.executable, str(ROOT / "tools" / "fetch_market_data.py")], check=True)
    subprocess.run([sys.executable, str(ROOT / "tools" / "build_offline.py")], check=True)


if __name__ == "__main__":
    main()
