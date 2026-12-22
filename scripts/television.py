"""Import operating Canadian terrestrial television transmitters from ISED's DBF archive."""

import argparse
from datetime import datetime, timezone
from hashlib import sha256
import json
from math import sin, cos, atan2, radians, degrees, asin, sqrt
from pathlib import Path
import shutil
import struct
import tempfile
from urllib.request import Request, urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = "https://www.ic.gc.ca/engineering/BC_DBF_FILES/baserad.zip"
MANUAL = "https://ised-isde.canada.ca/site/spectrum-management-system/sites/default/files/attachments/2022/Broadcast_Database_Extract_Manual.pdf"
PROVINCES = set("AB BC MB NB NL NS NT NU ON PE QC SK YT".split())
FIELDS = {"PROVINCE", "CITY", "CALL_SIGN", "BANNER", "CHANNEL", "LATITUDE", "LONGITUDE", "ERPATA"}
EXAMPLES = {"Halifax": [44.6488, -63.5752], "Vancouver": [49.2609, -123.1139]}


def dbf_rows(raw):
    count, header, width = struct.unpack_from("<IHH", raw, 4)
    fields, offset = {}, 1
    for i in range(32, header, 32):
        if raw[i] == 13:
            break
        field = raw[i : i + 11].split(b"\0")[0].decode("ascii")
        size = raw[i + 16]
        fields[field] = slice(offset, offset + size)
        offset += size
    if not FIELDS <= fields.keys() or offset != width or len(raw) < header + count * width:
        raise ValueError("Unexpected TVSTATIO DBF layout or truncated archive")
    for index in range(count):
        row = raw[header + index * width : header + (index + 1) * width]
        if row[:1] == b"*":
            continue
        if row[:1] != b" ":
            raise ValueError("Unexpected DBF row marker")
        yield {field: row[fields[field]].decode("cp1252").strip() for field in FIELDS}


def decimal_dms(value, limit):
    if not value.isdecimal():
        raise ValueError("Invalid Canadian transmitter coordinate")
    degrees_, rest = divmod(int(value), 10000)
    minutes, seconds = divmod(rest, 100)
    if (
        minutes >= 60
        or seconds >= 60
        or degrees_ == 0
        or degrees_ + minutes / 60 + seconds / 3600 > limit
    ):
        raise ValueError("Invalid Canadian transmitter DMS")
    return round(degrees_ + minutes / 60 + seconds / 3600, 6)


def stations(rows):
    records = set()
    missing = 0
    for row in rows:
        if row["BANNER"] != "OP" or row["PROVINCE"] not in PROVINCES:
            continue
        if not row["CHANNEL"].isdecimal() or not 2 <= int(row["CHANNEL"]) <= 69:
            continue
        if (
            not row["LATITUDE"]
            or not row["LONGITUDE"]
            or row["LATITUDE"] == "0"
            or row["LONGITUDE"] == "0"
        ):
            missing += 1
            continue
        if not row["CALL_SIGN"] or row["ERPATA"] not in ("0", "1"):
            raise ValueError("Unexpected TV identifier or broadcast mode")
        records.add(
            (
                row["CALL_SIGN"],
                row["PROVINCE"],
                row["CITY"],
                int(row["CHANNEL"]),
                "Digital" if row["ERPATA"] == "1" else "Analog",
                decimal_dms(row["LATITUDE"], 90),
                -decimal_dms(row["LONGITUDE"], 180),
            )
        )
    return sorted(records), missing


def calculate(lat, lon, to_lat, to_lon):
    a, b = radians(lat), radians(to_lat)
    delta = radians(to_lon - lon)
    h = sin((b - a) / 2) ** 2 + cos(a) * cos(b) * sin(delta / 2) ** 2
    distance = 6371.0088 * 2 * asin(sqrt(min(1, h)))
    bearing = (
        degrees(atan2(sin(delta) * cos(b), cos(a) * sin(b) - sin(a) * cos(b) * cos(delta))) + 360
    ) % 360
    return distance, bearing if distance > 0.000001 else None


def collect(archive, output):
    with ZipFile(archive) as z:
        (entry,) = [i for i in z.infolist() if i.filename.lower() == "tvstatio.dbf"]
        raw = z.read(entry)
        records, missing = stations(dbf_rows(raw))
    if not records or not all(
        any(r[2] == city and r[4] == "Digital" for r in records) for city in EXAMPLES
    ):
        raise ValueError("Pilot cities missing from the national TV extract")
    status = {
        "checked_at": datetime.now(timezone.utc)
        .replace(microsecond=0)
        .isoformat()
        .replace("+00:00", "Z"),
        "file_date": "%04d-%02d-%02d" % entry.date_time[:3],
        "count": len(records),
        "missing_coordinates": missing,
        "archive": ARCHIVE,
        "manual": MANUAL,
        "member": entry.filename,
        "dbf_sha256": sha256(raw).hexdigest(),
    }
    output.mkdir(parents=True, exist_ok=True)
    for name, value in [("stations", {"examples": EXAMPLES, "stations": records}), ("status", status)]:
        (output / (name + ".json")).write_text(
            json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n"
        )
    print(
        status["file_date"],
        len(records),
        "operating TV station records;",
        missing,
        "without coordinates",
    )


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--archive", type=Path)
    args = cli.parse_args()
    with tempfile.TemporaryDirectory() as temp:
        source = args.archive or Path(temp) / "baserad.zip"
        if not args.archive:
            with urlopen(
                Request(ARCHIVE, headers={"User-Agent": "CoolCode Canadian TV data"}), timeout=110
            ) as r, source.open("wb") as file:
                shutil.copyfileobj(r, file)
        collect(source, ROOT / "web/tv-transmitters")


def position(distance, bearing):
    if bearing is None:
        return "at the receiving point"
    return f"{distance:.1f} km away at {round(bearing) % 360}° true"


def write_examples(stage):
    from html import escape

    def example(city, callsign, location, text):
        direction = location[1]
        dial = ""
        if direction is not None:
            angle = round(direction) % 360
            dial = f'<span class="bearing" aria-hidden="true" style="--bearing:{angle}deg"></span>'
        return (f'<article class="station-example">{dial}<h3>{city} · {escape(callsign)}</h3>'
                f'<p>{text}</p></article>')

    directory = stage / "tv-transmitters"
    data = json.loads((directory / "stations.json").read_text())
    status = json.loads((directory / "status.json").read_text())
    blocks = [
        f'<p>The TV station file is dated {escape(status["file_date"])}. It contains {status["count"]} operating Canadian television assignments with usable coordinates. {status["missing_coordinates"]} eligible rows lacked coordinates.</p>'
    ]
    samples = []
    broadcast = []
    for city, callsign in [("Halifax", "CBHT-DT"), ("Vancouver", "CBUT-DT")]:
        coords = data["examples"][city]
        located = [(calculate(*coords, *row[-2:]), row) for row in data["stations"]]

        named = [(location, row) for location, row in located if row[0] == callsign and row[2] == city]
        if named:
            location, row = min(named, key=lambda item: item[0][0])
            broadcast.append(example(
                city, callsign, location,
                f"From the {city} example point ({coords[0]:.4f}, {coords[1]:.4f}), {callsign} "
                f"broadcasts on RF channel {row[3]}. Its listed site is {position(*location)}."
            ))

        digital = [(location, row) for location, row in located if row[4] == "Digital" and location[0] <= 90]
        if digital:
            location, row = min(digital, key=lambda item: (item[1][0] != callsign, item[0][0], item[1][0]))
            samples.append(example(
                city, row[0], location,
                f"{escape(row[0])} uses physical RF channel {row[3]}. "
                f"From {coords[0]:.4f}°, {coords[1]:.4f}°, the transmitter is {position(*location)}."
            ))
        else:
            samples.append(f"<p>There are no operating digital TV assignments within 90 km of the {city} example point.</p>")
    if broadcast:
        blocks.append('<div class="station-examples">' + "".join(broadcast) + '</div>')
    page = directory / "index.html"
    page.write_text(page.read_text().replace("<!-- broadcast examples -->", "".join(blocks)))

    compass = stage / "channel-compass/index.html"
    digital_count = sum(row[4] == "Digital" for row in data["stations"])
    edition = (
        f'<p>ISED’s station file dated {escape(status["file_date"])} lists {digital_count:,} Canadian '
        'operating digital TV assignments with coordinates.</p>'
    )
    examples = '<div class="station-examples">' + "".join(samples) + '</div>'
    compass.write_text(compass.read_text().replace("<!-- compass examples -->", edition + examples))
