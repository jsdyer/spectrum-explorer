"""Publish club and event records and aggregate counts for assigned call signs."""
from collections import Counter
import csv
import io
import zipfile
from feature_io import refresh


def read_rows(archive, member, required):
    with archive.open(member) as binary, io.TextIOWrapper(binary, encoding="cp1252") as text:
        reader = csv.DictReader(text, delimiter=";")
        if not required.issubset(reader.fieldnames or []):
            raise ValueError(f"Unexpected ISED fields in {member}")
        for row in reader:
            if None in row or any(row[field] is None for field in required):
                raise ValueError("Incomplete ISED row")
            yield row


def collect(get, config):
    public_rows = []
    assignments = {}
    regions = config["provinceLabels"]
    counts = Counter()
    with zipfile.ZipFile(get("clubs.zip", config["inputs"][0])) as archive:
        fields = {"callsign", "prov_cd", "club_name", "club_name_2", "club_city", "club_prov_cd"}
        for row in read_rows(archive, "amateur_delim.txt", fields):
            call = row["callsign"].strip().upper()
            if not call:
                raise ValueError("Missing assignment identifier")
            club = " ".join(row[k].strip() for k in ("club_name", "club_name_2") if row[k].strip())
            code = row["club_prov_cd" if club else "prov_cd"].strip().upper()
            category = "club" if club else "individual"
            bucket = code if code in regions else "unassigned"
            if call in assignments:
                if assignments[call] != (bucket, category):
                    raise ValueError("Conflicting call sign assignments")
                continue
            assignments[call] = (bucket, category)
            counts[bucket, category] += 1
            if club:
                public_rows.append([call, "Sponsored club", club, row["club_city"].strip(), code, "", ""])
    with zipfile.ZipFile(get("special.zip", config["inputs"][1])) as archive:
        fields = {"Special_call_sign", "event_en", "event_fr", "beg_date", "end_date"}
        for row in read_rows(archive, "special_callsign.txt", fields):
            public_rows.append([row["Special_call_sign"].strip(), "Special event", row["event_en"].strip() or row["event_fr"].strip(),
                                "", "", row["beg_date"].strip(), row["end_date"].strip()])
    if not assignments or not any(row[1] == "Special event" for row in public_rows):
        raise ValueError("Empty ISED extract")
    totals = [{"area": label, "individual": counts[code, "individual"], "club": counts[code, "club"]}
              for code, label in [*regions.items(), ("unassigned", "Province or territory unavailable")]]
    return sorted(public_rows,key=lambda r:(r[1],r[0])), "ISED club assignments and dated special-event listings", totals


if __name__ == "__main__":
    refresh(collect)
