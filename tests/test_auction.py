import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from import_auction import validate


class AuctionTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads((ROOT/'web/3500-mhz-auction/results.json').read_text())

    def test_merged_edition(self):
        validate(self.data)
        self.assertEqual(sum(1 for _,ids,cost in self.data['groups'] if len(ids)>1 and cost),51)
        self.assertEqual(self.data['areas']['4-081']['members']['COM']['old'],'RSTUV')

    def test_price_drift_is_rejected(self):
        self.data['areas']['4-077']['members']['RO']['clock'] += 1
        with self.assertRaisesRegex(ValueError,'Clock total'):
            validate(self.data)

    def test_duplicate_block_is_rejected(self):
        self.data['areas']['4-077']['members']['RO']['won'] += 'J'
        with self.assertRaisesRegex(ValueError,'frequency plan'):
            validate(self.data)
