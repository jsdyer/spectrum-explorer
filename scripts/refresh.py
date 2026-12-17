"""Join Canadian frequency allocations to counts of published terrestrial TX centres."""
from bisect import bisect_right
from collections import Counter, defaultdict
from decimal import Decimal
from datetime import date, datetime, timezone
import argparse
import csv
import hashlib
import html
import io
import json
import math
from pathlib import Path
import re
import shutil
import tempfile
from urllib.request import Request, urlopen
import zipfile

if __package__:
    from .site_rows import site_rows
    from .authorization_counts import compile_sources
else:
    from site_rows import site_rows
    from authorization_counts import compile_sources


ROOT=Path(__file__).resolve().parents[1]
SOURCE='https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/spectrum-allocation/canadian-table-frequency-allocations-sf10759'
SITES='https://www.ic.gc.ca/engineering/SMS_TAFL_Files/Site_Data_Extract_FX.zip'
REGIONS='AB BC MB NB NL NS NT NU ON PE QC SK YT'.split()


def network(url):
    return urlopen(Request(url,headers={'User-Agent':'CoolCode Spectrum Explorer'}),timeout=120)

def compile_edition(table,archive,edition,url):
    bands=[]
    for row in table['data']:
        low,high=map(float,(row['low(kHz)'],row['high(kHz)']))
        if not math.isfinite(low) or not math.isfinite(high) or low<0 or low>=high or bands and bands[-1]['high']!=low: raise ValueError('Overlapping or missing frequency ranges')
        if not row['frequencyRange'].strip() or not row['services(EN)'].strip():
            raise ValueError('Empty allocation label or service')
        bands.append(dict(low=low,high=high,label=row['frequencyRange'],services=row['services(EN)'],regions={}))
    if len(bands)<400:raise ValueError('Incomplete allocation edition')
    minimums=[b['low']for b in bands]
    counts = Counter()
    locations = defaultdict(set)
    skipped = Counter()
    stats = {}
    by_region = Counter()
    with zipfile.ZipFile(archive) as zipped:
        member, = zipped.infolist()
        if member.filename != 'Site_Data_Extract_FX.csv' or not 0 < member.file_size <= 3_000_000_000:
            raise ValueError('Unexpected terrestrial ZIP member')
        extract_date = date(*member.date_time[:3]).isoformat()
        # Digest the uncompressed file. Repacking the ZIP alone is harmless.
        with zipped.open(member) as raw:
            csv_sha256 = hashlib.file_digest(raw, 'sha256').hexdigest()
        with io.TextIOWrapper(zipped.open(member), encoding='utf-8-sig', newline='') as file:
            header = next(csv.reader(file, strict=True), [])
            for row in site_rows(file, header, REGIONS, stats):
                region, tx = row[17].strip(), row[25].strip()
                if not region:  # validated #N/A record with no station details
                    skipped['no station details'] += 1
                    continue
                if not tx:  # validated receive frequency only
                    skipped['receive only'] += 1
                    continue
                # Convert in decimal first so an exact edge stays in the higher band.
                value = float(Decimal(tx) * 1000)
                index = bisect_right(minimums, value) - 1
                if index < 0 or value >= bands[-1]['high']:
                    raise ValueError('TX outside the allocation table')
                by_region[region] += 1
                key = (index, region)
                counts[key] += 1
                locations[key].add((float(row[18]), float(row[19])))
    for (i, reg), count in counts.items():
        bands[i]['regions'][reg] = [count, len(locations[i, reg])]
    status = dict(count=len(bands), assignment_count=sum(counts.values()), edition=extract_date,
                  table=edition, table_url=url, retrieved=datetime.now(timezone.utc).date().isoformat(),
                  skipped=dict(skipped), **stats, tx_by_region=dict(sorted(by_region.items())),
                  csv_bytes=member.file_size, csv_sha256=csv_sha256, bands_sha256=band_digest(bands))
    check_accounting(bands, status)
    return bands, status


def band_digest(bands):
    canonical = json.dumps(bands, sort_keys=True, separators=(',', ':')).encode()
    return hashlib.sha256(canonical).hexdigest()


def check_accounting(bands, status):
    """Reconcile input counts with the actual aggregates, also during offline builds."""
    exclusions = status['skipped']
    if (set(exclusions) - {'receive only', 'no station details'}
            or any(type(n) is not int or n < 0 for n in exclusions.values())
            or not 0 <= status['recovered_width'] <= status['assignment_count']
            or status['source_rows'] != status['assignment_count'] + sum(exclusions.values())):
        raise ValueError('Unexplained difference between terrestrial source and accepted records')
    totals = Counter()
    for band in bands:
        for region, (records, locations) in band['regions'].items():
            if not 0 < locations <= records:
                raise ValueError('Invalid counts of terrestrial coordinates or assignments')
            totals[region] += records
    if (set(totals) != set(REGIONS) or dict(totals) != status['tx_by_region']
            or sum(totals.values()) != status['assignment_count'] or len(bands) != status['count']):
        raise ValueError('Band or regional totals disagree with the terrestrial import')
    if status['bands_sha256'] != band_digest(bands):
        raise ValueError('Band content differs from the verified import')


def check_release(bands, status, previous):
    """Require complete source coverage and review abrupt collection losses."""
    check_accounting(bands, status)
    if bands[0]['low'] != 0 or bands[-1]['high'] != 300000000:
        raise ValueError('Review allocation table endpoints')
    if status['edition'] < previous['edition'] or status['table'] < previous['table']:
        raise ValueError('Refusing an earlier ISED edition')
    if status['edition'] == previous['edition']:
        for key in ('csv_sha256', 'source_rows', 'assignment_count', 'skipped', 'recovered_width',
                    'tx_by_region'):
            if status[key] != previous[key]:
                raise ValueError(f'Review changed {key} for the same ISED site edition')
        if status['table'] == previous['table'] and status['bands_sha256'] != previous['bands_sha256']:
            raise ValueError('Same source editions produced different allocation results')
    for region, previous_count in previous['tx_by_region'].items():
        if status['tx_by_region'][region] < previous_count * .90:
            raise ValueError(f'Review a decline of more than 10% in {region} transmitter rows')
    if (status['assignment_count'] < previous['assignment_count'] * .90
            or status['count'] < previous['count'] * .90):
        raise ValueError('Review a decline of more than 10% before publication')
    if status['recovered_width'] > status['source_rows'] * .01:
        raise ValueError('Review unusually high source repairs')
    if sum(status['skipped'].values()) > status['assignment_count'] * .01:
        raise ValueError('Review unusually high source rejections')


def main():
    p=argparse.ArgumentParser();p.add_argument('--sites',type=Path);p.add_argument('--authorizations',type=Path);args=p.parse_args()
    with network(SOURCE) as r: landing=html.unescape(r.read().decode())
    match=re.search(r'https://ised-isde\.canada\.ca/[^"\s]+/ctfa_table_(\d{4})\.json(?:\?open)?',landing)
    if not match:raise ValueError('Allocation feed missing')
    with network(match[0]) as r:table=json.load(r)
    with tempfile.TemporaryDirectory() as tmp:
        archive=args.sites or Path(tmp)/'sites.zip'
        if not args.sites:
            with network(SITES) as r,archive.open('wb')as f:shutil.copyfileobj(r,f)
        bands,status=compile_edition(table,archive,match[1],match[0])
    out=ROOT/'web/data'
    check_release(bands,status,json.loads((out/'status.json').read_text()))
    prior = json.loads((out/'authorizations.json').read_text()) if (out/'authorizations.json').exists() else None
    authorizations = compile_sources(bands, args.authorizations, prior)
    for name,doc in [('bands',bands),('status',status),('authorizations',authorizations)]: (out/(name+'.json')).write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n')
    print(status)

if __name__=='__main__':main()
