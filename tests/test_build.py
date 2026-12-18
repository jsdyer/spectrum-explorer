import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build import ROOT, build, metadata


class BuildTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        shutil.copytree(ROOT / "web", self.root / "web")
        shutil.copyfile(ROOT / "tool.json", self.root / "tool.json")
        shutil.copyfile(ROOT / "README.md", self.root / "README.md")

    def edit(self, **changes):
        tool = json.loads((self.root / "tool.json").read_text())
        tool.update(changes)
        (self.root / "tool.json").write_text(json.dumps(tool))

    def test_build_is_scoped_to_web_and_escapes_metadata(self):
        (self.root / "private.txt").write_text("must not publish")
        self.edit(title='<img src=x onerror="bad()">')
        build(self.root)
        page = (self.root / "dist/index.html").read_text()
        self.assertIn('&lt;img', page)
        self.assertNotIn('<img', page)
        self.assertNotIn('{{', page)
        self.assertIn('href="./style.css"', page)
        self.assertFalse((self.root / "dist/private.txt").exists())
        self.assertTrue((self.root / "dist/.nojekyll").exists())

    def test_allocation_pages_and_sitemap(self):
        from allocation_pages import slug, REGIONS
        from xml.etree import ElementTree as ET
        build(self.root)
        dist = self.root / "dist"
        bands = json.loads((dist/"data/bands.json").read_text())
        locations = {n.text for n in ET.parse(dist/"sitemap.xml").findall(".//{*}loc")}
        for path in [""] + [slug(b)+"/" for b in bands] + ["regions/"+k.lower()+"/" for k in REGIONS]:
            self.assertIn("https://coolcode.ca/spectrum-explorer/bands/"+path, locations)
            self.assertTrue((dist/"bands"/path/"index.html").is_file())
        self.assertIn("https://coolcode.ca/spectrum-explorer/cell-tower-rules/", locations)
        self.assertIn("https://coolcode.ca/spectrum-explorer/3500-mhz-auction/", locations)
        self.assertIn("$3,325,600,269", (dist/"3500-mhz-auction/index.html").read_text())
        amateur = (dist/"bands/146000-khz/index.html").read_text()
        self.assertIn("../../?mhz=146.52#lookup", amateur)
        self.assertIn("ISED qualifications and RAC operating guidance", amateur)
        sample = next(b for b in bands if b["low"]<=3550000<b["high"])
        page = (dist/"bands"/slug(sample)/"index.html").read_text()
        self.assertIn("Compare nearby allocations",page)
        self.assertIn("../../3500-mhz-auction/",page)
        self.assertIn("../regions/bc/#"+slug(sample),page)
        self.assertIn(format(sample["regions"]["BC"][0],","),page)

    def test_url_matches_tool_id(self):
        self.edit(url="/different/")
        with self.assertRaises(ValueError): metadata(self.root)

    def test_requires_a_source_sentence_and_a_guide_note(self):
        (self.root / "README.md").write_text("# A tool")
        with self.assertRaisesRegex(ValueError, "README note"):
            metadata(self.root)
        self.edit(data_info={"mode": "local", "detail": ""})
        with self.assertRaisesRegex(ValueError, "homepage card"):
            metadata(self.root)

    def test_browser_access_is_explicit(self):
        self.edit(access="install")
        with self.assertRaisesRegex(ValueError, "immediately usable"):
            metadata(self.root)

    def test_failed_build_keeps_existing_output(self):
        build(self.root)
        existing = (self.root / "dist/index.html").read_bytes()
        self.edit(source="javascript:bad()")
        with self.assertRaises(ValueError): build(self.root)
        self.assertEqual((self.root / "dist/index.html").read_bytes(), existing)


if __name__ == "__main__": unittest.main()
