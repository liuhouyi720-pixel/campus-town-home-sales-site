# College-town home sales report

## Start here (delete this section before you submit)

This repository is your starting point for the Home Sales case. It already holds the dataset, its description sheet, project instructions for your AI coding agent, and outlines of the README and agent log that the case asks for.

1. **Turn on GitHub Pages.** In this repository, open **Settings**, then **Pages**. Under "Build and deployment," set **Source** to **GitHub Actions**. GitHub may suggest workflows to add. Skip them: this repository already has one, `.github/workflows/pages.yml`.
2. **Publish for the first time.** Open the **Actions** tab, choose **Publish site to GitHub Pages** in the sidebar, click **Run workflow**, then click **Run workflow** again to confirm. If the tab already shows a failed run from when you created the repository, that's expected: Pages wasn't turned on yet. When the new run shows a green check, your site is at `https://your-username.github.io/your-repo-name/`. It shows a placeholder page until you replace `index.html`.

    From then on, every push to the main branch publishes the site within a few minutes. If the live site doesn't show a change, open the **Actions** tab. A red X means the publish failed, and the run's log says why.
3. **Open the repository in your AI coding agent.** Its project instructions are in `AGENTS.md`. If your agent reads its instructions from a file with a different name, check its documentation and copy `AGENTS.md` to that name. Add to the instructions as you learn what your agent needs.
4. **Read `docs/data_description_sheet.md`** before you ask the agent for any analysis.
5. **Build in small steps,** as the setup guide describes. Add an entry to `AGENT_LOG.md` each time you work with the agent.
6. **Fill in every section below** before you submit.

| Path | What it is |
|---|---|
| `index.html` | The home sales price report. |
| `src/dataRules.js` | Shared CSV schema, data rules, metrics, ranking, and display formats. |
| `data/college_town_home_sales.csv` | The dataset, version 1.0: 35,442 rows. Your site reads this file. |
| `data/college_town_home_sales.xlsx`, `.sqlite`, `.duckdb`, `.parquet` | The same data in Excel, SQLite, DuckDB and Parquet formats, with identical values |
| `docs/data_description_sheet.md` | What every column means, and five problems in the data |
| `AGENTS.md` | Project instructions for your AI coding agent |
| `AGENT_LOG.md` | Your agent log |
| `scripts/` | Scripts that make smaller data files for the site |
| `.github/workflows/pages.yml` | Publishes the site to GitHub Pages each time you push to main. It publishes your files as they are. If you switch to a framework that needs a build step, have your agent update it. |

Don't edit any of the five dataset files. Your site needs only the CSV file. The other formats make it easier to check numbers a second way, for example with a pivot table in Excel or a SQL query on the SQLite file. In SQLite and DuckDB, the table is named `home_sales`.

## What this site is for

The report compares valid-price medians across all cities, ranks cities by
how far their unfiltered mean sale price exceeds their median in percentage terms,
shows how city mean-price rankings move when the valid-price scope is applied,
compares 2024 and 2025 median prices by campus area, and ranks campus areas by
median days on market and property tax burden. Q7 compares city medians and sale
counts for a selected number of bedrooms. Q8 compares city medians for days on
market over an interactive sale price range. Q9 shows recorded sales by month
for a selected city and year. Q10 shows the distance-to-campus distribution for
sales that match a campus area, maximum budget, and minimum bedroom count.
Each question has a calculated answer and an interactive chart. The exploration panel provides its own filters, campus map, comparisons, and sortable city table.

## Live site

https://your-username.github.io/your-repo-name/

## Data notes

The default price scope is $10,000 to $5,000,000, inclusive. It excludes obvious
errors such as reported zero-dollar sales and a small number of extreme prices
that may include genuine luxury sales. Q2 and Q3's unfiltered ranking explicitly
use all reported numeric prices. The questions group by city and state and retain
separate listing IDs at repeated addresses. For even-sized groups, the median is
the average of the middle two values. Exact ties share a rank, and rank changes
equal the all-sales rank minus the valid-price rank.

Q5 uses valid-price sales with a valid listing date and contract date. It
counts same-day contracts as zero days and excludes intervals where the contract
predates listing. The source CSV contains no negative intervals.

Q6 adds up annual property tax and sale price on the same qualifying sales in
each campus area, then divides the tax total by the price total. It applies the
valid-price scope and includes annual tax amounts strictly greater than zero and
strictly below 10% of the sale price.

Q7 uses the exact recorded bedroom count and the valid-price scope. The selector
lists every integer bedroom count in the CSV and starts at the most common one.
Cities with no matching sales remain visible with a count of zero.

Q8 starts at $200,000 to $500,000 and allows any inclusive whole-dollar bounds
within the valid-price scope. Both price fields and the slider control the same
range. Sales also need a valid nonnegative listing-to-contract interval.

Q9 uses every row with a valid closing date, regardless of sale price. The
default selection uses the latest year with sales in all twelve months and the
city with the most recorded sales in that year. Every month remains visible,
including months with zero recorded sales.

Q10 uses valid-price sales with a numeric nonnegative distance and the recorded
nearest campus. By default it uses sales of homes with three or more bedrooms at or
below $400,000 for the campus with the most matching sales. The histogram uses
two-mile bins, with each upper edge excluded except the last. The dashed line
marks the median of the matching sales.

## How the report loads

Open the published GitHub Pages site in a browser with JavaScript enabled.
`index.html` fetches the original CSV and calculates the answers and charts in
the browser each time it loads. GitHub Pages serves the committed files directly.
When an update changes a JavaScript module, give it a fresh `?v=` URL in its
imports and update the importing modules' URLs back to `index.html`. This
keeps browsers from mixing cached modules with newer report markup.
The browser console logs and verifies the schema and row, valid-price, campus,
city, and days-on-market counts when the CSV loads. Maintainers can run
`node scripts/verify-data-rules.mjs` with Node.js 22.7 or later to verify the shared rules and current answers.

Static question modules use the full dataset through `rowsForQuestion` in
`src/dataRules.js` and explicitly opt into all prices where their question asks
for them. The exploration filters belong outside the static cards. Each interactive
card should pass its own control values to its calculation and refresh its written
answer and chart together.

## Audit

The [audit checklist and verified answers](docs/audit.md) record the grading checks.
Maintainers can run `python3 scripts/audit-calculations.py` for the independent
CSV cross-check and `python3 scripts/audit-interface.py` for the Chromium checks
with Playwright installed. Exploration URLs restore the place, closing year,
exact bedroom count, price bounds, and selected home features.

## Tools we used

Codex, plain HTML, CSS, and JavaScript. Verification used Python's CSV and
statistics modules and Chromium through Playwright.

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.

## Who did what

_For teams: replace this line with each member's name and what they did. If you worked alone, delete this section._
