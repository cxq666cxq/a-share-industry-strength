"""Verify LLM/DeepSeek-extracted annual report JSON batches against official PDFs.

Reusable maintenance script for future annual-report rollovers or sector expansions.

Examples:
    py -3 tools/audit_pack.py --pack ../deepseek_tmt_pack
    py -3 tools/audit_pack.py --pack ../deepseek_tmt_pack --pdfs /path/to/pdfs --allow-existing
"""
import argparse
import glob
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
COMPANIES_JS = ROOT / "dist" / "companies.js"


def load_json_file(path):
    raw = Path(path).read_text(encoding="utf-8").strip()
    if raw.startswith("```"):
        raw = re.sub(r"^```[a-zA-Z]*\s*", "", raw)
        raw = re.sub(r"\s*```$", "", raw)
    data = json.loads(raw)
    if not isinstance(data, list):
        raise ValueError(f"{path}: expected top-level JSON array")
    return data


def nums_in(text):
    cleaned = text.replace(",", "").replace("，", "")
    return [float(m) for m in re.findall(r"-?\d+(?:\.\d+)?", cleaned)]


def match_yi(val, nums):
    """Match a value in CNY 亿元 against raw PDF numbers in 元/千元/万元/百万元/亿元."""
    if val is None:
        return None
    for scale in (1e8, 1e5, 1e4, 1e2, 1.0):
        target = val * scale
        tol = max(abs(target) * 0.003, 0.02 * scale)
        if any(abs(n - target) <= tol for n in nums):
            return scale
    return None


def load_existing_metadata():
    src = COMPANIES_JS.read_text(encoding="utf-8")
    existing_codes = set(re.findall(r'\bcode["\']?\s*:\s*"(\d{6})"', src))
    boards_block = re.search(r"export const boards = \{([\s\S]*?)\n\};", src)
    valid_boards = set(re.findall(r'^\s*"?([a-z0-9-]+)"?:\s*\{', boards_block.group(1), re.M)) if boards_block else set()
    return existing_codes, valid_boards


def index_pdfs(pdf_dir):
    mapping = {}
    if not pdf_dir:
        return mapping
    for p in Path(pdf_dir).glob("*.pdf"):
        m = re.search(r"(\d{6})", p.name)
        if m:
            mapping[m.group(1)] = p
    return mapping


def main():
    parser = argparse.ArgumentParser(description="Audit annual report JSON pack against schema and optional PDFs.")
    parser.add_argument("--pack", required=True, help="Directory containing res*.json files")
    parser.add_argument("--pattern", default="res*.json", help="Glob pattern inside --pack (default: res*.json)")
    parser.add_argument("--pdfs", default=None, help="Optional directory containing <code_name>.pdf files for page & financial verification")
    parser.add_argument("--allow-existing", action="store_true", help="Allow stock codes already in dist/companies.js (e.g. annual rollover)")
    parser.add_argument("--allow-new-boards", action="store_true", help="Allow board IDs not yet registered in dist/companies.js")
    args = parser.parse_args()

    pack_dir = Path(args.pack)
    files = sorted(glob.glob(str(pack_dir / args.pattern)))
    if not files:
        raise SystemExit(f"No files matching {args.pattern} found in {pack_dir}")

    existing_codes, valid_boards = load_existing_metadata()
    pdf_map = index_pdfs(args.pdfs)
    pymupdf = None
    if pdf_map:
        import pymupdf as _pymupdf
        pymupdf = _pymupdf

    items = []
    for fpath in files:
        batch = load_json_file(fpath)
        print(f"Loaded {Path(fpath).name}: {len(batch)} companies")
        items.extend(batch)

    seen = set()
    structural_errors = []
    page_errors = []
    fin_errors = []

    for it in items:
        code = str(it.get("code", ""))
        name = str(it.get("name", ""))
        board = str(it.get("board", ""))
        if not re.fullmatch(r"\d{6}", code):
            structural_errors.append(f"Invalid code: {code} ({name})")
        if code in seen:
            structural_errors.append(f"Duplicate code in pack: {code} ({name})")
        seen.add(code)
        if not args.allow_existing and code in existing_codes:
            structural_errors.append(f"Already in dist/companies.js: {code} ({name})")
        if not args.allow_new_boards and valid_boards and board not in valid_boards:
            structural_errors.append(f"Unknown board '{board}' for {code} ({name})")

        fin = it.get("financials")
        if not (isinstance(fin, list) and len(fin) == 3 and all(isinstance(v, (int, float)) for v in fin)):
            structural_errors.append(f"Invalid financials for {code} ({name}): {fin}")
        fp = it.get("financialPage")
        if not (isinstance(fp, int) and fp >= 1):
            structural_errors.append(f"Invalid financialPage for {code} ({name}): {fp}")

        assess = it.get("assessment") or {}
        for dim in ("coverage", "advanced", "production"):
            val = assess.get(dim)
            if not (isinstance(val, list) and len(val) == 3 and isinstance(val[0], int) and 0 <= val[0] <= 5 and isinstance(val[1], str) and val[1].strip() and isinstance(val[2], int) and val[2] >= 1):
                structural_errors.append(f"Invalid assessment.{dim} for {code} ({name})")

        facts = it.get("facts")
        if not (isinstance(facts, list) and len(facts) >= 1):
            structural_errors.append(f"Missing facts for {code} ({name})")
        else:
            for idx, row in enumerate(facts):
                if not (isinstance(row, list) and len(row) == 3 and isinstance(row[2], int) and row[2] >= 1):
                    structural_errors.append(f"Invalid facts[{idx}] for {code} ({name})")

        if pymupdf and code in pdf_map:
            doc = pymupdf.open(pdf_map[code])
            n_pages = len(doc)
            cited = [fp] + [assess[k][2] for k in ("coverage", "advanced", "production") if k in assess] + [r[2] for r in (facts or []) if isinstance(r, list) and len(r) == 3]
            for pg in cited:
                if not isinstance(pg, int) or pg < 1 or pg > n_pages:
                    page_errors.append(f"{code} {name}: page {pg} out of 1..{n_pages}")
            if isinstance(fp, int) and 1 <= fp <= n_pages and isinstance(fin, list) and len(fin) == 3:
                window = "\n".join(doc[p - 1].get_text("text") for p in range(max(1, fp - 1), min(n_pages, fp + 2) + 1))
                ns = nums_in(window)
                ms = [match_yi(v, ns) for v in fin]
                if any(m is None for m in ms):
                    first45 = "\n".join(doc[p].get_text("text") for p in range(min(45, n_pages)))
                    ms45 = [match_yi(v, nums_in(first45)) for v in fin]
                    fin_errors.append(f"{code} {name} p{fp}: fin={fin}, local={ms}, first45={ms45}")
            doc.close()

    print(f"\nTotal audited: {len(items)} companies (PDFs matched: {sum(1 for c in seen if c in pdf_map)})")
    print(f"Structural errors ({len(structural_errors)}):")
    for e in structural_errors:
        print("  -", e)
    print(f"Page bound errors ({len(page_errors)}):")
    for e in page_errors:
        print("  -", e)
    print(f"Financial match errors ({len(fin_errors)}):")
    for e in fin_errors:
        print("  -", e)

    if structural_errors or page_errors or fin_errors:
        raise SystemExit(1)
    print("\nALL CHECKS PASSED.")


if __name__ == "__main__":
    main()
