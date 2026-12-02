import sys, unittest, json
import tempfile
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from television import stations, decimal_dms, write_examples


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


    def test_compass_worked_examples_follow_the_station_edition(self):
        with tempfile.TemporaryDirectory() as temporary:
            stage = Path(temporary)
            for route in ("tv-transmitters", "channel-compass"):
                (stage / route).mkdir()
                shutil.copyfile(ROOT / "web" / route / "index.html", stage / route / "index.html")
            directory = stage / "tv-transmitters"
            data = {
                "examples": {"Halifax": [44, -63], "Vancouver": [49, -123]},
                "stations": [
                    ["LOCAL-DT", "NS", "Halifax", 12, "Digital", 44, -63],
                    ["CBHT-DT", "NS", "Halifax", 5, "Analog", 44, -63],
                    ["CBUT-DT", "BC", "Vancouver", 27, "Digital", 49.5, -123],
                    ["OTHER-DT", "BC", "Vancouver", 4, "Digital", 49, -123],
                ],
            }
            (directory / "stations.json").write_text(json.dumps(data))
            (directory / "status.json").write_text(json.dumps({
                "file_date": "2030-01-02", "count": 4, "missing_coordinates": 0,
            }))
            write_examples(stage)
            html = (stage / "channel-compass/index.html").read_text()
            self.assertIn("2030-01-02", html)
            self.assertIn("3 Canadian operating digital TV assignments", html)
            self.assertIn("LOCAL-DT", html)
            self.assertIn("physical RF channel 12", html)
            self.assertIn("at the receiving point", html)
            self.assertIn("physical RF channel 27", html)
            self.assertIn("55.6 km away at 0° true", html)
