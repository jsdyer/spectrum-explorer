import sys, unittest, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from television import stations, decimal_dms


class OperatingTV(unittest.TestCase):
    def test_status_physical_channel_and_dms(self):
        src = {
            "PROVINCE": "NS",
            "CITY": "Halifax",
            "CALL_SIGN": "CBHT-DT",
            "BANNER": "OP",
            "CHANNEL": "32",
            "ERPATA": "1",
            "LATITUDE": "443903",
            "LONGITUDE": "633925",
        }
        rows, missing = stations(
            [
                src,
                src,
                dict(src, BANNER="AL"),
                dict(src, BANNER="TO"),
                dict(src, CHANNEL="9999"),
                dict(src, PROVINCE="ME"),
                dict(src, LATITUDE=""),
            ]
        )
        self.assertEqual(len(rows), 1)
        self.assertEqual(missing, 1)
        self.assertEqual(rows[0][3:5], (32, "Digital"))
        self.assertAlmostEqual(rows[0][-1], -63.656944, places=5)
        with self.assertRaises(ValueError):
            decimal_dms("448900", 90)
