"""Produce a compact ISED study index from downloaded ZIPs. Keep only question IDs."""
from datetime import date
import io
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile

# English category names from ISED study_questions_intro (Basic, p_level_id=1 Advanced).
CATEGORIES = {
    "B": ("Regulations and Policies", "Operating and Procedures",
          "Station Assembly, Practice and Safety", "Circuit Components",
          "Basic Electronics and Theory", "Feedlines and Antenna Systems",
          "Radio Wave Propagation", "Interference and Suppression"),
    "A": ("Advanced Theory", "Advanced Components and Circuits", "Measurements",
          "Power Supplies", "Transmitters, Modulation and Processing", "Receivers",
          "Feedlines - Matching and Antenna Systems"),
}


def index(rows, level):
    """Verify that every subsection is contiguous before encoding it by length."""
    sections = [{"code": f"{level}-{i:03}", "title": name, "sizes": []}
                for i, name in enumerate(CATEGORIES[level], 1)]
    for row in rows:
        code = row.partition(";")[0]
        match = re.fullmatch(level + r"-(\d{3})-(\d{3})-(\d{3})", code)
        if not match:
            raise ValueError(f"Unexpected ID {code}")
        section, group, item = map(int, match.groups())
        if not 1 <= section <= len(sections):
            raise ValueError(f"New section at {code}")
        sizes = sections[section - 1]["sizes"]
        if group == len(sizes) + 1:
            sizes.append(0)
        if group < 1 or group != len(sizes) or item != sizes[-1] + 1:
            raise ValueError(f"Non-contiguous IDs at {code}")
        sizes[-1] = item
    if any(not s["sizes"] for s in sections):
        raise ValueError("Missing section")
    return sections


def read_bank(path, level):
    with ZipFile(path) as archive:
        filename, = [x for x in archive.namelist() if x.endswith("_quest_delim.txt")]
        with io.TextIOWrapper(archive.open(filename), encoding="utf-8-sig") as lines:
            if next(lines).partition(";")[0].strip() != "question_id":
                raise ValueError("Unexpected columns")
            return index(lines, level)


if __name__ == "__main__":
    checked, basic, advanced = sys.argv[1:]
    bank = {"checked": date.fromisoformat(checked).isoformat(),
            "basic": read_bank(basic, "B"), "advanced": read_bank(advanced, "A")}
    path = Path(__file__).resolve().parents[1] / "web/amateur-study/bank.json"
    path.write_text(json.dumps(bank, indent=2) + "\n", encoding="utf-8")
