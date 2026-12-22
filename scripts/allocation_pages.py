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
    url=f'https://coolcode.ca/spectrumatlas/?province={k}&lowKHz={decimal(b["low"])}&highKHz={decimal(b["high"])}#map-label'
    return f'<a href="{e(url)}" aria-label="View records for {e(REGIONS[k])}, {e(b["label"])} in Spectrum Atlas">View records</a>'

def band_data(b):
    return f'data-low="{decimal(b["low"])}" data-high="{decimal(b["high"])}"'

def band_filter(regional=False):
    toggle = ('<label class="with-records"><input type="checkbox" id="with-records"> Only bands with records</label>'
              if regional else '')
    return f'''<section class="field-card band-search" role="search" aria-label="Filter allocation bands" hidden>
  <label for="band-query">Find a frequency or service</label>
  <div><input type="search" id="band-query" maxlength="100" autocomplete="off" spellcheck="false"
      aria-describedby="band-help" placeholder="Try 146.52 MHz"><button id="band-reset">Clear</button></div>
  <p id="band-help">Use Hz, kHz, MHz or GHz. A number on its own means MHz.</p>
  <div class="band-presets"><button>146.52 MHz</button><button>3.5 GHz</button><button>Amateur</button><button>Broadcasting</button>{toggle}</div>
  <p id="band-results" role="status"></p>
</section>'''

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
    def page(path,title,description,body,heading=None,links="",search=False):
        folder=stage/'bands'/path
        folder.mkdir(parents=True,exist_ok=True)
        url=BASE+'bands/'+path
        back='../'*(1+path.count('/'))
        title=e(title);desc=e(description)
        script=f'<script type="module" src="{back}band-finder.mjs"></script>' if search else ''
        if path:
            links=link(back+'bands/', 'Band directory')+' '+links
        html=f'''<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · Spectrum Explorer</title><meta name="description" content="{desc}"><link rel="canonical" href="{url}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{url}">
<link rel="stylesheet" href="{back}field.css"><link rel="stylesheet" href="{back}bands.css">{script}
<script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></head>
<body class="field directory" data-tool-id="spectrum-explorer" data-no-coolcode-discovery>
<nav class="field-nav" aria-label="Spectrum tools"><a href="{back}">← Spectrum Explorer</a>
<a href="https://coolcode.ca/spectrumatlas/">Spectrum Atlas <span aria-hidden="true">↗</span></a></nav>
<header class="field-hero"><p class="field-label">Canada · ISED allocations</p><h1>{e(heading) if heading else title}</h1><p>{desc}</p></header>
<nav class="field-links" aria-label="Directory navigation">{links}</nav>
<main>{body}{source}<p>By Jeffrey Dyer · <a href="https://coolcode.ca/">CoolCode.ca</a> · <a href="{back}">Explore the interactive spectrum</a></p>
<p class="field-note" data-coolcode-commitments>No CoolCode account · No ads · <a href="/about/#our-commitments">How CoolCode works</a></p>
</main></body></html>'''
        (folder/'index.html').write_text(html,encoding='utf-8')
    def band_link(b,prefix=''):
        return link(prefix+slug(b)+'/',b['label'])
    def chart(b):
        return '?mhz='+decimal(Decimal(str(b['low']))/1000)+'#spectrum'
    region_links=' '.join(link('regions/'+k.lower()+'/',name) for k,name in REGIONS.items())
    sections=''
    for unit,low,high in [('kHz',0,1000),('MHz',1000,1000000),('GHz',1000000,float('inf'))]:
        group=[b for b in bands if low<=b['low']<high]
        items=''.join(f'<li {band_data(b)}>{band_link(b)}<small hidden>{e(b["services"])}</small></li>' for b in group)
        sections+=f'<section class="band-group" id="{unit}"><h2>Bands starting in the {unit} range</h2><ul class="band-links">{items}</ul></section>'
    page('','Canadian radio frequency allocations by band and region',
         f'Explore {len(bands)} frequency ranges, their published services and regional licence counts.',
         '<details id="regions"><summary>Choose a province or territory</summary>'
         '<div class="region-links">'+region_links+'</div></details>'+band_filter()+sections,
         heading='Band directory',
         links='<a href="#regions">By region</a> <a href="#kHz">kHz range</a> <a href="#MHz">MHz range</a> <a href="#GHz">GHz range</a>',
         search=True)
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
        source_table='<h2 id="sources">Compare authorization sources</h2><p>These are separate counts of mapped transmitting rows. Files may overlap. Do not sum them as unique transmitters.</p>'+table(['Source','TX records','Edition','Explore'],sources)
        width=decimal(Decimal(str(b['high']))-Decimal(str(b['low'])))
        body=(f'<section class="card services"><h2>Published services and conditions</h2><ul>{services}</ul>'
              '<p>Capital letters generally indicate primary services. Mixed case indicates secondary services. Check the numbered footnotes in the official table.</p>'
              f'<p>The band starts at {decimal(b["low"])} kHz and ends just below {decimal(b["high"])} kHz. Its width is {width} kHz.</p></section>'
              +source_table+'<h2>Compare nearby allocations (terrestrial sites)</h2>'+table(['Band','Published wording','Licence rows'],adjacent)
              +'<h2 id="regions">Compare regions (terrestrial sites)</h2><p>Choose a region to see where this band ranks there. Shares use the national row count for this band.</p>'
              +atlas_note+table(['Region','Licence rows','Distinct coordinates','Share'],rows))
        if 'amateur' in b['services'].lower():
            example = next((n for n in (14100, 50125, 144390, 146520, 446000) if b['low'] <= n < b['high']), b['low'])
            mhz = decimal(Decimal(str(example))/1000)
            body = f'<p><a href="../../?mhz={mhz}#lookup">Compare ISED qualifications and RAC operating guidance at {mhz} MHz</a></p>'+body
        if b['low'] < 3650000 and b['high'] > 3450000:
            body = '<p><a href="../../3500-mhz-auction/">Map what carriers paid for 3500 MHz spectrum in the 2021 auction</a></p>'+body
        page(slug(b)+'/',b['label']+' in Canada',f'Compare Canadian allocations and transmitter records across seven ISED sources.',body,
             links=link('../../'+chart(b), 'Zoom to this band')+
                   ' <a href="#sources">By source</a> <a href="#regions">By region</a>')
    for k,name in REGIONS.items():
        ranked=sorted(bands,key=lambda b:-b['regions'].get(k,[0])[0])
        n=sum(b['regions'].get(k,[0])[0] for b in ranked)
        active=sum(b['regions'].get(k,[0])[0]>0 for b in ranked)
        rows=[]
        for b in ranked:
            count,pairs=b['regions'].get(k,[0,0])
            rows.append((f'<span id="{slug(b)}" {band_data(b)} data-records="{count}">'+band_link(b,'../../')+'</span>',f'{count:,}'+('<br>'+atlas(b,k) if count else ''),f'{pairs:,}',f'{count/n:.1%}' if n else '—',e(b['services'])))
        page('regions/'+k.lower()+'/',name+' terrestrial transmitter records by frequency band',
             f'ISED lists {n:,} terrestrial transmitter records in {name} across {active} of {len(bands)} allocation bands.',
             band_filter(regional=True)+'<p>Ranked by row count. Shares use this region’s total. Select a band to compare it across Canada.</p>'+atlas_note+table(['Band','Rows','Distinct coordinates','Share','National allocation'],rows),
             heading=name+' by frequency band',
             links=link('../../#regions', 'Other provinces and territories'),search=True)
