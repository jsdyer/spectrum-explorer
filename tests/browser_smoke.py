"""Exercise the built starter at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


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
                assert not errors, errors
                browser.close()
            print("Browser checks passed: published data interaction and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
