"""The importer and the browser must agree at shared decimal boundaries."""
import io
import sys
import unittest
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from refresh import REGIONS, compile_edition


class AllocationTests(unittest.TestCase):
    def test_decimal_edge_and_duplicate_sites(self):
        table = {"data": [
            {"low(kHz)": k, "high(kHz)": k+1, "frequencyRange": str(k), "services(EN)": "TEST"}
            for k in range(4000, 4400)
        ]}
        source = "province_code,tx_frequency,latitude,longitude\n"
        source += "".join(f"{region},4.063,45,-65\n" for region in REGIONS)
        source += "NS,4.063,45,-65\nNS,4.062999,45,-65\nNS,invalid,45,-65\n"
        archive = io.BytesIO()
        with zipfile.ZipFile(archive, "w") as z:
            z.writestr("sites.csv", source)
        bands, status = compile_edition(table, archive, "test", "example")
        self.assertEqual(bands[63]["regions"]["NS"], [2, 1])
        self.assertEqual(bands[62]["regions"]["NS"], [1, 1])
        self.assertEqual(status["skipped"], {"missing TX": 1})
