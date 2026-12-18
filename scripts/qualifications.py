"""Render reported qualifications for individual assignments in the ISED extract."""
from html import escape

FLAGS = {"a": "Basic", "b": "Morse code (5 words/min)", "c": "Morse code (12 words/min)",
         "d": "Advanced", "e": "Basic with Honours"}


def render(data, source):
    rows = data["rows"]
    total = sum(row["individual"] for row in rows)
    if total < 1 or any(set(row) != {"area", "individual", *FLAGS} for row in rows):
        raise ValueError("Incomplete qualification counts")
    if any(not 0 <= row[key] <= row["individual"] for row in rows for key in FLAGS):
        raise ValueError("Qualification count exceeds individual assignments")
    headings = "".join(f'<th scope="col">{label}</th>' for label in FLAGS.values())

    def cells(row):
        return "".join(f'<td>{row[k]:,}</td>' for k in ["individual", *FLAGS])

    body = "".join(f'<tr><th scope="row">{escape(r["area"])}</th>{cells(r)}</tr>' for r in rows)
    sums = {key: sum(r[key] for r in rows) for key in ["individual", *FLAGS]}
    return f'''<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Canadian amateur radio qualifications by province and territory · Spectrum Explorer</title>
<meta name="description" content="Compare Basic, Basic with Honours, Advanced and Morse code flags on individual Canadian amateur call sign assignments in ISED’s register.">
<link rel="canonical" href="https://coolcode.ca/spectrum-explorer/amateur-call-signs/qualifications/"><link rel="stylesheet" href="../style.css"></head>
<body><header><a href="https://coolcode.ca/">CoolCode.ca</a><a href="../../">Spectrum Explorer</a></header><main>
<h1>Canadian amateur radio qualifications by province and territory</h1>
<p class="intro">On {escape(data["checked"])}, ISED listed {total:,} individual call sign assignments. Of these, {sums["d"]:,} ({sums["d"]/total:.1%}) carried the Advanced qualification flag.</p>
<div class="scroll"><table><caption>Individual call sign assignments carrying each qualification flag</caption>
<thead><tr><th scope="col">Province or territory</th><th scope="col">Individual assignments</th>{headings}</tr></thead>
<tbody>{body}</tbody><tfoot><tr><th scope="row">All areas</th>{cells(sums)}</tr></tfoot></table></div>
<h2>Reading the counts</h2><p>Each individual call sign counts once in its recorded province or territory. A person can hold several call signs.
An assignment can carry multiple qualification flags and contribute to multiple columns. Basic and Basic with Honours show the separate flags recorded by ISED.
Sponsored club assignments and special-event calls are excluded. The extract gives no qualification dates.</p>
<p>Compare the operator requirements for <a href="../../?mhz=146.52#lookup">146.520 MHz FM calling</a> and <a href="../../?mhz=14.1#lookup">14.100 MHz beacons</a> in the frequency lookup.</p>
<p><a href="{escape(source)}">ISED data downloads and field definitions</a> · <a href="./counts.json">Download aggregate counts</a></p>
<p><a href="../provincial-counts/">Individual and sponsored club assignment totals</a> · <a href="../">Club and special-event search</a> · <a href="https://coolcode.ca/spectrumatlas/">Spectrum Atlas</a></p></main></body></html>'''
