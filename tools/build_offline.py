from pathlib import Path
import re


def build_offline(root: Path) -> Path:
    dist = root / "dist"
    html = (dist / "index.html").read_text(encoding="utf-8")
    styles = (dist / "styles.css").read_text(encoding="utf-8")
    imports = re.compile(r'^import \{[^}\n]+\} from "\./([^"\n]+)";\n', re.MULTILINE)
    exports = re.compile(r"^export (?=(const|function)\s)", re.MULTILINE)
    chunks = ['(() => {', '"use strict";']
    bundled = set()

    for name in ["market-data.js", "companies.js", "ranking.js", "chain-map.js", "app.js"]:
        script = (dist / name).read_text(encoding="utf-8")
        dependencies = set(imports.findall(script))
        if not dependencies <= bundled:
            raise ValueError(f"{name} 有尚未打包的依赖 {dependencies - bundled}")
        script = exports.sub("", imports.sub("", script))
        if re.search(r"^(?:import|export)\b", script, re.MULTILINE):
            raise ValueError(f"{name} 存在需要适配的模块语法")
        chunks.append(script.rstrip())
        bundled.add(name)

    chunks.append("})();")
    javascript = "\n".join(chunks)
    if "</script" in javascript.lower() or "</style" in styles.lower() or "url(" in styles:
        raise ValueError("发现需要单独处理的脚本、样式或资源")

    style_tag = '  <link rel="stylesheet" href="styles.css">'
    script_tag = '  <script type="module" src="app.js"></script>\n'
    if not (html.count(style_tag) == html.count(script_tag) == html.count("</body>") == 1):
        raise ValueError("请核对 index.html 的样式和脚本入口")

    html = html.replace(style_tag, f"<style>\n{styles}\n</style>")
    html = html.replace(script_tag, "")
    html = html.replace("</body>", f"<script>\n{javascript}\n</script>\n</body>")
    output = root / "offline" / "A股产业实力榜_离线版.html"
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(html.encode("utf-8"))
    return output


if __name__ == "__main__":
    print(build_offline(Path(__file__).resolve().parents[1]))
