"""Publish dated, linked Canadian allocation and regional summaries offline."""
from decimal import Decimal
from html import escape as e
import json

if __package__:
    from .refresh import check_accounting
    from .authorization_counts import validate
else:
    from refresh import check_accounting
    from authorization_counts import validate

BASE='https://coolcode.ca/spectrum-explorer/'
SOURCE='https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/spectrum-allocation/canadian-table-frequency-allocations-sf10759'
SITES='https://ised-isde.canada.ca/site/spectrum-management-system/en/spectrum-management-system-data/download-sms-data'
REGIONS=dict(AB='Alberta',BC='British Columbia',MB='Manitoba',NB='New Brunswick',NL='Newfoundland and Labrador',NT='Northwest Territories',NS='Nova Scotia',NU='Nunavut',ON='Ontario',PE='Prince Edward Island',QC='Québec',SK='Saskatchewan',YT='Yukon')

def decimal(n):
    return format(Decimal(str(n)).normalize(),'f')

def slug(b):
    return decimal(b['low']).replace('.','p')+'-khz'

def total(b):
    return sum(pair[0] for pair in b['regions'].values())

def link(href,label):
    return f'<a href="{e(href)}">{e(label)}</a>'

def atlas(b,k):
    url=f'https://coolcode.ca/spectrumatlas/?province={k}&lowKHz={decimal(b["low"])}&highKHz={decimal(b["high"])}'
    return f'<a href="{e(url)}" aria-label="View records for {e(REGIONS[k])}, {e(b["label"])} in Spectrum Atlas">View records</a>'

def table(headings,rows):
    return ('<div class="scroll" tabindex="0" role="region" aria-label="Allocation records"><table><thead><tr>'
            +''.join('<th scope="col">'+e(h)+'</th>' for h in headings)
            +'</tr></thead><tbody>'+''.join('<tr><th scope="row">'+row[0]+'</th>'+''.join('<td>'+c+'</td>' for c in row[1:])+'</tr>' for row in rows)
            +'</tbody></table></div>')

def write_allocations(stage):
    bands=json.loads((stage/'data/bands.json').read_text())
    status=json.loads((stage/'data/status.json').read_text())
    check_accounting(bands, status)
    auth=json.loads((stage/'data/authorizations.json').read_text())
    validate(bands,auth)
    if len({slug(b) for b in bands}) != status['count']:
        raise ValueError('Allocation directory disagrees with the source totals')
    atlas_note=('<p>View records opens individual entries in Spectrum Atlas. It filters its own dated terrestrial extract '
                'by transmit centre frequency, including the lower band edge and excluding the upper edge. '
                'Different editions or record filters can give different totals.</p>')
    source=(f'<section><h2>What these counts cover</h2><p>ISED’s {e(str(status["table"]))} allocation table and terrestrial licence extract dated {e(status["edition"])} were retrieved on {e(status["retrieved"])}. '
            'Each row counts once at its transmit centre frequency. A reported position can have multiple rows. '
            'Coordinates are counted once per region and band. The same position can appear in several bands. '
            'Zero means no matching records in this file. Other services can operate there. These counts cannot establish reception, interference or authority to transmit.</p>'
            f'<p>{link(SOURCE,"ISED allocations and footnotes")} · {link(SITES,"Licence data and field definitions")} · '
            f'{link("https://open.canada.ca/en/open-government-licence-canada","Open Government Licence – Canada")}</p></section>')
    def page(path,title,description,body):
        folder=stage/'bands'/path
        folder.mkdir(parents=True,exist_ok=True)
        url=BASE+'bands/'+path
        back='../'*(1+path.count('/'))
        title=e(title);desc=e(description)
        html=f'''<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · Spectrum Explorer</title><meta name="description" content="{desc}"><link rel="canonical" href="{url}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{url}">
<link rel="stylesheet" href="{back}style.css"><script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></head>
<body class="directory" data-tool-id="spectrum-explorer"><header><div class="hero"><p><a href="https://coolcode.ca/">CoolCode.ca</a> / <a href="{back}">Spectrum Explorer</a> / <a href="{back}bands/">Band directory</a></p><h1>{title}</h1><p>{desc}</p></div></header>
<main>{body}{source}<p>By Jeffrey Dyer · <a href="{back}">Explore the interactive spectrum</a></p></main></body></html>'''
        (folder/'index.html').write_text(html,encoding='utf-8')
    def band_link(b,prefix=''):
        return link(prefix+slug(b)+'/',b['label'])
    def chart(b):
        return '?mhz='+decimal(Decimal(str(b['low']))/1000)+'#spectrum'
    region_links=' · '.join(link('regions/'+k.lower()+'/',name) for k,name in REGIONS.items())
    sections=''
    for unit,low,high in [('kHz',0,1000),('MHz',1000,1000000),('GHz',1000000,float('inf'))]:
        group=[b for b in bands if low<=b['low']<high]
        sections+=f'<h2 id="{unit}">Bands starting in the {unit} range</h2><ul class="band-links">'+''.join('<li>'+band_link(b)+'</li>' for b in group)+'</ul>'
    page('','Canadian radio frequency allocations by band and region',
         f'Browse {len(bands)} published ISED ranges in frequency order. Open any band for its services, neighbouring allocations and regional licence counts.',
         '<h2>Compare bands in one province or territory</h2><p>'+region_links+'</p><h2>Find a frequency range</h2>'
         '<p><a href="#kHz">Below 1 MHz</a> · <a href="#MHz">1 MHz to below 1 GHz</a> · <a href="#GHz">1 GHz and above</a></p>'+sections)
    for i,b in enumerate(bands):
        n=total(b)
        services=''.join('<li>'+e(x.strip())+'</li>' for x in b['services'].split(';'))
        adjacent=[(band_link(o,'../') if o!=b else e(o['label'])+' (selected)',e(o['services']),f'{total(o):,}') for o in bands[max(0,i-2):i+3]]
        rows=[]
        for k in sorted(REGIONS,key=lambda k:-b['regions'].get(k,[0])[0]):
            count,pairs=b['regions'].get(k,[0,0])
            rows.append((link('../regions/'+k.lower()+'/#'+slug(b),REGIONS[k]),f'{count:,}'+('<br>'+atlas(b,k) if count else ''),f'{pairs:,}',f'{count/n:.1%}' if n else '—'))
        sources=[('Terrestrial spectrum sites',f'{n:,}',e(status['edition']),link('../../'+chart(b).replace('#spectrum','&kind=terrestrial#sites'),'Map'))]
        for kind,entry in auth['sources'].items():
            count=sum(v[0] for v in entry['bands'][i].values())
            sources.append((e(entry['label']),f'{count:,}',e(entry['report']['extractDate']),link('../../'+chart(b).replace('#spectrum','&kind='+kind+'#sites'),'Map')))
        source_table='<h2>Compare authorization sources</h2><p>These are separate counts of mapped transmitting rows. Files may overlap; do not sum them as unique transmitters.</p>'+table(['Source','TX records','Edition','Explore'],sources)
        width=decimal(Decimal(str(b['high']))-Decimal(str(b['low'])))
        body=(f'<p>{link("../../"+chart(b),"Zoom to this band on the interactive spectrum")}</p>'
              f'<section class="card"><h2>Published services and conditions</h2><ul>{services}</ul>'
              '<p>Capital letters generally indicate primary services. Mixed case indicates secondary services. Check the numbered footnotes in the official table.</p>'
              f'<p>The band starts at {decimal(b["low"])} kHz and ends just below {decimal(b["high"])} kHz. Its width is {width} kHz.</p></section>'
              +source_table+'<h2>Compare nearby allocations (terrestrial sites)</h2>'+table(['Band','Published wording','Licence rows'],adjacent)
              +'<h2>Compare regions (terrestrial sites)</h2><p>Choose a region to see where this band ranks there. Shares use the national row count for this band.</p>'
              +atlas_note+table(['Region','Licence rows','Distinct coordinates','Share'],rows))
        if 'amateur' in b['services'].lower():
            example = next((n for n in (14100, 50125, 144390, 146520, 446000) if b['low'] <= n < b['high']), b['low'])
            mhz = decimal(Decimal(str(example))/1000)
            body = f'<p><a href="../../?mhz={mhz}#lookup">Compare ISED qualifications and RAC operating guidance at {mhz} MHz</a></p>'+body
        if b['low'] < 3650000 and b['high'] > 3450000:
            body = '<p><a href="../../3500-mhz-auction/">Map what carriers paid for 3500 MHz spectrum in the 2021 auction</a></p>'+body
        page(slug(b)+'/',b['label']+' in Canada',f'Compare Canadian allocations and mapped transmitter records across seven ISED source files, including broadcasting and terrestrial sites.',body)
    for k,name in REGIONS.items():
        ranked=sorted(bands,key=lambda b:-b['regions'].get(k,[0])[0])
        n=sum(b['regions'].get(k,[0])[0] for b in ranked)
        active=sum(b['regions'].get(k,[0])[0]>0 for b in ranked)
        rows=[]
        for b in ranked:
            count,pairs=b['regions'].get(k,[0,0])
            rows.append((f'<span id="{slug(b)}">'+band_link(b,'../../')+'</span>',f'{count:,}'+('<br>'+atlas(b,k) if count else ''),f'{pairs:,}',f'{count/n:.1%}' if n else '—',e(b['services'])))
        page('regions/'+k.lower()+'/',name+' terrestrial transmitter records by frequency band',
             f'The ISED terrestrial file contains {n:,} rows in {name} across {active} of {len(bands)} allocation bands. Compare published frequencies, services and reported positions.',
             '<p>Ranked by row count. Shares use this region’s total. Select a band to compare it across Canada.</p>'+atlas_note+table(['Band','Rows','Distinct coordinates','Share','National allocation'],rows))
