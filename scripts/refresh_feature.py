"""Keep only sponsor-club or event fields. No individual directory is published."""
from feature_io import refresh
import csv,io,zipfile
def collect(get,c):
    rows=[]
    for index,(name,member) in enumerate([('clubs.zip','amateur_delim.txt'),('special.zip','special_callsign.txt')]):
        with zipfile.ZipFile(get(name,c['inputs'][index])) as z:
            with io.TextIOWrapper(z.open(member),encoding='cp1252',errors='replace') as f:
                for r in csv.reader(f,delimiter=';'):
                    if index==0:
                        if len(r)>=18 and r[12].strip():rows.append([r[0].strip(),'Sponsored club',' '.join(s.strip() for s in r[12:14] if s.strip()),r[15].strip(),r[16].strip(),'',''])
                    elif len(r)>=6:rows.append([r[0].strip(),'Special event',r[3].strip() or r[4].strip(),'','',r[1].strip(),r[2].strip()])
    return sorted(rows,key=lambda r:(r[1],r[0])),'ISED club assignments and dated special-event listings'
if __name__=='__main__':refresh(collect)
