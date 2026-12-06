"""Browser regression tests for the static studio."""

import os
import shutil
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import Error, expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
PREFERENCES_KEY = "ar.preferences.v2"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, _format, *_args):
        pass


class StudioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        handler = partial(QuietHandler, directory=ROOT)
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        cls.addClassCleanup(server.server_close)
        cls.addClassCleanup(thread.join)
        cls.addClassCleanup(server.shutdown)
        cls.url = f"http://127.0.0.1:{server.server_port}/index.html"

        playwright = sync_playwright().start()
        cls.addClassCleanup(playwright.stop)
        executable = os.environ.get("CHROMIUM_PATH") or shutil.which("chromium")
        cls.browser = playwright.chromium.launch(executable_path=executable)
        cls.addClassCleanup(cls.browser.close)

    def open_studio(self, locale="en-US", url=None):
        page = self.browser.new_page(locale=locale, reduced_motion="reduce")
        self.addCleanup(page.close)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        self.addCleanup(lambda: self.assertEqual(errors, []))
        response = page.goto(url or self.url)
        self.assertTrue(response.ok)
        expect(page.locator("#output h3")).to_be_visible()
        return page

    def test_localization_coverage_and_language_registry(self):
        page = self.open_studio()
        languages = page.locator("#ui-language option")
        expect(languages).to_have_count(11)
        expect(page.locator("#ui-language option:disabled")).to_have_count(9)
        expect(page.locator("#ui-language option[value=ru]")).to_have_count(0)
        for locale, title, demo in (
            ("en", "Concept Engine", "Demonstration"),
            ("uk", "Конструктор концепцій", "Демонстрація"),
        ):
            page.select_option("#ui-language", locale)
            expect(page.locator("html")).to_have_attribute("lang", locale)
            expect(page.locator("#output")).to_have_attribute("lang", locale)
            expect(page.get_by_role("heading", name=title)).to_be_visible()
            expect(page.locator(".demo-marker").first).to_contain_text(demo)
            coverage = page.evaluate("""locale => {
                const copy = Locales[locale];
                const leaves = Object.entries(copy).flatMap(([key, value]) =>
                    typeof value === 'string' ? [key] : Object.keys(value).map(id => key + '.' + id));
                const missing = [...document.querySelectorAll('[data-t], [data-alt], [data-label]')]
                    .map(node => node.dataset.t || node.dataset.alt || node.dataset.label)
                    .filter(key => typeof copy[key] !== 'string' || !copy[key].trim());
                const unnamedOptions = [...document.querySelectorAll('option')]
                    .filter(option => !option.textContent.trim() || option.textContent === 'undefined').length;
                return {
                    leaves: leaves.sort(),
                    missing,
                    unnamedOptions,
                    missingChoices: Concept.groups.flatMap(group =>
                        group.ids.filter(id => !copy.values[group.id][id])),
                };
            }""", locale)
            self.assertEqual(coverage["missing"], [])
            self.assertEqual(coverage["unnamedOptions"], 0)
            self.assertEqual(coverage["missingChoices"], [])
            if locale == "en":
                english_keys = coverage["leaves"]
            else:
                self.assertEqual(coverage["leaves"], english_keys)

        ukrainian_page = self.open_studio(locale="uk-UA")
        expect(ukrainian_page.locator("html")).to_have_attribute("lang", "uk")

    def test_v02_preferences_and_independent_language_and_region(self):
        page = self.open_studio()
        page.evaluate(
            "([key, preferences]) => localStorage.setItem(key, JSON.stringify(preferences))",
            [PREFERENCES_KEY, {
                "ui": "en", "output": "uk", "budget": "2000",
                "choices": ["digital-labour", "video", "latex", "fisher", "archiving", "UA"],
                "locked": [True, False, True, False, False, True],
            }],
        )
        page.reload()
        expect(page.locator("#g-theme")).to_have_value("digital-labour")
        expect(page.locator("#g-material")).to_have_value("latex")
        expect(page.locator("#g-region")).to_have_value("UA")
        expect(page.locator("#g-region")).to_be_disabled()
        expect(page.locator("#budget")).to_have_value("2000")
        expect(page.locator("#objective")).to_have_value("explore")
        expect(page.locator("#experimentation")).to_have_value("balanced")
        expect(page.locator("#output")).to_have_attribute("lang", "uk")

        page.select_option("#ui-language", "uk")
        page.select_option("#output-language", "en")
        page.select_option("#objective", "exhibition")
        page.select_option("#experimentation", "radical")
        page.reload()
        expect(page.locator("html")).to_have_attribute("lang", "uk")
        expect(page.locator("#output")).to_have_attribute("lang", "en")
        expect(page.locator("#g-theme")).to_have_value("digital-labour")
        expect(page.locator("#g-region")).to_have_value("UA")
        expect(page.locator("#g-region")).to_be_disabled()
        expect(page.locator("#objective")).to_have_value("exhibition")
        expect(page.locator("#experimentation")).to_have_value("radical")
        expect(page.locator("#output")).to_contain_text("Research region: Ukraine")
        expect(page.locator("#output")).to_contain_text("Artistic objective: Prepare an exhibition proposal")

    def test_shuffle_changes_each_unlocked_choice_and_keeps_focus(self):
        page = self.open_studio()
        selects = page.locator("#tiles select")
        expect(selects).to_have_count(6)
        locks = page.locator("#tiles button")
        locks.nth(0).click()
        locks.nth(5).click()
        expect(locks.nth(0)).to_have_attribute("aria-pressed", "true")
        expect(selects.nth(0)).to_be_disabled()
        before = selects.evaluate_all("nodes => nodes.map(node => node.value)")
        page.locator("#shuffle").click()
        after = selects.evaluate_all("nodes => nodes.map(node => node.value)")
        self.assertEqual([old == new for old, new in zip(before, after, strict=True)],
                         [True, False, False, False, False, True])
        expect(page.locator("#shuffle")).to_be_focused()
        expect(page.locator("#download")).to_be_disabled()
        for i in range(1, 5):
            locks.nth(i).click()
        page.locator("#shuffle").click()
        expect(page.locator("#shuffle-status")).to_have_text("All blocks are locked.")
        self.assertEqual(selects.evaluate_all("nodes => nodes.map(node => node.value)"), after)

    def test_brief_generation_utf8_export_and_print(self):
        page = self.open_studio()
        page.select_option("#output-language", "uk")
        page.select_option("#g-region", "CA")
        page.select_option("#budget", "100")
        page.select_option("#objective", "prototype")
        page.select_option("#experimentation", "radical")
        expect(page.locator("#download")).to_be_disabled()
        expect(page.locator("#print")).to_be_disabled()
        page.emulate_media(media="print")
        expect(page.locator("#output")).to_be_hidden()
        expect(page.locator("#status")).to_be_visible()
        page.emulate_media(media="screen")
        page.locator("#generate").click()
        expect(page.locator("#output h3")).to_be_focused()
        expect(page.locator("#output h4")).to_have_count(5)
        expect(page.locator("#output")).to_contain_text("Регіон дослідження: Канада")
        expect(page.locator("#output")).to_contain_text("Виготовте невеликий прототип")
        expect(page.locator("#output")).to_contain_text("зворотній пробі")
        with page.expect_download() as download:
            page.locator("#download").click()
        self.assertEqual(download.value.suggested_filename, "AR-project-brief-uk.txt")
        text = download.value.path().read_text(encoding="utf-8-sig")
        self.assertIn("ШАБЛОННИЙ БРИФ ПРОЄКТУ", text)
        self.assertIn("Регіон дослідження: Канада", text)
        page.evaluate("window.print = () => { document.body.dataset.printed = 'yes'; }")
        page.locator("#print").click()
        expect(page.locator("body")).to_have_attribute("data-printed", "yes")
        page.emulate_media(media="print")
        expect(page.locator("#output")).to_be_visible()
        expect(page.locator(".print-heading")).to_have_text("Досьє проєкту")
        expect(page.locator(".print-heading")).to_be_visible()
        expect(page.locator("#dossier-title")).to_be_hidden()
        expect(page.locator("#engine")).to_be_hidden()
        expect(page.locator("#membership")).to_be_hidden()

    def test_radar_country_filter_and_membership(self):
        page = self.open_studio()
        expect(page.locator("#dimensions li")).to_have_count(5)
        expect(page.locator("#sources li")).to_have_count(6)
        expect(page.get_by_text("Show the rest of the directory")).to_be_visible()
        page.get_by_text("Show the rest of the directory").click()
        expect(page.get_by_role("link", name="ArtReview")).to_be_visible()
        page.select_option("#source-region", "UA")
        expect(page.locator("#sources li")).to_have_count(4)
        expect(page.get_by_role("link", name="ArtsLooker")).to_have_attribute("href", "https://artslooker.com/")
        expect(page.locator("#g-region")).to_have_value("global")
        page.select_option("#ui-language", "uk")
        expect(page.locator("#source-region")).to_have_value("UA")
        page.select_option("#source-region", "CA")
        expect(page.locator("#source-status")).to_contain_text("ще немає джерел")
        expect(page.locator("#plans h3")).to_have_text(["Emerging", "Established"])
        expect(page.locator("#plans .plan-price").last).to_contain_text("14,99")
        expect(page.locator("#plans button")).to_have_count(0)

    def test_navigation_keyboard_labels_and_responsive_layout(self):
        page = self.open_studio()
        page.keyboard.press("Tab")
        expect(page.get_by_role("link", name="Skip to content")).to_be_focused()
        page.keyboard.press("Enter")
        expect(page.get_by_role("main")).to_be_focused()
        expect(page.get_by_role("combobox", name="Interface language")).to_be_visible()
        expect(page.get_by_role("combobox", name="Research region")).to_be_visible()
        nav = page.get_by_role("navigation", name="Product modules").get_by_role("link")
        expect(nav).to_have_count(8)
        for link in nav.all():
            fragment = link.get_attribute("href")
            link.focus()
            page.keyboard.press("Enter")
            self.assertTrue(page.url.endswith(fragment))
            expect(page.locator(fragment).get_by_role("heading").first).to_be_in_viewport()
        for width in (320, 375, 768, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            for locale in ("en", "uk"):
                page.select_option("#ui-language", locale)
                with self.subTest(width=width, locale=locale):
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                    self.assertTrue(page.locator(".hero-figure img").evaluate("img => img.complete && img.naturalWidth > 0"))

    def test_direct_file_launch(self):
        try:
            page = self.open_studio(url=(ROOT / "index.html").as_uri())
        except Error as error:
            if "net::ERR_BLOCKED_BY_ADMINISTRATOR" in str(error):
                self.skipTest("Chromium policy blocks file URLs")
            raise
        expect(page.locator("#tiles select")).to_have_count(6)

    def test_storage_failure_keeps_studio_usable(self):
        page = self.browser.new_page()
        self.addCleanup(page.close)
        page.add_init_script("""
            Object.defineProperty(window, 'localStorage', {
                get() { throw new DOMException('Storage blocked', 'SecurityError'); }
            });
        """)
        page.goto(self.url)
        page.select_option("#ui-language", "uk")
        expect(page.locator("html")).to_have_attribute("lang", "uk")
        page.locator("#shuffle").click()
        page.locator("#generate").click()
        expect(page.locator("#download")).to_be_enabled()


if __name__ == "__main__":
    unittest.main()
