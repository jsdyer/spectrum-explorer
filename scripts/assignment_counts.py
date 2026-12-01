"""Static, privacy-preserving provincial and territorial call-sign totals."""
from html import escape


def check(rows):
    if not rows or len({r["area"] for r in rows}) != len(rows):
        raise ValueError("Missing or duplicate assignment count area")
    for row in rows:
        if set(row) != {"area","individual","club"} or not row["area"]:
            raise ValueError("Unexpected assignment count fields")
        if any(type(row[k]) is not int or row[k] < 0 for k in ("individual","club")):
            raise ValueError("Invalid assignment count")


def render(data, source):
    rows = data["rows"]
    check(rows)
    total = sum(r["individual"] + r["club"] for r in rows)
    if total != data["total"] or total < 1:
        raise ValueError("Invalid national total")
    rows_html = ""
    for row in rows:
        rows_html += (f'<tr><th scope="row">{escape(row["area"])}</th><td>{row["individual"]:,}</td>'
                      f'<td>{row["club"]:,}</td><td>{row["individual"]+row["club"]:,}</td></tr>')
    return f'''<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Assigned Canadian amateur radio call signs by province and territory · Spectrum Explorer</title>
<meta name="description" content="Compare ISED’s assigned amateur radio call signs for each province and territory, including individual and sponsored club assignments.">
<link rel="canonical" href="https://coolcode.ca/spectrum-explorer/amateur-call-signs/provincial-counts/"><link rel="stylesheet" href="../style.css">
</head><body><header><a href="https://coolcode.ca/">CoolCode.ca</a><a href="../../">Spectrum Explorer</a></header><main>
<h1>Assigned amateur radio call signs by province and territory</h1><p class="intro">ISED’s Canadian register listed <strong>{total:,}</strong> distinct assigned call signs when checked on {escape(data["checked"])}. Compare individual and sponsored club assignments below.</p>
<p><small>No CoolCode account · No ads · <a href="/about/#our-commitments">How CoolCode works</a></small></p>
<div class="scroll"><table><caption>Distinct assigned call signs in the ISED extract, {escape(data["checked"])}</caption>
<thead><tr><th scope="col">Province or territory</th><th scope="col">Individual assignments</th><th scope="col">Club assignments</th>
<th scope="col">All assignments</th></tr></thead><tbody>{rows_html}</tbody></table></div>
<h2>How the counts work</h2><p>Each assigned call sign contributes once. An operator can hold several call signs. Sponsored club assignments use the club province field. Individual assignments use the operator’s province field. The last row covers records without a recognized Canadian province or territory.</p>
<p>This snapshot describes assignments on the check date. The register does not provide an original assignment date here. Special-event call signs come from a separate list and are excluded from these totals.</p>
<p><a href="{escape(source)}">ISED amateur radio data downloads</a> · <a href="./counts.json">Download the aggregate counts</a></p>
<p><a href="../">Search sponsored clubs and special-event call signs</a> · <a href="../qualifications/">Qualification flags by province</a> · <a href="../../">Explore Canadian spectrum allocations</a></p></main>
<footer><a href="https://coolcode.ca/report/?tool=spectrum-explorer">Report an issue</a></footer>
<script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></body></html>'''
