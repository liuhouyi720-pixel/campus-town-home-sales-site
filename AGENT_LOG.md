# Agent log

Add a dated entry each time you work with your AI coding agent, with the newest entry at the bottom. Each entry records what you asked the agent, what it produced, and what you checked or changed. Paste your key prompts in exactly as you typed them. Include at least one time the agent got something wrong, and how you caught it.

Copy this outline for each entry:

```markdown
## YYYY-MM-DD: What you worked on

- **Asked:** "Paste your prompt here."
- **Agent produced:** What it made or changed.
- **Checked or changed:** How you checked it, and what you fixed.
```

## 2026-11-17: Show all city median sale prices

- **Asked:** " read `AGENTS.md` and `docs/data_description_sheet.md` first.  Then show every median sales price on index.html, rounded to whole dollar, in both chart and table"
- **Agent produced:** Replaced the placeholder with a responsive bar chart and table for all 18 cities. Every median displays as whole US dollars with comma separators. Added eligible sale counts, the $1,000 minimum rule, rounding notes, and a reproducible Python script in `scripts/`.
- **Checked or changed:** Every chart price, table price, and count matched an independent query of the read-only SQLite dataset. Confirmed 35,438 eligible sales and 4 exclusions, including Pittsboro's $876,985.50 median rounding up to $876,986. Checked Chromium layouts at 320, 375, 768, 1100, and 1440 pixels, relative links, browser errors, and repeatable generation. The first browser check incorrectly assumed file URLs were allowed; Chromium blocked them, so the check was corrected to use a temporary local HTTP server. Dataset files and the publishing workflow were unchanged.

## 2026-11-17: Publish the chart update

- **Asked:** "push the chart update to `main`  "
- **Agent produced:** Pulled remote `main`, confirmed it still contained the initial placeholder, and restored the saved chart-and-table update for publication. Placed the chart above the table on all screen sizes. Both views show whole-dollar median prices.
- **Checked or changed:** Rechecked all 18 medians and eligible counts against the read-only SQLite dataset, confirmed chart/table order and whole-dollar formatting in Chromium, and checked that only the site, its generation script, and documentation changed. The earlier assumption that remote `main` already contained another chart was disproved by pulling and inspecting its initial commit. The original dataset files and publishing workflow were preserved.

## 2026-12-04: Report valid-price medians and unfiltered mean–median gaps

- **Asked:** “Turn index.html into a report page for the college-town home sales data. For now, answer only these two questions, each in its own section with a written answer and a chart:”

  > Q1. Which city has the highest median sale price? Show the median sale price of every city.
  >
  > Q2. Using all rows (no price rule), which city's mean sale price is furthest above its median, as a percent of the median? Show the mean and median of every city, and explain in one or two sentences what causes the largest gap.
  >
  > Rules: a valid price is a sale_price from $10,000 to $5,000,000, inclusive, and Q1 uses valid prices only. City means city and state together, for example "Champaign, IL". Compute every number from data/college_town_home_sales.csv in the page.

- **Agent produced:** A two-question report that calculates both answers and charts in the browser from the original CSV. The report finds Davis, CA has the highest valid-price median and Athens, GA has the largest unfiltered percentage gap.
- **Checked or changed:** An independent Python calculation matched every displayed city statistic. Chromium checks covered narrow and wide layouts, quoted CSV fields, inclusive endpoints, city/state grouping, and a failed CSV request.

## 2026-12-04: Add a light and dark mode toggle

- **Asked:** “I merged that pull request. Next, add a light and dark mode toggle at the top of the page. Make sure the charts stay readable in both modes. When you are done, commit the changes and open a pull request into main.”
- **Agent produced:** A header toggle that follows the device preference until the reader chooses a mode and remembers that choice on reload. Both charts use theme-specific colors, and the second chart's legend identifies each bar by position.
- **Checked or changed:** Verified keyboard activation, saved preferences, device preference changes, and operation with browser storage blocked. In both themes, tested layout widths from 320 to 1440 pixels, measured chart label and bar contrast, and checked that both charts still show all 18 cities.

## 2026-12-04: Centralize the data rules and add Q3

- **Asked:** “Before building the 10 analytical question modules for the College-Town Home Sales web app, implement and verify all shared data rules in a centralized `metrics` / `dataRules` utility module. Every graded question must import from this module so calculations are exact and auditable.”
- **Asked:** “Q3. Rank the cities by mean sale price twice: once using all rows, and once using only sales with a sale_price from $10,000 to $5,000,000, inclusive. Which cities change rank, and by how many positions? Rank 1 is the highest mean.”
- **Agent produced:** A shared data rules module used by Q1, Q2, and Q3. Q3 reports rank movements in writing and in a two-column slope chart with interactive city details.
- **Checked or changed:** Verified the schema, source counts, duplicate addresses, date parsing, scope boundaries, precision, and exact ties. Checked both rank lists against an independent calculation for all 18 cities and verified the chart by mouse, keyboard, and touch in both themes.

## 2026-12-04: Compare campus median prices across closing years

- **Asked:** “Q4. For each campus area, what was the percent change in median sale price from 2024 to 2025? Which campus area had the largest increase, and which campus areas had a decrease?”
- **Agent produced:** A static card using the shared price scope, closing year, and median rules. The written answer names the largest increase and every decrease. The diverging chart shows all campus areas with a common zero baseline and tooltips for both medians, the dollar difference, and the percent change.
- **Checked or changed:** Compared all 11 campus areas against an independent calculation from the CSV and checked the chart in both themes with mouse, keyboard, and touch.

## 2026-12-04: Compare median days on market by campus area

- **Asked:** “Q5. For each campus area, what is the median days on market? Which campus area is the slowest (highest median), and which is the fastest (lowest median)?”
- **Agent produced:** A static card with the slowest campus and all four campuses tied for fastest. The chart shows each campus median and the number of eligible sales.
- **Checked or changed:** An independent calculation matched the campus medians and sample sizes and confirmed that the source contains no negative intervals. Verification also covered same-day contracts, missing or invalid dates, and the exclusion of a contract date that predates listing.

## 2026-12-04: Compare property tax burden by campus area

- **Asked:** “Q6. For each campus area, what is the total annual property tax as a percent of the total sale price?”
- **Agent produced:** A static card ranking campus areas by the ratio of eligible tax and price totals. The chart highlights both extremes and shows the percentage, both totals, and the qualifying row count in each tooltip.
- **Checked or changed:** Verified all campus totals and percentages with an independent calculation. Tested strict tax boundaries, price boundaries, excluded rows, mathematical ties, and the chart in both themes.

## 2026-12-05: Compare city prices by bedroom count

- **Asked:** “Q7. For a selected number of bedrooms (exactly that number), which city has the lowest median sale price? Show every city's median sale price and number of sales for that bedroom count.”
- **Agent produced:** A bedroom selector that updates the written answer and chart together. The chart shows the median and qualifying sale count for every city, including cities with zero sales.
- **Checked or changed:** Compared every bedroom option with an independent calculation and tested exact ties, zero-sale selections, and the layout at mobile and desktop widths in both themes.

## 2026-12-05: Fix Q7 after publishing to GitHub Pages

- **Asked:** “This section for Q7 have some display and interacting problem. It doesn't work normally on my computer after I deploy it through github. Fix it.”
- **Agent produced:** Fresh URLs for the updated JavaScript, a bedroom selector that stays disabled until it has options, and a loading error message when the report module cannot start.
- **Checked or changed:** Reproduced the blank card with current HTML and the previous release's JavaScript. Verified that a browser with those older files cached can load and use Q7 after the fix.

## 2026-12-05: Compare days on market within a selected price range

- **Asked:** “Q8. For a selected price range, which city has the shortest median days on market? Show every city's median days on market and the number of sales used.”
- **Agent produced:** Two exact price inputs and a two-thumb slider with a shared range. Q8 updates the written answer and ranked chart as the range changes.
- **Checked or changed:** Verified the city medians and sale counts against the CSV, including tied shortest medians, inclusive endpoints, and a range with no eligible sales. Tested typing, keyboard controls, and dragging the slider in the browser.

## 2026-12-05: Count recorded sales by city, year, and month

- **Asked:** “Q9. For a selected city and year, how many sales were recorded in each month, January to December? Use all rows with a sale date. Identify the month with the most sales.”
- **Agent produced:** City and year selectors, a written answer with all peak months and the annual total, and a vertical chart that always shows all twelve months.
- **Checked or changed:** Compared the chart counts and totals with an independent CSV calculation. Verified inclusion of all prices, valid closing dates, tied peaks, empty months, and the layout and tooltips in both themes.

## 2026-12-05: Compare distances to campus by budget and bedrooms

- **Asked:** “Q10. For a selected campus area, maximum budget, and minimum number of bedrooms, what is the median distance to campus (miles_to_campus), and how many sales meet the conditions?”
- **Agent produced:** Campus and bedroom selectors, a synced budget slider and numeric field, and a histogram with an exact median reference line.
- **Checked or changed:** Compared filtered counts, medians, and histogram bins with an independent calculation. Tested both budget controls, tooltip interaction, no-match results, and desktop and mobile layouts in both themes.

## 2026-12-05: Audit the complete report and exploration features

- **Asked:** “Perform a comprehensive, strict rule-check audit of the entire College-Town Home Sales web application against every grading rule, analytical question requirement, and required site feature below.”
- **Agent produced:** An exploration panel with a campus-area map, shareable filters, comparison, and sorting. The audit also aligned display precision, completed the methods and insights, and retained zero-sale cities in Q8.
- **Checked or changed:** Recalculated all ten answers from the raw CSV and verified the interface in Chromium across mobile and desktop widths. The [audit checklist](docs/audit.md) records the findings, fixes, and exact answers.
