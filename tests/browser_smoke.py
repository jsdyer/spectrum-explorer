"""Exercise the built starter at a project subpath in Chromium."""
from decimal import Decimal
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import re
import os
import shutil
import tempfile
import sys
import threading
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from television import calculate
from call_signs_browser import check_call_signs


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_tower(page,root):
    for width in [320,1200]:
        page.set_viewport_size({"width":width,"height":850})
        page.goto(root+'cell-tower-rules/')
        page.click('button:text-is("29 m")')
        assert 'Below' in page.inner_text('#paper')
        assert '90 m' not in page.inner_text('#homesText')
        page.click('button:text-is("30 m")')
        assert 'Add a newspaper' in page.inner_text('#paper')
        assert page.locator("#mast").evaluate("el=>Math.abs(el.getCTM().d*160+el.getCTM().f-el.ownerSVGElement.getCTM().d*160)<0.01")
        assert '90 m' in page.inner_text('#homesText')
        assert page.inner_text('#total')=='$16,105'
        page.locator('#shared').fill('10')
        page.goto(page.locator('#share').get_attribute('href'))
        page.reload()
        page.wait_for_selector('#total')
        assert page.inner_text('#total')=='$1,180'
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')


def check_fees(page, root):
    page.goto(root + "annual-spectrum-fees/")
    page.select_option("#year","2026")
    expect(page.locator("#amount")).to_have_text("$57,500")
    for width in [320,1200]:
        page.set_viewport_size({"width":width,"height":800})
        page.get_by_role("button",name="All three tiers").click()
        expect(page.locator("#amount")).to_have_text("$111,666.70")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.get_by_role("button",name="Tiny market").click()
        expect(page.locator("#amount")).to_have_text("$250")
    page.select_option("#year","2027")
    expect(page.locator("#amount")).to_have_text("$257")
    page.fill("#other","-1")
    expect(page.locator("#error")).to_be_visible()
    expect(page.locator("#results")).to_be_hidden()
    page.get_by_role("button",name="Larger group").click()
    expect(page.locator("#amount")).to_have_text("$59,110")
    page.locator("nav a[href='../3500-mhz-auction/']").click()
    page.get_by_role("link",name="What do carriers pay each year?").click()
    expect(page.locator("#amount")).to_be_visible()


def check_frequency_links(page, root_url):
    bands = json.loads((ROOT / "dist/data/bands.json").read_text())
    for query, expected in [
        ("mhz=4.063", 4.063), ("mhz=52", 52), ("mhz=54", 54), ("mhz=0.0083", 0.0083), ("mhz=0", 0),
        ("mhz=", 3550), ("mhz=0x34", 3550), ("mhz=NaN", 3550),
        ("mhz=-1", 3550), ("mhz=300000", 3550),
    ]:
        khz = float(Decimal(str(expected)) * 1000)
        band = next(row for row in bands if row["low"] <= khz < row["high"])
        page.goto(f"{root_url}?{query}")
        expect(page.locator("#band")).to_have_text(band["label"])
        expect(page.locator("#freq")).to_have_value(str(expected))
        expect(page.locator("#unit")).to_have_value("MHz")
        if expected == 52:
            expect(page.locator("#wavelength")).to_contain_text("52,000,000 Hz ≈ 5.77 m")
        if expected == 0:
            expect(page.locator("#wavelength")).to_contain_text("above 0 Hz")
    page.get_by_role("button", name="FM · 100 MHz").click()
    expect(page.locator("#reading")).to_contain_text("100 MHz falls in")
    expect(page.locator("#services")).to_contain_text("BROADCASTING")
    expect(page.locator("#share")).to_have_attribute("href","?mhz=100")
    if page.inner_text("#tx") == "0 records":
        expect(page.locator("#count-note")).to_contain_text("No matching")
    page.locator("#record-filter").check()
    auth=json.loads((ROOT/"dist/data/authorizations.json").read_text())
    populated = [b for i,b in enumerate(bands) if any(pair[0] for pair in b["regions"].values()) or any(source["bands"][i] for source in auth["sources"].values())]
    assert page.locator("#bands option").count() == len(populated)
    expect(page.locator("#coverage")).to_contain_text(str(len(populated))+" of the "+str(len(bands)))
    page.get_by_role("button",name="AM · 600 kHz").click()
    expect(page.locator("#band")).to_have_text("535 - 1605 kHz")
    expect(page.locator("#active-source")).to_contain_text("Broadcasting")
    am=next(i for i,b in enumerate(bands) if b["low"]==535)
    count=sum(pair[0] for pair in auth["sources"]["broadcast"]["bands"][am].values())
    expect(page.locator("#tx")).to_have_text(f"{count:,} records")
    expect(page.locator("#atlas-open")).to_have_attribute("href","https://coolcode.ca/spectrumatlas/?province=BC&lowKHz=535&highKHz=1605&kind=broadcast#compare")
    page.locator("#record-source").select_option("terrestrial")
    expect(page.locator("#tx")).to_have_text(f"{sum(pair[0] for pair in bands[am]['regions'].values()):,} records")
    page.locator("#record-source").select_option("auto")
    page.get_by_role("button",name="Mobile · 3550 MHz").click()
    expect(page.locator("#record-filter")).not_to_be_checked()
    page.locator("#freq").fill("0.1")
    expect(page.locator("#notice")).to_contain_text("Find band")
    expect(page.locator("#reading")).to_contain_text("3550 MHz")
    page.set_viewport_size({"width":320,"height":800})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.set_viewport_size({"width":1280,"height":1000})
    page.locator("#unit").select_option("GHz")
    page.locator("#find").click()
    expect(page.locator("#wavelength")).to_contain_text("100,000,000 Hz ≈ 3.00 m")
    page.locator("#higher").click()
    expect(page.locator("#wavelength")).to_contain_text("108,000,000 Hz ≈ 2.78 m")


def check_band_plans(page, root):
    for width in (320, 1280):
        page.set_viewport_size({"width": width, "height": 850})
        page.goto(root + "?mhz=146.52#lookup")
        expect(page.locator("#plan-title")).to_have_text("2 m national FM calling")
        expect(page.locator("#plan-tip")).to_contain_text("another clear FM simplex channel")
        expect(page.locator("#plan-source")).to_have_attribute("href", "https://www.rac.ca/144-mhz-2m-page/")
        expect(page.locator("#rule-source")).to_have_attribute("href", re.compile(r"ised-isde.canada.ca/.+service#t1$"))
        expect(page.locator("#rule-source")).to_contain_text("item 18")
        expect(page.locator("#rule-values")).to_contain_text("144–148 MHz · Basic")
        expect(page.locator("#band")).to_have_text("146 - 148 MHz")
        expect(page.locator("#two-metre-split")).to_be_visible()
        expect(page.locator('[data-mhz="146.52"]')).to_have_attribute("aria-pressed", "true")
        expect(page.locator("#share")).to_have_attribute("href", "?mhz=146.52#lookup")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.select_option("#plan-example", "14100")
        expect(page.locator("#plan-title")).to_contain_text("beacons")
        expect(page.locator("#rule-values")).to_contain_text("Basic with Honours")
        expect(page.locator("#two-metre-split")).to_be_hidden()
        expect(page.locator('#follow a[href*="auroratrace/"]')).to_be_visible()
        page.select_option("#plan-example", "5332")
        expect(page.locator("#rule-condition")).to_contain_text("C21")
        expect(page.locator("#use")).to_contain_text("C21")
        page.fill("#freq", "5.333")
        page.press("#freq", "Enter")
        expect(page.locator("#amateur-plan")).to_be_hidden()
        expect(page.locator("#plan-example")).to_have_value("")
        page.fill("#query", "APRS")
        expect(page.locator("#plan-title")).to_have_text("2 m APRS")
        expect(page.locator("#share")).to_have_attribute("href", "?mhz=144.39#lookup")
        page.fill("#query", "70 cm")
        expect(page.locator("#rule-condition")).to_contain_text("interference")
        page.click('[data-mhz="100"]')
        expect(page.locator("#amateur-plan")).to_be_hidden()
        page.click('[data-mhz="146.52"]')
        expect(page.locator("#plan-title")).to_have_text("2 m national FM calling")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.goto(root + "?mhz=146.52&province=NS#sites")
    page.locator("#atlas-plan").click()
    expect(page.locator("#amateur-plan")).to_be_in_viewport()
    expect(page.locator("#share")).to_have_attribute("href", "?mhz=146.52&province=NS#lookup")
    page.locator("#details-link").click()
    page.get_by_role("link", name=re.compile("Compare ISED qualifications")).click()
    expect(page.locator("#plan-title")).to_have_text("2 m national FM calling")
    page.locator(".club-path").click()
    page.get_by_role("link", name="Why is 146.520 MHz a calling frequency?").click()
    expect(page.locator("#plan-example")).to_have_value("146520")


def check_twenty_metres(page, root):
    for width in (320, 1280):
        page.set_viewport_size({"width": width, "height": 860})
        page.goto(root + "?mhz=14.2&province=NS#lookup")
        expect(page.locator("#twenty-wavelength")).to_contain_text("14,200,000 Hz ≈ 21.11 m")
        expect(page.locator("#twenty-edge")).to_have_text("14.250")
        expect(page.locator("#plan-example")).to_have_value("14200")
        expect(page.locator("#plan-tip")).to_contain_text("upper sideband")
        expect(page.locator("#rule-source")).to_contain_text("item 12")
        expect(page.locator("#rule-values")).to_contain_text("Max. bandwidth 6 kHz")
        expect(page.locator("#use")).to_contain_text("AMATEUR-SATELLITE")
        expect(page.locator("#interpret")).to_contain_text("whole allocation")
        expect(page.locator("#share")).to_have_attribute("href", "?mhz=14.2&province=NS#lookup")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.click('[data-mhz="14.300"]')
        expect(page.locator("#use")).to_have_text("ISED allocation · AMATEUR")
        expect(page.locator("#plan-tip")).to_contain_text("upper sideband")
        expect(page.locator("#rule-source")).to_contain_text("item 12")
        expect(page.locator("#share")).to_have_attribute("href", "?mhz=14.3&province=NS#lookup")
        page.click('[data-mhz="14.100"]')
        expect(page.locator("#plan-title")).to_contain_text("beacons")
        page.fill("#freq", "14350")
        page.select_option("#unit", "kHz")
        expect(page.locator("#copy")).to_be_hidden()
        page.press("#freq", "Enter")
        expect(page.locator("#twenty-metres")).to_be_hidden()
        expect(page.locator("#amateur-plan")).to_be_hidden()
        page.fill("#query", "20-metre band")
        expect(page.locator("#bands option")).to_have_count(2)
        expect(page.locator("#display")).to_have_text("14.2 MHz")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.select_option("#record-source", "landmobile")
    expected = root + "?mhz=14.2&province=NS&kind=landmobile#lookup"
    page.evaluate("Object.defineProperty(navigator, 'clipboard', {configurable:true, value:{writeText:async url=>window.copied=url}})")
    page.click("#copy")
    expect(page.locator("#copy-status")).to_have_text("Link copied")
    assert page.evaluate("window.copied") == expected
    page.evaluate("delete navigator.clipboard")
    page.evaluate("Object.defineProperty(navigator, 'clipboard', {value:undefined})")
    page.click("#copy")
    expect(page.locator("#copy-url")).to_have_value(expected)
    page.goto(expected)
    expect(page.locator("#atlas-province")).to_have_value("NS")
    expect(page.locator("#record-source")).to_have_value("landmobile")
    expect(page.locator("#display")).to_have_text("14.2 MHz")
    page.fill("#query", "FM radio")
    expect(page.locator("#active-source")).to_contain_text("Broadcasting")
    page.goto(root + "?mhz=50.07#lookup")
    expect(page.locator("#plan-title")).to_contain_text("CW and beacons")
    expect(page.locator("#rule-source")).to_contain_text("item 17")


def check_radio(page,root):
    page.goto(root+"?mhz=145.8#lookup")
    expect(page.locator("#display")).to_have_text("145.8 MHz")
    receipt = json.loads((ROOT / "dist/data/status.json").read_text())
    expect(page.locator("#skips")).to_contain_text(f"{receipt['source_rows']:,} rows in the source file")
    expect(page.locator('#skips a[href="./data/status.json"]')).to_have_attribute("href", "./data/status.json")
    expect(page.locator("#follow a").first).to_have_attribute("href","https://coolcode.ca/satpasses/?site=surrey&norad=25544&view=radio&pass=high")
    page.click('[data-mhz="14.2"]')
    expect(page.locator('#follow a[href*="auroratrace/"]')).to_have_attribute("href", "https://coolcode.ca/auroratrace/?night=2024-10-10&utc=2024-10-10T23%3A25Z&view=hour#signals")
    expect(page.locator('#follow a[href*="amateur-call-signs/"]')).to_have_attribute("href", "./amateur-call-signs/?q=VE7SAR#station")
    page.click(".club-path")
    expect(page.locator('#call')).to_have_text('VE7SAR')
    expect(page.locator('#name')).to_contain_text('SURREY')
    expect(page.locator('#code b')).to_have_count(6)
    for width in (320,375,768,1280):
        page.set_viewport_size({"width":width,"height":830})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.click('#listen')
    expect(page.locator('#listen')).to_have_text("Stop")
    page.wait_for_selector("#code .playing")
    page.select_option('#speed','6')
    expect(page.locator('#listen')).to_have_text("Play VE7SAR")
    page.click('#surrey')
    expect(page.locator('#rows')).to_contain_text('SURREY')
    while 'VE7SAR' not in page.inner_text('#rows') and page.is_enabled('#next'):
        page.click('#next')
    expect(page.locator('#rows')).to_contain_text('VE7SAR')
    page.locator('#rows button',has_text="VE7SAR").first.click()
    page.click('#permalink')
    expect(page.locator('#call')).to_have_text("VE7SAR")
    page.click('#events')
    expect(page.locator('#on')).to_be_visible()
    page.click('#clear')
    expect(page.locator('#on')).to_be_hidden()
    page.fill('#query','NOT A REAL SPECIAL EVENT 999990000')
    expect(page.locator('#station')).to_be_hidden()
    expect(page.locator('#status')).to_contain_text('No matches')
    page.click('#surprise')
    expect(page.locator('#station')).to_be_visible()
    page.goto(root+'amateur-call-signs/?q=VE7SAR&on=2025-02-29')
    expect(page.locator('#status')).to_contain_text('unknown record type or date')
    page.click('#clear')
    expect(page.locator('#call')).to_have_text('VE7SAR')
    page.goto(root + "amateur-study/")
    expect(page.locator("#summary")).to_have_text("984 questions · 50 days")
    page.select_option("#level", "advanced")
    expect(page.locator("#summary")).to_have_text("549 questions · 28 days")
    assert page.get_attribute("#lookup", "href").endswith("?p_level_id=1")
    page.click("#toggle")
    assert page.is_hidden("#results")
    page.check("#A-001")
    page.select_option("#day", "3")
    assert "A-001-005-011" in page.inner_text("#ranges")
    with page.expect_download() as download:
        page.click("#export")
    assert download.value.suggested_filename == "ised-advanced-study-plan.csv"
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    check_call_signs(page,root)


def check_spectrum(page, root_url):
    page.goto(root_url)
    expect(page.locator("#band-page")).to_be_visible()
    page.click("#reset-range")
    expect(page.locator("#range-title")).to_have_text("0 Hz to 300 GHz")
    page.locator("#overview").click(position={"x":0,"y":10})
    expect(page.locator("#band")).to_contain_text("0 - 8.3 kHz")
    page.locator("#sweep").focus()
    page.keyboard.press("ArrowRight")
    expect(page.locator("#band")).to_contain_text("8.3 - 9 kHz")
    page.click("#zoom-band")
    expect(page.locator("#detail-axis-unit")).to_have_text("kHz")
    page.click("#reset-range")
    box = page.locator("#detail").bounding_box()
    page.mouse.move(box["x"]+box["width"]*.1,box["y"]+10)
    page.mouse.down()
    page.mouse.move(box["x"]+box["width"]*.2,box["y"]+10,steps=5)
    page.mouse.up()
    assert 40000<float(page.input_value("#freq"))<50000
    assert not page.is_disabled("#zoom-out")
    page.get_by_role("button",name="Mobile · 3550 MHz").click()
    atlas = "https://coolcode.ca/spectrumatlas/?province=BC&lowKHz=3500000&highKHz=3650000"
    expect(page.locator("#atlas-region")).to_have_attribute("href",atlas)
    expect(page.locator('#rows a[aria-label*="British Columbia"]')).to_have_attribute("href",atlas)
    page.goto(root_url+'?mhz=3550&province=NS#sites')
    expect(page.locator('#atlas-province')).to_have_value('NS')
    expect(page.locator('#mapDetail')).to_contain_text('Nova Scotia')
    expect(page.locator('#atlas-city')).to_have_attribute('href',atlas.replace('=BC','=NS')+'&city=halifax&km=25#compare')
    expect(page.locator('#share')).to_have_attribute('href','?mhz=3550&province=NS')
    page.set_viewport_size({"width":320,"height":800})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.locator('#atlas-province').select_option('BC')
    expect(page.locator('#atlas-open')).to_have_attribute('href',atlas+'#compare')
    expect(page.locator('#mapDetail')).to_contain_text('British Columbia')
    page.set_viewport_size({"width":1280,"height":1000})
    page.locator("#band-page").click()
    expect(page.locator('a[aria-label*="British Columbia"]')).to_have_attribute("href",atlas+"#map-label")
    expect(page.locator("h1")).to_contain_text("3500")
    page.get_by_role("link",name="British Columbia",exact=True).click()
    expect(page.locator("h1")).to_contain_text("British Columbia")
    expect(page.locator(":target")).to_have_count(1)
    expect(page.locator("tr:has(:target) a[aria-label]")).to_have_attribute("href",atlas+"#map-label")
    page.set_viewport_size({"width":320,"height":800})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.set_viewport_size({"width":1280,"height":1000})


def check_channel_compass(page, root_url):
    """Use the public navigation and compare the compass readouts with the saved edition."""
    data = json.loads((ROOT / "dist/tv-transmitters/stations.json").read_text())
    compass_link = page.get_by_role("link", name=re.compile("Channel Compass", re.I))
    expect(compass_link.first).to_be_visible()
    page.goto(root_url)
    compass_link.first.click()
    page.set_viewport_size({"width": 360, "height": 800})
    expect(page.get_by_role("heading", level=1)).to_contain_text("Channel Compass")
    canonical = "https://coolcode.ca/spectrum-explorer/channel-compass/"
    expect(page.locator('link[rel="canonical"]')).to_have_attribute("href", canonical)
    assert canonical in (ROOT / "dist/sitemap.xml").read_text()
    station = page.locator("#ac-station")
    for city, callsign in [("Halifax", "CBHT-DT"), ("Vancouver", "CBUT-DT")]:
        page.get_by_role("button", name=city, exact=True).click()
        coords = data["examples"][city]
        digital = [(calculate(*coords, *r[-2:])[0], r) for r in data["stations"] if r[4] == "Digital"]
        nearby = sorted((km, r) for km, r in digital if km <= 90)
        row = next((r for _, r in nearby if r[0] == callsign), nearby[0][1])
        callsign = row[0]
        km, bearing = calculate(*coords, *row[-2:])
        expect(station).to_have_value(callsign)
        expect(page.locator("#ac-rf")).to_have_text(str(row[3]))
        expect(page.locator("#ac-km")).to_have_text(f"{km:.1f} km")
        expect(page.locator("#ac-bearing")).to_have_text(f"{round(bearing) % 360}°")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    slider = page.locator("#ac-range")
    slider.focus()
    slider.press("Home")
    slider.press("ArrowRight")
    expect(slider).to_have_value("1")
    canvas = page.locator(".ac-canvas")
    canvas.scroll_into_view_if_needed()
    box = canvas.bounding_box()
    cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(cx, cy - box["height"] / 4)
    page.mouse.down()
    page.mouse.move(cx + box["width"] / 4, cy)
    page.mouse.up()
    assert abs(int(slider.input_value()) - 90) <= 1
    page.locator("#ac-align").click()
    expect(slider).to_have_value(str(round(bearing) % 360))

    page.locator("#ac-custom-settings summary").click()
    form = page.locator("#ac-custom")
    requests = []
    page.on("request", lambda req: requests.append(req.url))
    page.locator("#ac-lat").fill("0")
    page.locator("#ac-lon").fill("0")
    page.locator("#ac-radius").fill("1")
    form.locator('button[type="submit"]').click()
    expect(page.locator("#ac-status")).to_contain_text("0 operating")
    expect(page.locator("#ac-bearing")).to_have_text("—")
    page.locator("#ac-lat").fill(str(row[-2]))
    page.locator("#ac-lon").fill(str(row[-1]))
    form.locator('button[type="submit"]').click()
    station.select_option(callsign)
    expect(page.locator("#ac-km")).to_have_text("0.0 km")
    expect(page.locator("#ac-bearing")).to_have_text("—")
    expect(page.locator("#ac-offset")).to_contain_text("At transmitter coordinates")
    assert not requests, requests

    page.route("**/tv-transmitters/stations.json", lambda route: route.abort())
    page.reload()
    expect(page.locator("#ac-status")).to_contain_text(re.compile("unavailable|could not|failed|unable", re.I))


def check_radio_search(page,root_url):
    bands=json.loads((ROOT/"dist/data/bands.json").read_text())
    counts=json.loads((ROOT/"dist/data/authorizations.json").read_text())["sources"]["broadcast"]["bands"]
    def check_broadcast(khz):
        i=next(i for i,b in enumerate(bands) if b["low"]<=khz<b["high"])
        total=sum(row[0] for row in counts[i].values())
        assert total>0
        expect(page.locator("#tx")).to_have_text(f"{total:,} records")
        expect(page.locator("#atlas-open")).to_have_attribute("href",re.compile(r"kind=broadcast"))
    for width in (360,1280):
        page.set_viewport_size({"width":width,"height":800})
        page.goto(root_url)
        page.wait_for_selector('#rows tr')
        page.fill('#query','AM radio')
        expect(page.locator("#freq")).to_have_value("600")
        expect(page.locator("#unit")).to_have_value("kHz")
        expect(page.locator("#wavelength")).to_contain_text("499.65 m")
        check_broadcast(600)
        page.select_option('#record-source','terrestrial')
        expect(page.locator("#tx")).to_have_text("0 records")
        page.locator('#follow button').click()
        check_broadcast(600)
        page.select_option('#record-source','terrestrial')
        page.click('[data-mhz="0.6"]')
        check_broadcast(600)
        page.fill('#query','FM radio')
        expect(page.locator("#freq")).to_have_value("100")
        check_broadcast(100000)
        for query in ('shortwave','longwave'):
            page.fill('#query',query)
            assert page.locator('#bands option').count()>1
            expect(page.locator("#notice")).to_contain_text("all services")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")


def check_rink(page,root):
    for width in (320,1220):
        page.set_viewport_size({"width":width,"height":850})
        page.goto(root)
        expect(page.locator('#rink-result')).to_have_text('≈ 20.15')
        expect(page.locator('#freq')).to_have_value('3550')
        expect(page.locator('#rink-metres')).to_have_text('3.03 m')
        expect(page.locator('#rink-inset')).to_be_hidden()
        page.locator('[data-rink="590"]').focus()
        page.keyboard.press('Enter')
        expect(page.locator('#rink-result')).to_have_text('≈ 8.34')
        expect(page.locator('#rink-mini rect')).to_have_count(8)
        expect(page.locator('#rink-band')).to_have_attribute('href','./bands/535-khz/')
        page.click('#rink-tune')
        expect(page.locator('#freq')).to_have_value('590')
        expect(page.locator('#unit')).to_have_value('kHz')
        expect(page.locator('#atlas-open')).to_have_attribute('href',re.compile('kind=broadcast'))
        page.click('#rink-reverse')
        page.click('[data-rink="1575420"]')
        expect(page.locator('#rink-metres')).to_have_text('19.03 cm')
        page.click('[data-rink="2412000"]')
        expect(page.locator('#rink-result')).to_have_text('≈ 490.46')
        expect(page.locator('#rink-span')).to_contain_text('1 m')
        page.goto(page.locator('#rink-share').get_attribute('href'))
        page.reload()
        expect(page.locator('[data-rink="2412000"]')).to_have_attribute('aria-pressed','true')
        expect(page.locator('#freq')).to_have_value('2412')
        page.click('#rink-method summary')
        expect(page.locator('#rink-math')).to_contain_text('490.46 wavelengths')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.goto(root+'?mhz=14.2&province=NS#lookup')
        expect(page.locator('#rink-choices')).to_be_hidden()
        page.click('#rink-reverse')
        expect(page.locator('#rink-metres')).to_have_text('21.11 m')
        expect(page.locator('#rink-share')).to_have_attribute('href',root+'?mhz=14.2#rink')
        page.fill('#freq','0')
        expect(page.locator('#rink-reverse')).to_be_hidden()
        page.click('#find')
        expect(page.locator('#rink-reverse')).to_be_hidden()
        page.goto(root+'?mhz=0#rink')
        expect(page.locator('#rink-fallback')).to_be_visible()
        expect(page.locator('#rink-metres')).to_have_text('3.03 m')
        page.click('[data-rink="590"]')
        expect(page.locator('#rink-fallback')).to_be_hidden()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')


def check_receiver(page, root):
    page.goto(root+'?mhz=14.2&province=NS&city=halifax&km=15#lookup')
    expect(page.locator('#display')).to_have_text('14.2 MHz')
    page.click('#pin')
    page.select_option('#step','100')
    page.click('#increment')
    expect(page.locator('#pair-readings')).to_contain_text('14.3 MHz')
    expect(page.locator('#difference')).to_contain_text('100 kHz apart')
    sources = page.locator('#pair-readings small').all_text_contents()
    assert len(sources)==2 and page.is_visible('#different-sources') == (sources[0]!=sources[1])
    page.select_option('#record-source','terrestrial')
    expect(page.locator('#different-sources')).to_be_hidden()
    page.select_option('#record-source','auto')
    page.goto(page.eval_on_selector('#share','a=>a.href'))
    expect(page.locator('#pair-readings')).to_contain_text('14.2 MHz')
    page.click('#swap')
    expect(page.locator('#freq')).to_have_value('14.2')
    expect(page.locator('#companion')).to_have_attribute('href',re.compile(r'mhz=14.2&city=halifax&km=15#map-label$'))
    page.select_option('#dial-region','BC')
    expect(page.locator('#atlas-province')).to_have_value('BC')
    assert 'city=' not in page.locator('#companion').get_attribute('href')
    page.click('#clear-memory')
    expect(page.locator('#memory')).to_be_hidden()
    page.focus('#dial')
    page.keyboard.press('Home')
    expect(page.locator('#freq')).to_have_value('14')
    page.select_option('#step','100')
    page.click('#decrement')
    expect(page.locator('#freq')).to_have_value('13.9')


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None)
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                check_rink(page, f"http://127.0.0.1:{server.server_port}/example-tool/")
                check_receiver(page, f"http://127.0.0.1:{server.server_port}/example-tool/")
                check_radio_search(page, f"http://127.0.0.1:{server.server_port}/example-tool/")
                check_twenty_metres(page, f"http://127.0.0.1:{server.server_port}/example-tool/")
                check_band_plans(page, f"http://127.0.0.1:{server.server_port}/example-tool/")
                check_radio(page, f"http://127.0.0.1:{server.server_port}/example-tool/")
                check_spectrum(page, f"http://127.0.0.1:{server.server_port}/example-tool/")
                check_frequency_links(page, f"http://127.0.0.1:{server.server_port}/example-tool/")
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")
                page.wait_for_selector('#rows tr')
                assert page.locator('#rows tr').count() == 13
                assert '3500' in page.locator('#band').inner_text()
                page.locator('#map path[data-region="NS"]').focus()
                page.keyboard.press('Enter')
                assert 'Nova Scotia' in page.locator('#mapDetail').inner_text()
                page.fill('#freq','3600'); page.click('#find')
                assert '3650' in page.locator('#band').inner_text()
                page.fill('#query','amateur')
                assert 'amateur' in page.locator('#services').inner_text().lower()
                page.select_option('#scale','1')
                page.fill('#freq','-1'); page.click('#find')
                assert 'Enter a frequency' in page.locator('#notice').inner_text()
                page.screenshot(path=str(screenshots / "desktop.png"), full_page=True)
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"), full_page=True)
                page.get_by_role("link",name="See assigned call sign totals by province and territory").click()
                assert "assigned call signs" in page.locator(".intro").inner_text()
                assert page.locator("tbody tr").count() >= 13
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")
                page.get_by_role('link',name='Find over-the-air TV stations near a receiving point').click()
                page.locator('#station-rows').get_by_text('CBHT-DT',exact=True).wait_for()
                page.get_by_role('button',name='Vancouver').click()
                page.locator('#station-rows').get_by_text('CBUT-DT',exact=True).wait_for()
                assert 'RF channel 35' in page.locator('main').inner_text()
                page.locator('#lat').fill('0');page.locator('#lon').fill('0');page.get_by_role('button',name='Find stations').click()
                assert '0 operating' in page.locator('#station-status').inner_text()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                check_channel_compass(page, f"http://127.0.0.1:{server.server_port}/example-tool/")
                root=f"http://127.0.0.1:{server.server_port}/example-tool/"
                page.goto(root)
                page.get_by_role('link',name='What did carriers pay for 5G spectrum?').click()
                page.wait_for_selector('#geo path')
                assert page.locator('#geo path').count()==172
                assert '$2,089,828,000' in page.inner_text('#reading')
                page.select_option('#bidder','RO')
                assert '$777,434,924' in page.inner_text('#reading')
                assert '$3,325,600,269' in page.inner_text('#reading')
                assert 'AS812' in page.locator('#reading a').get_attribute('href')
                page.click('#zoom')
                page.select_option('#area','4-015')
                assert 'cannot be isolated' in page.inner_text('#reading')
                assert '$10,200 assignment for 6 areas' in page.inner_text('#roster')
                page.reload()
                page.wait_for_selector('#geo path')
                assert page.input_value('#area')=='4-015' and page.input_value('#bidder')=='RO'
                assert page.get_attribute('#zoom','aria-pressed')=='true'
                page.set_viewport_size({'width':320,'height':800})
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                with page.expect_download() as event:
                    page.click('#download')
                assert event.value.suggested_filename=='3500-mhz-RO-areas.csv'
                page.get_by_role('button',name='Vancouver',exact=True).click()
                assert '$488,360,070' in page.inner_text('#reading')
                page.locator('#blocks a').first.click()
                page.wait_for_selector('#rows tr')
                assert page.input_value('#freq')=='3455'
                check_fees(page,root)
                check_tower(page,root)
                assert not errors, errors
                browser.close()
            print("Browser checks passed: published data interaction and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
