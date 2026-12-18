"""Exercise the article's VE7SAR example including actual Web Audio scheduling."""
from playwright.sync_api import expect


def check_call_signs(page, root):
    url = root + "amateur-call-signs/?q=VE7SAR#station"
    page.goto(url)
    expect(page.locator("#call")).to_have_text("VE7SAR")
    expect(page.locator("#beacon")).to_contain_text("synthesizes")
    expect(page.get_by_role("link", name="VE7SAR/B beacon")).to_have_attribute(
        "href", "https://www.ve7sar.net/beacons/6m-beacon")
    expect(page.get_by_role("link", name="50.070 MHz")).to_have_attribute("href", "../?mhz=50.07#lookup")
    expect(page.locator("#timing")).to_have_text("100 ms dot · 300 ms dash · 5.5 s total")
    expect(page.locator("#track i")).to_have_count(18)
    for width in [320, 375, 768, 1280]:
        page.set_viewport_size({"width":width, "height":830})
        expect(page.get_by_role("button", name="Search", exact=True)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        # Check the rendered ratio separately from the numeric timing readout.
        ratio = page.locator("#track i").evaluate_all(
            "bars => bars[3].getBoundingClientRect().width/bars[0].getBoundingClientRect().width")
        assert abs(ratio-3) < 0.03

    # Observe the browser's oscillator and gain envelopes without replacing playback.
    page.evaluate("""() => {
        window.tones = [];
        const start = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function(time) {
            window.pitch = this.frequency.value;
            return start.call(this,time);
        };
        for (const method of ['setValueAtTime','linearRampToValueAtTime']) {
            const original = AudioParam.prototype[method];
            AudioParam.prototype[method] = function(value,time) {
                if (value === 0) window.tones.push(time);
                return original.call(this,value,time);
            };
        }
    }""")
    listen = page.locator("#listen")
    listen.press("Enter")
    expect(page.locator("#code .playing")).to_be_visible()
    assert page.evaluate("window.pitch") == 600
    assert page.evaluate("tones.map(t => Math.round(1000*(t-tones[0])))") == [
        0,100,200,300,400,500,600,900, 1200,1300, 1600,1900,2000,2300,2400,2500,2600,2700,2800,2900,
        3200,3300,3400,3500,3600,3700, 4000,4100,4200,4500, 4800,4900,5000,5300,5400,5500]
    page.select_option("#speed","6")
    expect(listen).to_have_text("Play VE7SAR")
    expect(page.locator("#timing")).to_have_text("200 ms dot · 600 ms dash · 11.0 s total")
    page.evaluate("window.tones = []")
    seven = page.get_by_role("button",name="Play 7, dash dash dot dot dot")
    seven.press("Space")
    expect(seven).to_have_class("playing")
    assert page.evaluate("tones.map(t => Math.round(1000*(t-tones[0])))") == [
        0,600,800,1400,1600,1800,2000,2200,2400,2600]
    listen.press("Enter")
    expect(page.locator("#code .playing")).to_have_count(0)
    expect(listen).to_have_text("Play VE7SAR")
    page.select_option("#speed","18")
    expect(page.locator("#timing")).to_have_text("67 ms dot · 200 ms dash · 3.7 s total")
    page.fill("#query","Surrey BC")
    page.select_option("#facet","Sponsored club")
    page.locator("#rows button").filter(has_not_text="VE7SAR").first.click()
    expect(page.locator("#beacon")).to_be_hidden()
    expect(listen).to_be_focused()

    # If the capture cannot be read, only the labelled saved example should remain.
    page.route("**/amateur-call-signs/records.json",lambda route:route.fulfill(status=503),times=1)
    page.goto(url)
    expect(page.locator("#status")).to_contain_text("Showing a saved example")
    expect(page.locator("#filters")).to_be_hidden()
    expect(page.locator("#station")).to_be_hidden()
    expect(page.locator("#rows")).to_contain_text("VE7SAR")
    page.reload()
    expect(page.locator("#station")).to_be_visible()
