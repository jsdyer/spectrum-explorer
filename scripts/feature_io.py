"""Refresh an independently dated official-source collection without touching app captures."""
from datetime import datetime,timezone
from html import escape
import json
import os
from pathlib import Path
import shutil
import tempfile
from assignment_counts import check, render
from qualifications import render as render_qualifications
from urllib.request import Request,urlopen
ROOT=Path(__file__).resolve().parents[1]

def refresh(collect):
    cfg=json.loads((ROOT/'feature.json').read_text())
    folder=ROOT/'web'/cfg['route']
    source_dir=os.environ.get('COOLCODE_SOURCE_CACHE')
    with tempfile.TemporaryDirectory() as work:
        def get(name,url):
            if source_dir:return (Path(source_dir)/name).resolve(strict=True)
            with urlopen(Request(url,headers={'User-Agent':'CoolCode source collection (+https://coolcode.ca/)'}),timeout=180) as response:
                path=Path(work)/name
                with path.open('wb') as dest:shutil.copyfileobj(response,dest)
            return path
        rows,period,totals,qualification_rows=collect(get,cfg)
        check(totals)
        if not rows or not period or any(len(r)!=len(cfg['columns']) for r in rows):raise ValueError('Incomplete feature records')
        data={'columns':cfg['columns'],'rows':rows,'facet':cfg['facet'],'link':cfg.get('link'),'default':cfg.get('default',''),'period':period,'checked':datetime.now(timezone.utc).date().isoformat()}
        folder.mkdir(parents=True,exist_ok=True)
        serialized = json.dumps(data, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n'
        records_file = folder / 'records.json'
        status_file = folder / 'status.json'
        counts_folder = folder / 'provincial-counts'
        counts_folder.mkdir(exist_ok=True)
        counts_path = counts_folder / 'counts.json'
        counts = {'checked':data['checked'], 'total':sum(r['individual'] + r['club'] for r in totals), 'rows':totals}
        compiled = render(counts, cfg['sources'][0][1])
        text = json.dumps(counts, ensure_ascii=False, indent=2) + '\n'
        qualification_folder = folder / 'qualifications'
        qualification_folder.mkdir(exist_ok=True)
        qualifications = {'checked':data['checked'], 'rows':qualification_rows}
        qualification_page = render_qualifications(qualifications, cfg['sources'][0][1])
        (qualification_folder / 'counts.json').write_text(json.dumps(qualifications, ensure_ascii=False, indent=2) + '\n')
        (qualification_folder / 'index.html').write_text(qualification_page)
        counts_path.write_text(text)
        (counts_folder / 'index.html').write_text(compiled)
        tmp = folder / 'records.tmp'
        tmp.write_text(serialized)
        tmp.replace(records_file)
        checked_at = datetime.now(timezone.utc).isoformat(timespec='seconds')
        status_file.write_text(json.dumps({'checked_at': checked_at, 'records': len(rows), 'period': period}, ensure_ascii=False) + '\n')
        build_feature(ROOT)

def build_feature(root):
    cfg=json.loads((root/'feature.json').read_text());folder=root/'web'/cfg['route']; data=json.loads((folder/'records.json').read_text())
    def esc(t):return escape(str(t),quote=True)
    rows=data['rows']; selected=[r for r in rows if cfg.get('example','').casefold() in ' '.join(map(str,r)).casefold()]
    if not selected:raise ValueError('The configured example has no published records')
    def cells(r):
        return ''.join('<td>'+esc(v if v not in ('',None) else '—')+'</td>' for i,v in enumerate(r) if i!=data.get('link'))
    heading=''.join('<th>'+esc(c)+'</th>' for i,c in enumerate(cfg['columns']) if i!=data.get('link'))
    source_links=' · '.join(f'<a href="{esc(url)}">{esc(name)}</a>' for name,url in cfg['sources'])
    canonical='https://coolcode.ca/'+cfg['repo']+'/'+cfg['route']+'/'
    html=(root/'scripts/feature.html').read_text()
    values={'title':esc(cfg['title']),'description':esc(cfg['description']),'note':esc(cfg['note']),'canonical':canonical,'repo':cfg['repo'],'parent':esc(cfg['parent']),'period':esc(data['period']),'checked':esc(data['checked']),'count':f'{len(rows):,}','heading':heading,'rows':''.join('<tr>'+cells(row)+'</tr>' for row in selected[:12]),'label':esc(cfg['columns'][cfg['facet']]),'example':esc(cfg['example']),'sources':source_links}
    for k,v in values.items():html=html.replace('{{'+k+'}}',v)
    (folder/'index.html').write_text(html)
    directory = folder / 'provincial-counts'
    counts = json.loads((directory / 'counts.json').read_text())
    (directory / 'index.html').write_text(render(counts, cfg['sources'][0][1]))
