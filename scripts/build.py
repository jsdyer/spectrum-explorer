#!/usr/bin/env python3
"""Build a browser tool using Python's standard library; no network required."""
from html import escape
from television import write_examples
from allocation_pages import write_allocations
from import_auction import validate as validate_auction
import json
from pathlib import Path
import re
import shutil
import tempfile
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def metadata(root=ROOT):
    tool = json.loads((root / "tool.json").read_text(encoding="utf-8"))
    required = {"id", "title", "description", "category", "tags", "icon", "url", "source", "hosting", "access", "data_info"}
    if not isinstance(tool, dict) or set(tool) - {"result_directory", "use_cases"} != required:
        raise ValueError("tool.json has missing or unknown fields")
    for key in required - {"tags", "data_info"}:
        if not isinstance(tool[key], str) or not tool[key].strip():
            raise ValueError(f"tool.json: {key} must be a nonempty string")
    if not SLUG.fullmatch(tool["id"]) or tool["url"] != f'/{tool["id"]}/' or tool["hosting"] != "project":
        raise ValueError("Use a lowercase tool ID, matching /id/ URL and project hosting")
    if not isinstance(tool["tags"], list) or not all(isinstance(t, str) and t.strip() for t in tool["tags"]):
        raise ValueError("tags must be an array of nonempty strings")
    if tool["access"] != "browser":
        raise ValueError("This starter produces an immediately usable browser tool; use access: browser")
    info = tool["data_info"]
    if (not isinstance(info, dict) or info.get("mode") not in ("snapshot", "live", "local", "reference", "mixed")
            or not isinstance(info.get("detail"), str) or not info["detail"].strip()):
        raise ValueError("Describe the tool's inputs for its homepage card in data_info")
    guide = (root / "README.md").read_text(encoding="utf-8")
    begin, end = "<!-- coolcode:guide -->", "<!-- /coolcode:guide -->"
    if guide.count(begin) != 1 or guide.count(end) != 1 or not guide.partition(begin)[2].partition(end)[0].strip() or guide.index(begin) > guide.index(end):
        raise ValueError("Include a practical README note between the coolcode:guide markers")
    source = urlsplit(tool["source"])
    if source.scheme != "https" or not source.hostname or source.username is not None or any(c.isspace() for c in tool["source"]) or "\\" in tool["source"]:
        raise ValueError("source must be an HTTPS URL without credentials or whitespace")
    return tool


def write_auction(stage):
    directory = stage / "3500-mhz-auction"
    data = json.loads((directory / "results.json").read_text(encoding="utf-8"))
    validate_auction(data)
    rows = []
    def total(item):
        return item["clock"] + item["extra"]
    for code,b in sorted(data["bidders"].items(),key=lambda item:-total(item[1])):
        rows.append(f'<tr><th scope="row"><a href="?bidder={code}">{escape(b["name"])}</a></th>'
                    f'<td>{b["won"]}</td><td>{b["old"]}</td><td>${b["clock"]:,}</td>'
                    f'<td>${b["extra"]:,}</td><td><strong>${total(b):,}</strong></td></tr>')
    # Use the published national totals for the no-script example as well as the picker.
    bidders = data['bidders']
    left, right = 'BEL', 'VID'
    a, b = bidders[left], bidders[right]
    if total(a) <= total(b) or a['won'] >= b['won']:
        raise ValueError("Review the featured 3500 MHz auction comparison")
    def choice(code, label):
        options = ''.join(
            f'<option value="{escape(k)}" data-price="{total(item)}" data-won="{item["won"]}"'
            f'{" selected" if k == code else ""}>{escape(item["short"])}</option>'
            for k, item in sorted(bidders.items(), key=lambda pair: pair[1]['short']))
        return f'<label>{label}<select>{options}</select></label>'
    def bar(company):
        price = total(company)
        return (f'<div class="bid-row"><div><b>{escape(company["short"])}</b>'
                f'<strong>${price:,}</strong></div><div class="bid-track">'
                f'<i style="width:{100 * price / total(a):.3f}%"></i></div></div>')
    comparison = f'''<div class="bid-copy" aria-live="polite" aria-atomic="true">
<h2 id="bid-answer">Bell paid ${(total(a)-total(b))/1e9:.2f} billion more</h2>
<p id="bid-contrast">Vidéotron won {b["won"] - a["won"]} more new blocks.</p></div>
<div class="bid-tabs" role="group" aria-label="Compare national results by" hidden>
<button type="button" data-by="price" aria-pressed="true">Final price</button>
<button type="button" data-by="won" aria-pressed="false">New blocks</button></div>
<div class="bid-chart">{bar(a)}{bar(b)}</div>
<div class="bid-choices" hidden>{choice(left, "First bidder")}{choice(right, "Second bidder")}</div>'''
    index = directory / "index.html"
    index.write_text(index.read_text(encoding="utf-8").replace("<!-- national rows -->","".join(rows)).replace("<!-- national example -->", comparison),encoding="utf-8")


def build(root=ROOT):
    tool = metadata(root)
    output = root / "dist"
    if output.is_symlink():
        raise ValueError("dist must not be a symlink")
    web = root / "web"
    if web.is_symlink() or any(p.is_symlink() for p in web.rglob("*")):
        raise ValueError("web/ must not contain symlinks")
    with tempfile.TemporaryDirectory(prefix="coolcode-tool-") as temporary:
        stage = Path(temporary) / "site"
        shutil.copytree(web, stage)
        index = stage / "index.html"
        page = index.read_text(encoding="utf-8")
        for token, key in {"TITLE": "title", "DESCRIPTION": "description", "TOOL_ID": "id", "SOURCE_URL": "source"}.items():
            placeholder = "{{" + token + "}}"
            if placeholder not in page:
                raise ValueError(f"Missing template placeholder: {placeholder}")
            page = page.replace(placeholder, escape(tool[key], quote=True))
        if re.search(r"\{\{[A-Z_]+\}\}", page):
            raise ValueError("Unresolved template placeholder in web/index.html")
        index.write_text(page, encoding="utf-8")
        write_examples(stage)
        write_allocations(stage)
        write_auction(stage)
        sitemap = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
        for html_file in sorted(stage.rglob("index.html")):
            match = re.search(r'<link rel="canonical" href="([^"]+)"', html_file.read_text())
            if match:
                ET.SubElement(ET.SubElement(sitemap, "url"), "loc").text = match[1]
        ET.ElementTree(sitemap).write(stage / "sitemap.xml", encoding="utf-8", xml_declaration=True)
        (stage / ".nojekyll").touch()
        # Apply the project mark after generating nested directories and reports.
        for document in stage.rglob("*.html"):
            html = document.read_text(encoding="utf-8")
            prefix = "../" * len(document.parent.relative_to(stage).parts) or "./"
            html = re.sub(r'<link\b[^>]*\brel=["\']icon["\'][^>]*>', "", html, flags=re.I)
            links = (f'<link rel="icon" type="image/svg+xml" href="{prefix}cell-tower-rules/tower.svg">'
                     f'<link rel="stylesheet" href="{prefix}identity.css">')
            if not any(asset in html for asset in ("/assets/tool-metrics.js", "/assets/tool-layout.js", "/assets/tool-finder.js")):
                links += '<script defer src="/assets/tool-finder.js" referrerpolicy="no-referrer"></script>'
            if document == stage / "index.html":
                links += '<link rel="stylesheet" href="./landing.css?v=receiver">'
            document.write_text(html.replace("</head>", links + "</head>", 1), encoding="utf-8")
        if output.exists():
            shutil.rmtree(output)
        shutil.copytree(stage, output)
    print(f'Built dist/ for {tool["id"]}')


if __name__ == "__main__":
    try:
        build()
    except (OSError, ValueError) as exc:
        raise SystemExit(f"Build failed: {exc}")
