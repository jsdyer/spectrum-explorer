"""Join Canadian frequency allocations to counts of published terrestrial TX centres."""
from bisect import bisect_right
from collections import Counter, defaultdict
from decimal import Decimal, DecimalException
from datetime import date, datetime, timezone
import argparse
import csv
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

ROOT=Path(__file__).resolve().parents[1]
SOURCE='https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/spectrum-allocation/canadian-table-frequency-allocations-sf10759'
SITES='https://www.ic.gc.ca/engineering/SMS_TAFL_Files/Site_Data_Extract_FX.zip'
REGIONS='AB BC MB NB NL NS NT NU ON PE QC SK YT'.split()


# ISED's field description, columns A–BI. Keep this small reader identical in
# Spectrum Explorer and Spectrum Atlas so a mapped band uses the same TX rows.
def recover_site(line, header, width, provinces):
    """Repair only the observed inner quotes in a fully delimited site record."""
    line = line.rstrip('\r\n')
    if (len(header) != 61 or width <= 61 or not line.startswith('"')
            or not line.endswith('"') or '\n' in line or '\r' in line):
        return None
    fields = line[1:-1].split('","')
    if len(fields) != 61:
        return None
    allowed = {'location', 'tx_ant_model_no', 'rx_ant_model_no',
               'tx_ant_manufacturer', 'rx_ant_manufacturer'}
    extra = 0
    for i, value in enumerate(fields):
        if '"' not in value:
            continue
        # A text field can carry an additional opening quote and optionally
        # a closing one. Every surplus CSV column must be accounted for here.
        text = value[1:].removesuffix('"')
        if (header[i] not in allowed or not value.startswith('"')
                or '"' in text or ',' not in text or not text.strip(' ,')):
            return None
        extra += text.count(',')
        fields[i] = text
    if 61 + extra != width:
        return None
    site = dict(zip(header, fields))
    try:
        if (site['province_code'].strip() not in provinces
                or not site['record_id'].strip()
                or not 40 <= float(site['latitude']) <= 84
                or not -142 <= float(site['longitude']) <= -50
                or not 0 < float(site['tx_frequency']) < 300000):
            return None
        date.fromisoformat(site['date_last_changed'].strip())
    except (KeyError, ValueError):
        return None
    return fields


def site_rows(source, header, provinces, stats):
    """Keep normal CSV parsing, including valid multiline fields."""
    if len(set(header)) != len(header):
        raise ValueError('Duplicate terrestrial column name')
    line = ''
    def tracked():
        nonlocal line
        for line in source:
            yield line
    reader = csv.reader(tracked())
    previous = 0
    for row in reader:
        if len(row) != len(header) and reader.line_num == previous + 1:
            restored = recover_site(line, header, len(row), provinces)
            if restored is not None:
                row = restored
                stats['recovered_width'] = stats.get('recovered_width', 0) + 1
        previous = reader.line_num
        yield row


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
    counts=Counter();locations=defaultdict(set);skipped=Counter();stats={}
    with zipfile.ZipFile(archive) as zipped:
        member,=zipped.infolist()
        extract_date=date(*member.date_time[:3]).isoformat()
        with io.TextIOWrapper(zipped.open(member),encoding='utf-8-sig',errors='replace',newline='') as file:
            header=next(csv.reader(file))
            rows=site_rows(file,header,REGIONS,stats)
            indices=[header.index(k) for k in ('province_code','tx_frequency','latitude','longitude')]
            for row in rows:
                if len(row)!=len(header):skipped['row width']+=1;continue
                region,tx,lat,lon=[row[i].strip()for i in indices]
                if region not in REGIONS:skipped['unrecognized region']+=1;continue
                # Convert in decimal first so an exact edge stays in the higher band.
                try: value=float(Decimal(tx)*1000)
                except (ValueError, DecimalException):skipped['missing TX']+=1;continue
                index=bisect_right(minimums,value)-1
                if not math.isfinite(value) or value<=0 or index<0 or value>=bands[-1]['high']:skipped['outside frequency range']+=1;continue
                key=(index,region);counts[key]+=1
                try:
                    a,b=float(lat),float(lon)
                    if 40<=a<=90 and -145<=b<=-45:locations[key].add((a,b))
                except ValueError:pass
    if set(region for _,region in counts)!=set(REGIONS):raise ValueError('Missing regions')
    for (i,reg),count in counts.items():bands[i]['regions'][reg]=[count,len(locations[i,reg])]
    status=dict(count=len(bands),assignment_count=sum(counts.values()),edition=extract_date,table=edition,table_url=url,retrieved=datetime.now(timezone.utc).date().isoformat(),skipped=dict(skipped),recovered_width=stats.get("recovered_width",0))
    return bands,status

def check_release(bands, status, previous):
    """Require complete source coverage and review abrupt collection losses."""
    if bands[0]['low'] != 0 or bands[-1]['high'] != 300000000:
        raise ValueError('Review allocation table endpoints')
    if status['edition'] < previous['edition'] or status['table'] < previous['table']:
        raise ValueError('Refusing an earlier ISED edition')
    if (status['assignment_count'] < previous['assignment_count'] * .90
            or status['count'] < previous['count'] * .90):
        raise ValueError('Review a decline of more than 10% before publication')
    if sum(status['skipped'].values()) > status['assignment_count'] * .01:
        raise ValueError('Review unusually high source rejections')


def main():
    p=argparse.ArgumentParser();p.add_argument('--sites',type=Path);args=p.parse_args()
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
    for name,doc in [('bands',bands),('status',status)]: (out/(name+'.json')).write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n')
    print(status)

if __name__=='__main__':main()
