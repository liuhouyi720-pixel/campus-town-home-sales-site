"""Verify the report in headless Chromium. Requires Playwright for Python."""

from contextlib import contextmanager
from decimal import Decimal, ROUND_HALF_UP
from fractions import Fraction
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from runpy import run_path
from statistics import median
from threading import Thread
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PREFIX = "/campus-town-home-sales-site/"
calculation = run_path(str(ROOT / "scripts/audit-calculations.py"))
raw_rows = calculation["audit_rows"]()[1]
VALID = [row for row in raw_rows if 10_000 <= row["price"] <= 5_000_000]


class PagesHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith(PREFIX):
            self.send_error(404)
            return
        self.path = "/" + self.path.removeprefix(PREFIX)
        super().do_GET()

    def log_message(self, *args):
        pass


@contextmanager
def serve():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(PagesHandler, directory=ROOT)) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}{PREFIX}"
        finally:
            server.shutdown()


def select(page, name, value):
    page.locator(f"#explore-filters select[name={name}]").select_option(str(value))


def expected_rows(*, place="", year="", beds="", low=10_000, high=5_000_000, **features):
    key, _, label = place.partition(":")
    for row in VALID:
        if place and (row["university"] if key == "campus" else row["place"]) != label:
            continue
        if year and (not row["sold"] or row["sold"].year != int(year)):
            continue
        if beds and row["beds"] != int(beds):
            continue
        if not low <= row["price"] <= high:
            continue
        if all(value == "any" or {"0": "no", "1": "yes"}.get(row[f"has_{key}"], "unknown") == value
               for key, value in features.items()):
            yield row


def formatted_median(values, suffix="", dollars=False):
    if not values:
        return "—"
    number = Decimal(str(median(values))).quantize(Decimal("1") if dollars else Decimal(".1"), rounding=ROUND_HALF_UP)
    return f"${number:,}" if dollars else f"{number:,.1f}{suffix}"


def decimals(value, places):
    if isinstance(value, Fraction):
        value = Decimal(value.numerator) / Decimal(value.denominator)
    return Decimal(str(value)).quantize(Decimal(1).scaleb(-places), rounding=ROUND_HALF_UP)


def verify_chart_values(page):
    data = calculation["independent"]()
    for selector, question, num_values, row_label in [
        ("#median-chart", "q1", 1, "price"),
        ("#gap-chart", "q2", 2, "price"),
        ("#campus-change-chart", "q4", 1, "change"),
        ("#campus-days-chart", "q5", 1, "days"),
        ("#campus-tax-chart", "q6", 1, "tax"),
        ("#bedroom-chart", "q7", 1, "price"),
        ("#q8-chart", "q8", 1, "days"),
    ]:
        records = data[question]
        if question == "q7":
            records = records["3"]
        elif question == "q8":
            records = records[0]
        rows = page.locator(selector + " li").evaluate_all("""rows => rows.map(row => [
          row.querySelector(".city").textContent,
          [...row.querySelectorAll(".chart-value")].map(value => value.lastChild.textContent),
          row.querySelector(".sale-count")?.textContent,
          row.querySelector(".gap")?.textContent
        ])""")
        assert {label for label, *_ in rows} == records.keys(), question
        for label, values, count, gap in rows:
            record = records[label]
            if row_label == "price":
                expected = [f"${decimals(value, 0):,}" for value in record[1:1 + num_values]]
            elif row_label == "change":
                expected = [f"{decimals(record[4] * 100, 1):+.1f}%"]
            elif row_label == "tax":
                expected = [f"{decimals(record[3] * 100, 1):.1f}%"]
            else:
                expected = [f"{decimals(record[1], 1):.1f} days" if record[1] is not None else "Unavailable"]
            assert values == expected, (question, label, values, expected)
            if question in ("q7", "q8"):
                assert count == f"{record[2]:,} {'sale' if record[2] == 1 else 'sales'}"
            if question == "q2":
                assert gap == f"Gap {decimals(record[3] * 100, 1):.1f}%"

    for side, rank_index in (("left", 0), ("right", 2)):
        endpoints = page.locator(f"#rank-chart .slope-{side} li").evaluate_all("""rows => rows.map(row => [
          row.querySelector(".slope-city-name").textContent, row.querySelector(".slope-rank").textContent
        ])""")
        assert {name: int(rank) for name, rank in endpoints} == {city: row[rank_index] for city, row in data["q3"].items()}

    q9 = data["q9"]["Gainesville, FL|2025"][0]
    q10 = next(row for row in data["q10"] if row[:3] == ["Purdue University", 400_000, 3])
    for selector, expected in (("#q9-chart", q9), ("#q10-chart", q10[5])):
        counts = page.locator(selector + " .monthly-count").all_text_contents()
        assert [int(value.replace(",", "")) for value in counts] == expected


def verify_kpis(root, rows):
    rows = list(rows)
    expected = {
        "count": f"{len(rows):,}",
        "price": formatted_median([row["price"] for row in rows], dollars=True),
        "days": formatted_median([row["days"] for row in rows if row["days"] is not None and row["days"] >= 0], " days"),
        "miles": formatted_median([row["distance"] for row in rows], " miles")
    }
    for key, value in expected.items():
        expect(root.locator(f"[data-stat={key}]")).to_have_text(value)


def verify_questions(page):
    charts = [
        ("#median-chart", 18, "Davis, CA", "$889,000"),
        ("#gap-chart", 18, "Athens, GA", "32.8%"),
        ("#rank-chart .slope-left", 18, "3 cities change rank", "9 to 11"),
        ("#campus-change-chart", 11, "University of Illinois Urbana-Champaign", "+7.6%"),
        ("#campus-days-chart", 11, "University of Georgia", "27.0 days"),
        ("#campus-tax-chart", 11, "Purdue University", "0.6%"),
        ("#bedroom-chart", 18, "Champaign, IL", "$215,000"),
        ("#q8-chart", 18, "Madison, WI", "6.0 days"),
        ("#q9-chart", 12, "June", "223 sales"),
        ("#q10-chart", 8, "Purdue University", "3.8 miles")
    ]
    for question, (selector, count, answer, value) in enumerate(charts, 1):
        section = page.locator(f"#q{question}")
        expect(section).to_be_visible()
        expect(section.locator(".answer")).to_contain_text(answer)
        expect(section).to_contain_text(value)
        chart = section.locator(selector)
        expect(chart.locator("li")).to_have_count(count)
        expect(section.locator(".chart-title")).to_be_visible()
        chart.locator("button").first.hover()
        expect(section.get_by_role("tooltip")).to_be_visible()
        page.keyboard.press("Escape")
    expect(page.locator("#gap-explanation")).to_contain_text("$81,510,000")
    expect(page.locator("#gap-explanation")).to_contain_text("$462,575")
    expect(page.locator("#rank-changes li")).to_have_count(3)
    expect(page.locator("#campus-decreases li")).to_have_count(2)
    expect(page.locator("#campus-days-chart .days-fastest")).to_have_count(4)
    expect(page.locator("#q8-chart .days-fastest")).to_have_count(2)
    expect(page.locator("#q8-chart li").last).to_contain_text("0 sales")
    verify_chart_values(page)


def verify_local_controls(page):
    page.locator("#bedroom-count").select_option("4")
    expect(page.locator("#bedroom-answer")).to_contain_text("$270,000")
    expect(page.locator("#bedroom-chart .chart-leader")).to_contain_text("Urbana, IL")
    page.locator("#q8-min-price").fill("200000")
    page.locator("#q8-max-price").fill("200000")
    expect(page.locator("#q8-max-thumb")).to_have_value("200000")
    expect(page.locator("#q8-chart")).to_contain_text("0 sales")
    page.locator("#q9-city").select_option("Davis, CA")
    page.locator("#q9-year").select_option("2026")
    expect(page.locator("#q9-answer")).to_contain_text("January and March tied")
    expect(page.locator("#q9-chart .monthly-peak")).to_have_count(2)
    expect(page.locator("#q9-chart .monthly-count").last).to_have_text("0")
    page.locator("#q10-campus").select_option("University of Wisconsin-Madison")
    expect(page.locator("#q10-answer")).to_contain_text("5.0 miles")
    page.locator("#q10-budget-slider").press("ArrowRight")
    expect(page.locator("#q10-budget")).to_have_value("400001")
    page.locator("#q10-bedrooms").select_option("34")
    expect(page.locator("#q10-answer")).to_contain_text("No sales match")


def verify_sort(table):
    for key in ("city", "count", "price", "days", "miles"):
        button = table.locator(f"[data-sort={key}]")
        previous = None
        for _ in range(2):
            button.click()
            header = button.locator("..")
            direction = header.get_attribute("aria-sort")
            assert direction in ("ascending", "descending") and direction != previous
            previous = direction
            expect(button.locator("span")).to_have_text("↑" if direction == "ascending" else "↓")
            index = ("city", "count", "price", "days", "miles").index(key)
            values = [row[index] for row in table.locator("tbody tr").evaluate_all(
                "rows => rows.map(row => [...row.cells].map(cell => cell.textContent))")]
            if key != "city":
                values = [Decimal(value.replace("$", "").replace(",", "").split()[0]) for value in values if value != "—"]
            assert values == sorted(values, reverse=direction == "descending"), (key, direction, values)


def verify_exploration(page, browser):
    kpis = page.locator(".explore-kpis")
    ready = page.locator("#report")
    expect(ready).to_be_visible()
    verify_kpis(kpis, VALID)
    verify_sort(page.locator(".explore-table"))
    parked = page.locator("#q1, #q2, #q3, #q4, #q5, #q6, #q7, #q8, #q9, #q10").all_text_contents()

    for key in ("garage", "basement", "fireplace"):
        expect(page.locator(f"#explore select[name={key}] option")).to_have_text(["Any", "Yes", "No", "Unknown"])
        for value in ("yes", "no", "unknown"):
            select(page, key, value)
            verify_kpis(kpis, expected_rows(**{key: value}))
        select(page, key, "any")
    map_buttons = page.locator(".map-markers button")
    expect(map_buttons).to_have_count(11)
    campus = "University of Wisconsin-Madison"
    marker = page.locator(".map-markers").get_by_role("button", name=campus, exact=True)
    marker.click()
    expect(marker).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#explore select[name=place]")).to_have_value(f"campus:{campus}")
    verify_kpis(kpis, expected_rows(place=f"campus:{campus}"))

    controls = {"place": f"campus:{campus}", "year": "2025", "beds": "3", "garage": "yes", "basement": "unknown", "fireplace": "no"}
    for key, value in controls.items():
        select(page, key, value)
    page.locator("#explore-min-price").fill("250001")
    page.locator("#explore-max-price").fill("600000")
    expect(page.locator("#explore-min-thumb")).to_have_value("250001")
    expect(page.locator("#explore-max-thumb")).to_have_value("600000")

    thumb = page.locator("#explore-max-thumb")
    thumb.scroll_into_view_if_needed()
    box = thumb.bounding_box()
    start = box["x"] + 10.8 + (box["width"] - 21.6) * (600_000 - 10_000) / 4_990_000
    center = box["y"] + box["height"] / 2
    page.mouse.move(start, center)
    page.mouse.down()
    page.mouse.move(start + 35, center, steps=8)
    page.mouse.up()
    high = int(thumb.input_value())
    assert high > 600_000
    expect(page.locator("#explore-max-price")).to_have_value(str(high))
    thumb.press("ArrowLeft")
    high -= 1
    expect(page.locator("#explore-max-price")).to_have_value(str(high))

    subset = dict(low=250_001, high=high, **controls)
    verify_kpis(kpis, expected_rows(**subset))
    query = {**controls, "min": "250001", "max": str(high)}
    assert parse_qs(urlsplit(page.url).query) == {key: [value] for key, value in query.items()}
    shared_url = page.locator("#explore-link").get_attribute("href")

    comparisons = page.locator(".compare-card")
    for index, place in enumerate(("city:Champaign, IL", "campus:Purdue University")):
        expect(comparisons.nth(index).locator("option")).to_have_count(29)
        comparisons.nth(index).locator("select").select_option(place)
        verify_kpis(comparisons.nth(index), expected_rows(**{**subset, "place": place}))

    assert page.locator("#q1, #q2, #q3, #q4, #q5, #q6, #q7, #q8, #q9, #q10").all_text_contents() == parked
    reopened = browser.new_page(viewport={"width": 375, "height": 900}, color_scheme="dark")
    reopened.goto(shared_url)
    for key, value in controls.items():
        expect(reopened.locator(f"#explore select[name={key}]")).to_have_value(value)
    for widget in ("price", "thumb"):
        expect(reopened.locator(f"#explore-min-{widget}")).to_have_value("250001")
        expect(reopened.locator(f"#explore-max-{widget}")).to_have_value(str(high))
    verify_kpis(reopened.locator(".explore-kpis"), expected_rows(**subset))
    reopened.reload()
    verify_kpis(reopened.locator(".explore-kpis"), expected_rows(**subset))
    reopened.close()

    page.locator("#explore-reset").click()
    verify_kpis(kpis, VALID)
    assert not urlsplit(page.url).query


def audit():
    with serve() as url, sync_playwright() as playwright:
        launch = {"args": ["--no-sandbox"]}
        if Path("/usr/bin/chromium").is_file():
            launch["executable_path"] = "/usr/bin/chromium"
        browser = playwright.chromium.launch(**launch)
        page = browser.new_page(viewport={"width": 1280, "height": 900}, color_scheme="light")
        page.set_default_timeout(8_000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        held = []
        pattern = "**/data/college_town_home_sales.csv"
        page.route(pattern, lambda route: held.append(route))
        with page.expect_request(pattern):
            page.goto(url, wait_until="domcontentloaded")
        expect(page.locator("#status")).to_have_text("Loading the home sales data…")
        expect(page.locator("#report")).to_be_hidden()
        assert held
        held[0].continue_()
        expect(page.locator("#report")).to_be_visible()
        page.unroute(pattern)
        expect(page).to_have_title("College-town home sales report")
        verify_questions(page)
        verify_exploration(page, browser)
        verify_local_controls(page)
        expect(page.get_by_role("heading", name="Data & Methods")).to_be_visible()
        expect(page.get_by_role("heading", name="Data quality")).to_be_visible()
        expect(page.get_by_role("heading", name="Working with a coding agent")).to_be_visible()
        expect(page.locator("#methods")).to_contain_text("Some", ignore_case=True)
        expect(page.locator("#methods cite")).to_contain_text("version 1.0")
        for width in (320, 375, 720, 768, 1200, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            for theme in ("light", "dark"):
                expect(page.locator("html")).to_have_attribute("data-theme", theme)
                assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), (width, theme)
                assert page.locator(".map-view > img").evaluate("img => img.complete && !!img.naturalWidth")
                assert (page.locator(".map-view > img").evaluate("img => getComputedStyle(img).filter") != "none") == (theme == "dark")
                page.get_by_role("button", name="Dark mode").click()
        page.set_viewport_size({"width": 320, "height": 900})
        page.locator(".map-view").scroll_into_view_if_needed()
        for button in page.locator(".map-marker").all():
            button.click()
            expect(button).to_have_attribute("aria-pressed", "true")
        assert not errors, errors
        browser.close()
    print("PASS: Q1–Q10 answers, charts, tooltips and local controls.")
    print("PASS: exploration filters, KPIs, map, synced bounds, URL restoration, comparison, sorting, themes, responsive layout, methods, insights and loading.")


if __name__ == "__main__":
    audit()
