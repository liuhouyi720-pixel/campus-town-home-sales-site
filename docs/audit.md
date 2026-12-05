# College-town home sales audit

The independent calculation reads the source CSV and compares each result to the corresponding application module. Browser checks load the report under the GitHub Pages project path. Statuses in the final column reflect the checks after the fixes.

## Part 1. Global data rules

| # | Rule | Before | After | Verified evidence |
|---|---|---|---|---|
| 1 | Listing ID and repeated addresses | PASS | PASS | 35,442 unique listing IDs. All ten sales at 456 E Beaver Ave remain. |
| 2 | Inclusive valid-price scope and exceptions | PASS | PASS | 35,371 eligible rows. Q2, Q3's unfiltered ranking, and Q9 use their exception scopes. |
| 3 | Geography | PASS | PASS | 11 exact university values and 18 city-state pairs. |
| 4 | Days on market and missing dates | PASS | PASS | UTC dates, 28,042 valid date pairs, zero negative source intervals. Same-day contracts count as zero. |
| 5 | Sale year and month | PASS | PASS | Extracted from the closing date. 35,436 rows have a valid closing date. |
| 6 | Median and mean | PASS | PASS | Even-sample medians average the middle two. Mean appears where explicitly requested. |
| 7 | Calculation precision and display rounding | FAIL | PASS | Full calculation precision. Whole-dollar prices and one decimal for percentages, days, and miles. |
| 8 | Ties | PASS | PASS | Exact ranking groups, all tied extremes, and all positive tied monthly peaks. |
| 9 | Static and interactive isolation | FAIL | PASS | Exploration and local controls leave Q1–Q6's written answers and charts unchanged. |

## Part 2. Question requirements

| Question | Before | After | Verified evidence |
|---|---|---|---|
| Q1 | PASS | PASS | Highest valid-price median and all 18 city medians. |
| Q2 | FAIL | PASS | All 18 means and medians, exact percentage gap, and a two-sentence outlier explanation even when leaders tie. |
| Q3 | PASS | PASS | Both mean-price rankings, all rank changes, and exact tied ranks. |
| Q4 | PASS | PASS | Both annual medians and percentage changes for all 11 campuses. The answer lists the largest increase and every decrease. |
| Q5 | PASS | PASS | All 11 campus medians and every observed fastest and slowest campus. |
| Q6 | PASS | PASS | Strict tax cutoffs and the ratio of matching sums for all 11 campuses. |
| Q7 | PASS | PASS | Exact bedrooms, live answer and chart, and all 18 medians and sale counts. |
| Q8 | FAIL | PASS | Inclusive bounds and valid DOM. When any sales match, the chart retains all 18 cities with zero counts for unmatched cities. |
| Q9 | PASS | PASS | All dated sales and all 12 months per city-year, including zeros and tied peaks. |
| Q10 | PASS | PASS | Inclusive budget and minimum bedrooms, live median and matching count, and exact histogram bins and marker position. |

## Part 3. Site features

| # | Feature | Before | After | Verified evidence |
|---|---|---|---|---|
| 1 | Place, year, bedrooms, and price filters with live KPIs | FAIL | PASS | Combined exploration filters update matching sales and all three medians. |
| 2 | Clickable campus-area map | FAIL | PASS | All 11 markers filter exploration. The active marker and dropdown stay synchronized. |
| 3 | Synced range slider and numeric bounds | FAIL | PASS | Typed bounds and slider controls share one active range. Invalid drafts preserve the last valid range. |
| 4 | Garage, basement, and fireplace | FAIL | PASS | Each offers Any, Yes, No, and Unknown. The CSV's blank and null values count only as Unknown. |
| 5 | Shareable URLs | FAIL | PASS | A fresh browser tab and reload restore the exact filters from the query string. |
| 6 | Side-by-side comparison | FAIL | PASS | Each side can select any of the 11 campus areas or 18 cities. The other exploration filters apply to both sides. |
| 7 | Sortable table | FAIL | PASS | All five headings sort both ways, show a direction icon, and expose the active sort to assistive technology. |
| 8 | Responsive layout | PASS | PASS | No horizontal page overflow at 320, 375, 720, 768, 1200, or 1440 pixels. |
| 9 | Light and dark mode | FAIL | PASS | Both themes cover the report, inputs, charts, tooltips, and the exploration map. |
| 10 | Data & Methods and citation | FAIL | PASS | Covers price scope and overrides, eligibility and formulas, display rules, and dataset attribution. |
| 11 | Two written insights | FAIL | PASS | Separate Data quality and Working with a coding agent headings. |
| 12 | UI polish | PASS | PASS | Page title, observable loading state, chart titles, subtitles and axes, formatted numbers, and chart tooltips. |

## Verified answers

Fractions below are exact calculation values. The report rounds for display only.

| Question | Answer |
|---|---|
| Q1 | Davis, CA has the highest median at **$889,000**, from 941 eligible sales. |
| Q2 | Athens, GA has the widest gap. Its mean is **$1,382,734,585 ÷ 2,814**, its median is **$370,000**, and its relative gap is **1,846,241 ÷ 5,628,000** (32.8% displayed). Removing the $81,510,000 sale gives a mean of $1,301,224,585 ÷ 2,813 and leaves the median at $370,000. |
| Q3 | **Athens, GA** moved down 2 from 9 to 11. **Madison, WI** moved up 1 from 10 to 9. **State College, PA** moved up 1 from 11 to 10. |
| Q4 | The **University of Illinois Urbana-Champaign** led, from $245,000 to $263,500, a change of **37 ÷ 490** (+7.6% displayed). **University of California, Davis** declined from $900,000 to $885,000, a change of **−1 ÷ 60** (−1.7%). **The University of North Carolina at Chapel Hill** declined from $745,000 to $710,500, a change of **−69 ÷ 1,490** (−4.6%). |
| Q5 | The **University of Georgia** was slowest at **27.0 days**. **University of Illinois Urbana-Champaign, University of Michigan, University of Virginia, and University of Wisconsin-Madison** tied for fastest at **7.0 days**. |
| Q6 | The **University of Illinois Urbana-Champaign** was highest at **$19,456,633 ÷ $1,008,225,786** (1.9% displayed). **Purdue University** was lowest at **$8,969,536 ÷ $1,423,523,850** (0.6%). |
| Q7 | **3 bedrooms**. Champaign, IL had the lowest median at **$215,000**, from **1,106 sales**. |
| Q8 | **$200,000–$500,000**. Champaign, IL and Madison, WI tied for shortest at **6.0 days**, from **1,051** and **2,863 sales**, respectively. |
| Q9 | **Gainesville, FL, 2025**. **June** led with **223** out of **1,918** sales. From January to December the counts were **121, 114, 148, 200, 211, 223, 169, 145, 158, 146, 115, 168**. |
| Q10 | **Purdue University, up to $400,000, 3+ bedrooms**. The median was **3.8 miles** from **3,169 matching sales**. |

## Recheck

- [Independent CSV calculations](../scripts/audit-calculations.py) check all city and campus results, each bedroom count, five Q8 ranges, all 72 city-years, and 55 Q10 filter combinations.
- [Shared rule tests](../scripts/verify-data-rules.mjs) cover date parsing, boundary values, exact ties, missing observations, and the standard scopes.
- [Browser checks](../scripts/audit-interface.py) cover each question card and the required site features using Chromium.
