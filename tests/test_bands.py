"""The importer and the browser must agree at shared decimal boundaries."""
import io
import sys
import unittest
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from refresh import REGIONS, compile_edition, check_release, site_rows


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

    def test_publication_checks_complete_non_regressing_editions(self):
        data = [{'low': 0, 'high': 300000000}]
        last = dict(edition='2026-12-01', table='2026', count=535,
                    assignment_count=2_200_000, skipped={'missing TX': 114})
        check_release(data, last, last)
        for patch in [dict(edition='2026-11-01'), dict(table='2025'), dict(count=421),
                      dict(assignment_count=500_000), dict(skipped={'row width': 100_000})]:
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                check_release(data, dict(last, **patch), last)
        with self.assertRaises(ValueError):
            check_release([dict(low=0, high=125000)], last, last)


class SiteRowsTests(unittest.TestCase):
    def setUp(self):
        self.header = ['column' + str(i) for i in range(61)]
        self.header[12] = 'location'
        self.header[17:20] = ['province_code', 'latitude', 'longitude']
        self.header[23:26] = ['date_last_changed', 'record_id', 'tx_frequency']
        self.header[41:45] = ['tx_ant_model_no', 'rx_ant_model_no',
                              'tx_ant_manufacturer', 'rx_ant_manufacturer']
        self.fields = [''] * 61
        self.fields[12] = 'Street, Town'
        self.fields[17:20] = ['BC', '49.1', '-122.8']
        self.fields[23:26] = ['2026-12-01', 'F999', '3500.000']

    def read(self, fields, expected):
        line = '"' + '","'.join(fields) + '"\r\n'
        stats = {}
        rows = list(site_rows(io.StringIO(line), self.header, ['BC'], stats))
        self.assertEqual(stats.get('recovered_width', 0), expected)
        self.assertEqual(len(rows), 1)
        return rows[0]

    def test_recover_only_reviewed_text_fields(self):
        for indexes, inner in [([12], '"Street, Town, BC'),
                               ([12], '"Street, Town"'),
                               ([41, 42], '"Type 1, model 2"'),
                               ([43, 44], '"Manufacturer, Ltd."')]:
            fields = self.fields.copy()
            for index in indexes:
                fields[index] = inner
            row = self.read(fields, 1)
            self.assertEqual(len(row), 61)
            self.assertEqual(row[17:26], self.fields[17:26])
            self.assertEqual(row[indexes[0]], inner.strip('"'))

    def test_preserve_valid_csv_including_escaped_quotes_and_newlines(self):
        self.fields[12] = 'North ""West"",\nTown'
        row = self.read(self.fields, 0)
        self.assertEqual(row[12], 'North "West",\nTown')
        self.assertEqual(row[25], '3500.000')

    def test_reject_shifted_columns_and_unknown_quoting(self):
        for index, value in [(17,'OTHER'), (18,'nan'), (19,'-240'), (25,'inf'),
                             (23,'unknown'), (24,''), (1,'"Type, wrong"')]:
            fields = self.fields.copy()
            fields[12] = '"Street, Town"'
            fields[index] = value
            with self.subTest(index=index):
                self.assertNotEqual(len(self.read(fields, 0)), 61)
        self.assertNotEqual(len(self.read(self.fields + ['extra'], 0)), 61)

    def test_duplicate_columns_cannot_identify_an_assignment(self):
        with self.assertRaises(ValueError):
            list(site_rows(io.StringIO(''), ['location', 'location'], ['BC'], {}))
