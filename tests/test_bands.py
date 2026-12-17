"""The importer and the browser must agree at shared decimal boundaries."""
import copy
import io
import hashlib
import sys
import unittest
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from refresh import REGIONS, compile_edition, check_release, check_accounting
from site_rows import SITE_HEADER, site_rows


def line(fields):
    return '"' + '","'.join(fields) + '"\r\n'


def site(region='NS', tx='4.063', rx='', location='Street, Town'):
    fields = [''] * len(SITE_HEADER)
    fields[12] = location
    fields[17:20] = [region, '49.1', '-122.8']
    fields[23:27] = ['2026-12-01', 'F999', tx, rx]
    return fields


def compile_rows(rows, filename='Site_Data_Extract_FX.csv'):
    table = {"data": [
        {"low(kHz)": k, "high(kHz)": k+1, "frequencyRange": str(k), "services(EN)": "TEST"}
        for k in range(4000, 4400)
    ]}
    table['data'][0]['low(kHz)'] = 0
    table['data'][-1]['high(kHz)'] = 300000000
    archive = io.BytesIO()
    source = (line(SITE_HEADER) + ''.join(map(line, rows))).encode()
    with zipfile.ZipFile(archive, "w") as z:
        z.writestr(zipfile.ZipInfo(filename, (2026, 12, 1, 0, 0, 0)), source)
    return compile_edition(table, archive, "2026", "example")


class AllocationTests(unittest.TestCase):
    def test_reconciliation_counts_recovery_once_and_keeps_decimal_boundaries(self):
        placeholder = [''] * 61
        placeholder[13] = '#N/A'
        rows = [site(region) for region in REGIONS]
        rows += [site(location='"Street, Town"'), site(tx='4.062999'),
                 site(tx='', rx='100'), placeholder]
        bands, status = compile_rows(rows)
        self.assertEqual(bands[63]["regions"]["NS"], [2, 1])
        self.assertEqual(bands[62]["regions"]["NS"], [1, 1])
        self.assertEqual(status['skipped'], {'no station details': 1, 'receive only': 1})
        self.assertEqual(status['recovered_width'], 1)
        self.assertEqual(status['source_rows'], len(rows))
        self.assertEqual(status['assignment_count'], len(rows) - 2)
        source = (line(SITE_HEADER) + ''.join(map(line, rows))).encode()
        self.assertEqual(status['csv_sha256'], hashlib.sha256(source).hexdigest())
        self.assertEqual(status['csv_bytes'], len(source))

    def test_mislabelled_member_never_publishes(self):
        with self.assertRaisesRegex(ValueError, 'ZIP member'):
            compile_rows([site(region) for region in REGIONS], 'unexpected.csv')

    def test_same_edition_extra_row_damaged_tail_or_equal_sized_substitution(self):
        rows = [site(region) for region in REGIONS for _ in range(10)] + [site()]
        bands, last = compile_rows(rows)
        check_release(bands, last, last)
        # All regions are still present. A changed location can leave all counts intact.
        for modified in [rows[:-1], rows + [site()], rows[:-1] + [site(location='Changed')]]:
            with self.subTest(length=len(modified)), self.assertRaisesRegex(ValueError, 'csv_sha256'):
                check_release(*compile_rows(modified), last)

    def test_newer_edition_may_change_but_review_a_small_region_lost_in_national_totals(self):
        rows = [site(region) for region in REGIONS for _ in range(10)]
        bands, last = compile_rows(rows)
        newer, current = compile_rows(rows[:-2])
        with self.assertRaisesRegex(ValueError, 'YT'):
            check_release(newer, dict(current, edition='2027-01-01'), last)
        check_release(newer, dict(current, edition='2027-01-01'), current)
        for patch in [dict(edition='2026-11-01'), dict(table='2025'), dict(count=421),
                      dict(source_rows=100), dict(assignment_count=129), dict(skipped={'unknown': 0})]:
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                check_release(bands, dict(last, **patch), last)

    def test_unchanged_totals_cannot_hide_changed_band_contents(self):
        bands, status = compile_rows([site(region) for region in REGIONS])
        altered = copy.deepcopy(bands)
        altered[62]['regions']['BC'] = altered[63]['regions'].pop('BC')
        with self.assertRaisesRegex(ValueError, 'Band content'):
            check_accounting(altered, status)


class SiteRowsTests(unittest.TestCase):
    def setUp(self):
        self.header = SITE_HEADER.copy()
        self.fields = site('BC', tx='3500.000')

    def read(self, fields, expected):
        stats = {}
        rows = list(site_rows(io.StringIO(line(fields)), self.header, ['BC'], stats))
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
            with self.subTest(index=index), self.assertRaises(ValueError):
                self.read(fields, 0)

    def test_unknown_defect_in_one_row_stops_the_import(self):
        rows = [site(region) for region in REGIONS]
        cases = [site(tx='invalid'), site(tx=''), site(tx='NaN'), site(rx='Infinity'),
                 site(region='ZZ'), site(location='"Malformed"'), site() + ['extra'], site()[:-1]]
        for i, bad in enumerate(cases):
            with self.subTest(case=i), self.assertRaises(ValueError):
                compile_rows(rows + [bad])
        with self.assertRaisesRegex(ValueError, 'quoting'):
            list(site_rows(io.StringIO('"unterminated'), self.header, REGIONS, {}))

    def test_schema_changes_require_review(self):
        swapped = self.header.copy()
        swapped[25], swapped[26] = swapped[26], swapped[25]
        for header in (self.header[:-1], self.header + ['new'], swapped, ['location'] * 61):
            with self.assertRaisesRegex(ValueError, 'schema'):
                list(site_rows(io.StringIO(''), header, REGIONS, {}))
