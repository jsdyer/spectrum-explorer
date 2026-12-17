"""Count mapped TX records by allocation, keeping each authorization file separate."""
from bisect import bisect_right
from collections import Counter, defaultdict
from decimal import Decimal
from datetime import date
import argparse
import json
from pathlib import Path
import tempfile
import shutil
from urllib.request import Request, urlopen
if __package__:
    from .authorization_data import BASE, FILES, LABELS, REGIONS, read_archive
else:
    from authorization_data import BASE, FILES, LABELS, REGIONS, read_archive

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'web/data/authorizations.json'

def validate(bands, doc, previous=None):
    if doc['edges'] != [[b['low'], b['high']] for b in bands] or set(doc['sources']) != set(FILES):
        raise ValueError('Authorization data does not match allocation edition or source list')
    for kind, source in doc['sources'].items():
        report, counts = source['report'], source['bands']
        totals = Counter()
        if len(counts) != len(bands):
            raise ValueError('Authorization band count mismatch')
        for regions in counts:
            for region, (n, positions) in regions.items():
                if region not in REGIONS or not 0 < positions <= n:
                    raise ValueError('Invalid authorization regional count')
                totals[region] += n
        if sum(totals.values()) != report['withTx'] or any(totals[k] > report['regions'][k] for k in REGIONS):
            raise ValueError('Authorization TX counts do not reconcile')
        if (report['sourceRows'] != report['mappedRows'] + sum(report['excludedByReason'].values())
            or report['mappedRows'] != sum(report['regions'].values())
            or report['mappedRows'] != report['withTx'] + report['receiveOnly'] + report['withoutFrequency']):
            raise ValueError('Authorization import totals do not reconcile')
        if date.fromisoformat(report['extractDate']) > date.today():
            raise ValueError('Future authorization archive')
        if previous:
            old = previous['sources'][kind]['report']
            if report['extractDate'] < old['extractDate']:
                raise ValueError(f'{kind}: older source')
            if report['extractDate'] == old['extractDate'] and report != old:
                raise ValueError(f'{kind}: same-date data changed; review required')
            for field in ('sourceRows', 'mappedRows', 'withTx'):
                if report[field] < old[field] * .9:
                    raise ValueError(f'{kind}: large decline in {field}')
            for region in REGIONS:
                if report['regions'][region] < old['regions'][region] * .9:
                    raise ValueError(f'{kind}: large decline in {region}')

def compile_sources(bands, directory=None, previous=None):
    edges = [[b['low'], b['high']] for b in bands]
    lowers = [Decimal(str(b['low'])) for b in bands]
    end = Decimal(str(bands[-1]['high']))
    sources = {}
    with tempfile.TemporaryDirectory() as temp:
        for kind, name in FILES.items():
            path = Path(directory) / (kind + '.zip') if directory else Path(temp) / name
            if directory is None:
                with urlopen(Request(BASE + name, headers={'User-Agent':'CoolCode Spectrum Explorer'}), timeout=120) as response, path.open('wb') as f:
                    shutil.copyfileobj(response, f)
            counts, coordinates = Counter(), defaultdict(set)
            def consume(row, province, lat, lon, freq):
                if row[0] != 'TX' or freq is None:
                    return
                khz = freq * 1000
                if not lowers[0] <= khz < end:
                    raise ValueError(f'{kind}: TX frequency outside the allocation table')
                i = bisect_right(lowers, khz) - 1
                key = (i, province)
                counts[key] += 1
                coordinates[key].add((lat, lon))
            report = read_archive(path, kind, consume)
            by_band = [{} for _ in bands]
            for (i, province), count in counts.items():
                by_band[i][province] = [count, len(coordinates[i, province])]
            sources[kind] = dict(label=LABELS[kind], archive=BASE+name, report=report, bands=by_band)
            print(kind, report['mappedRows'], 'mapped rows;', report['withTx'], 'TX rows', flush=True)
    doc = dict(edges=edges, sources=sources)
    validate(bands, doc, previous)
    return doc

if __name__ == '__main__':
    p=argparse.ArgumentParser(); p.add_argument('--directory', type=Path); args=p.parse_args()
    bands=json.loads((ROOT/'web/data/bands.json').read_text())
    previous=json.loads(OUTPUT.read_text()) if OUTPUT.exists() else None
    doc=compile_sources(bands,args.directory,previous)
    OUTPUT.write_text(json.dumps(doc,separators=(',',':'))+'\n')
