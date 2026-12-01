import json
from pathlib import Path
import unittest
ROOT=Path(__file__).resolve().parents[1]

class OfficialCollectionTests(unittest.TestCase):
    def test_capture_matches_published_columns_and_dates(self):
        cfg=json.loads((ROOT/'feature.json').read_text())
        target=ROOT/'web'/cfg['route']
        data=json.loads((target/'records.json').read_text())
        self.assertTrue(data['period'] and data['checked'] and data['rows'])
        self.assertEqual(data['columns'],cfg['columns'])
        self.assertTrue(all(len(row)==len(cfg['columns']) for row in data['rows']))
        self.assertIn('https://coolcode.ca/'+cfg['repo']+'/'+cfg['route']+'/',(target/'index.html').read_text())
        self.assertEqual(set(data['columns']), {'Call sign','Record type','Club or event','Club city','Club province','Event starts','Event ends'})

    def test_provincial_counts_publish_only_aggregates(self):
        data=json.loads((ROOT/'web/amateur-call-signs/provincial-counts/counts.json').read_text())
        rows=data['rows']
        cfg=json.loads((ROOT/'feature.json').read_text())
        self.assertEqual({row['area'] for row in rows},set(cfg['provinceLabels'].values())|{'Province or territory unavailable'})
        self.assertTrue(all(set(row)=={'area','individual','club'} for row in rows))
        self.assertEqual(data['total'],sum(r['individual']+r['club'] for r in rows))
        self.assertGreater(data['total'],0)

    def test_collector_deduplicates_and_uses_club_province(self):
        import sys,tempfile,zipfile
        sys.path.insert(0,str(ROOT/'scripts'))
        from refresh_feature import collect
        headers="callsign;prov_cd;club_name;club_name_2;club_city;club_prov_cd;qual_a;qual_b;qual_c;qual_d;qual_e"
        rows=["EXAMPLE1;XX;;;;;A;;;D;","EXAMPLE2;ON;Demo club;;City;BC;A;;;;","EXAMPLE2;ON;Demo club;;City;BC;A;;;;"]
        with tempfile.TemporaryDirectory() as name:
            root=Path(name)
            with zipfile.ZipFile(root/'clubs.zip','w') as z:
                z.writestr('amateur_delim.txt','\n'.join([headers,*rows]))
            with zipfile.ZipFile(root/'special.zip','w') as z:
                z.writestr('special_callsign.txt','Special_call_sign;event_en;event_fr;beg_date;end_date\nEXAMPLE3;Annual event;;2025-02-01;2025-02-03')
            cfg={'provinceLabels':{'BC':'British Columbia','ON':'Ontario'},'inputs':['a','b']}
            exposed,_,totals,qualifications=collect(lambda name,url: root/name,cfg)
            self.assertEqual(sum(r['d'] for r in qualifications), 1)
            self.assertEqual({r[0] for r in exposed},{'EXAMPLE2','EXAMPLE3'})
            self.assertEqual(totals,[{'area':'British Columbia','individual':0,'club':1},
                                     {'area':'Ontario','individual':0,'club':0},
                                     {'area':'Province or territory unavailable','individual':1,'club':0}])
