"""Reproduce the fixed 2021 ISED auction edition from three official downloads."""
import argparse
import csv
import hashlib
import io
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile
from map_regions import project, simplify

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'web/3500-mhz-auction/results.json'
FILES = {
    'results.xlsx':'3283e82d0debdc425ffe036059ad148022bb21a07fa40e6abf64dd2945bedc88',
    'bids.zip':'6636cf658a219e63a0537ccdb858333fdf0686b0317bf3eceac33dba1e78052a',
    'areas.zip':'38a7011e6b1e45dd6e242c5ceeb4af578da89e1edcae018695c25c120048bedc',
}
NAMES = dict(zip('BEL BR BP COG COM ECO IR RO SSI ST SOG SS TB TEL TC VF VN VID WI XP'.split(),
    'Bell|Bragg|Broadpoint|Cogeco|Comcentric|ECOTEL|Iristel|Rogers|SSI Micro|SaskTel|Sogetel|Star Solutions|TBayTel|TELUS|Thomas|Valley Fiber|Vianet|Vidéotron|Wire IE|Xplornet'.split('|')))
LETTERS = 'ABCDEFGHJKLMNPQRSTUV'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sheet(book, number):
    strings = [''.join(s.itertext()) for s in ET.fromstring(book.read('xl/sharedStrings.xml'))]
    rows = ET.fromstring(book.read(f'xl/worksheets/sheet{number}.xml'))
    for row in rows.findall('.//{*}sheetData/{*}row')[1:]:
        cells = []
        for c in row.findall('{*}c'):
            value = c.findtext('{*}v')
            if value is not None:
                cells.append(strings[int(value)] if c.get('t') == 's' else int(value))
        if cells:
            yield cells


def boundaries(book):
    doc = ET.fromstring(book.read(next(n for n in book.namelist() if '/Tier4_' in n)))
    rings = {}
    for mark in doc.findall('.//{*}Placemark'):
        area = re.search(r'4-\d{3}', mark.findtext('{*}description'))[0]
        rings[area] = [[project(*map(float, p.split(',')[:2])) for p in c.text.split()]
                       for c in mark.findall('.//{*}coordinates')]
    xs, ys = zip(*(p for polygons in rings.values() for ring in polygons for p in ring))
    x0, y0 = min(xs), min(ys)
    scale = min(992/(max(xs)-x0), 695/(max(ys)-y0))
    shapes = {}
    for area, polygons in rings.items():
        parts = []
        for ring in polygons:
            pts = simplify([((x-x0)*scale+4,(y-y0)*scale+4) for x,y in ring], .6)
            if len(pts) > 3:
                parts.append('M'+' '.join(f'{x:.1f},{y:.1f}' for x,y in pts[:-1])+'Z')
        require(parts, 'Missing geometry '+area)
        shapes[area] = ''.join(parts)
    return shapes


def records(book, bids, paths):
    bidders, areas = {}, {}
    for legal,key,won,old,clock,assignment,total,_ in sheet(book,1):
        if key == 'IC':
            continue
        require(total == clock + assignment, 'National price mismatch '+key)
        bidders[key] = dict(name=legal, short=NAMES[key], won=won, old=old, clock=clock, extra=assignment)
    # The area grid assigns each block once. The separate details tab
    # repeats a Comcentric row and cannot be summed safely.
    grid = iter(sheet(book,2))
    for _ in range(172):
        area,name,*owners = next(grid)
        kinds = next(grid)
        region = areas[area] = dict(name=name,path=paths[area],members={},unassigned='')
        for letter,key,kind in zip(LETTERS,owners,kinds,strict=True):
            if key=='IC':
                region['unassigned'] += letter
                continue
            require(re.fullmatch(r'(U|E[1-4])(T|-SA)?',kind),'Unexpected award type')
            row = region['members'].setdefault(key,dict(won='',old=''))
            row['old' if kind.endswith('T') else 'won'] += letter
    def rows(name):
        return csv.DictReader(io.StringIO(bids.read('3500_'+name+'.csv').decode('utf-8-sig')))
    codes = {v:k for k,v in NAMES.items()}
    for r in rows('Allocation-Status'):
        area,key = r['Service Area Number'],codes[r['Company Name']]
        row = areas[area]['members'][key]
        require('clock' not in row and len(row['won']+row['old'])==int(r['Allocation']), 'Allocation mismatch '+area)
        row['clock'] = int(r['Base Price'])
    groups = []
    for r in rows('All-Assignment-Round-Results'):
        ids = r['Service Area Number'].split('; ')
        key = codes[r['Company Name']]
        price = int(r['Assignment Price ($)'])
        for area in ids:
            row = areas[area]['members'][key]
            require('group' not in row and sorted(row['won']+row['old'])==sorted(r['Option']), 'Assignment mismatch '+area)
            row['group'] = len(groups)
        groups.append([key,ids,price])
    return dict(bidders=bidders,areas=dict(sorted(areas.items())),groups=groups)


def validate(data):
    bidders,areas,groups = data['bidders'],data['areas'],data['groups']
    require(len(areas)==172 and len(bidders)==20 and len(groups)==574,'Unexpected edition')
    for code,region in areas.items():
        letters = region['unassigned']
        for key,row in region['members'].items():
            letters += row['won']+row['old']
            bidder,ids,_ = groups[row['group']]
            require(key==bidder and code in ids,'Wrong assignment group')
        require(sorted(letters)==list(LETTERS),'Incomplete frequency plan '+code)
    for key,b in bidders.items():
        rows = [a['members'][key] for a in areas.values() if key in a['members']]
        require(sum(r['clock'] for r in rows)==b['clock'],'Clock total mismatch '+key)
        require(sum(cost for k,_,cost in groups if k==key)==b['extra'],'Assignment total mismatch '+key)
        for field in ('won','old'):
            require(sum(len(r[field]) for r in rows)==b[field],'Block count mismatch '+key)
    require(sum(b['clock']+b['extra'] for b in bidders.values())==8911563543,'National total mismatch')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path)
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    for name,digest in FILES.items():
        require(hashlib.sha256((args.directory/name).read_bytes()).hexdigest()==digest,'Review changed source '+name)
    with ZipFile(args.directory/'results.xlsx') as book, ZipFile(args.directory/'bids.zip') as bids, ZipFile(args.directory/'areas.zip') as geo:
        data = records(book,bids,boundaries(geo))
    validate(data)
    content = json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n'
    if args.check:
        require(OUTPUT.read_text(encoding='utf-8')==content,'Saved edition differs')
    else:
        OUTPUT.write_text(content,encoding='utf-8')
    print('Verified every bidder, area and assignment against ISED totals.')
