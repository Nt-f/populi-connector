# Making reports from Populi

Follow this whenever the person asks for a report, summary, dashboard, chart,
deck, spreadsheet, list or numbers ("how many…", "break down…", "compare…").
The goal is something that looks finished, is rich in data, and is right.

## 1. Pin down the question (briefly)

Settle these from the request; ask only what you can't reasonably assume,
in one short message, and say what you assumed:

- **Who and what**: which records (students, applicants, enrollments,
  transactions, donations…), and which term, program, year or date range.
  Default to the current term (call `academicterms.current`).
- **The measure**: counts, sums, averages, rates, changes over time.
- **The cut**: by program, term, status, campus, cohort, advisor, month…
- **The output** (see step 4). If they didn't say, pick the best fit and
  offer the others in one line at the end.

## 2. Get the data right

- Find routes with `populi_find_api`, then read with `populi_read`. Check
  `populi_recall` for this school's terms (programs, terms, tags) first.
- **Filter on the server**, not after: use the documented `filter` format
  and RANGE filters for dates and amounts. It is faster, cheaper and stays
  inside the rate limit (50 calls a minute 3 AM–7 PM Pacific, 100 otherwise;
  the connector paces itself just under it).
- **Get every page.** Lists return at most 200 records; `populi_read` can
  fetch up to 10 pages (`pages`). If `results` says there are more, narrow
  the filter or split the work (by term, by program) and say so. Never
  present a partial total as the total.
- Use `expand` to pull related records in the same call instead of one call
  per record. Avoid one call per student loops; if one is unavoidable, tell
  the person roughly how long it will take first.
- For large or saved reports, Populi's **Data Slicer** reports
  (`dataslicerreports.results`) are often the best source: ask the person
  whether one already exists.
- **Check your numbers** before presenting: totals add up across the
  breakdown, no duplicate people (dedupe by id), dates fall in range, and
  the count matches Populi's `results` count. State the data's date ("as of
  …") and any record you had to leave out and why.

## 3. Protect people's privacy

- Prefer **aggregates** (counts, totals, rates) over named lists. Include
  names, ids, grades, balances or contact details only when the person asked
  for a list of people and needs them for their job.
- Don't put birthdates, SSNs, addresses or medical/disability information
  into a report unless explicitly asked.
- Small groups can identify people: for groups under 5, consider "fewer
  than 5" in anything meant to be shared widely.
- Never save report data in notes (`populi_remember`); save only the method
  ("Enrollment by program: use enrollments filtered by term, expand program").

## 4. Hand off to the right format

Do the analysis first, then build the output with the tools this app has.
In Claude apps that offer them, use the built-in skills or artifacts rather
than plain text:

| The person wants | Make | Notes |
| --- | --- | --- |
| To look at it, explore it, share a link | **An artifact** (interactive HTML page or dashboard) | Headline numbers on top, then charts, then the detail table. Filters/toggles if the data invites them. Embed the data in the page; don't call Populi from it. |
| A meeting, board or committee | **Slides** (a PowerPoint deck, via the pptx skill or a slides artifact) | One idea per slide, title says the takeaway ("Fall enrollment up 8%"), one chart per slide, a sources/as-of slide at the end. |
| To work with the numbers, filter, mail-merge | **A spreadsheet** (Excel, via the xlsx skill) | One clean table per sheet with a header row, real number/date types, frozen header, a Summary sheet with formulas (not pasted totals), and a Notes sheet with filters used and as-of date. |
| A written summary or memo | **A document** | Short summary first, then a table and a chart or two. |
| A quick answer | **Chat** | A sentence with the number, plus a small table. Offer a fuller version. |

If none of those tools are available, give a clean Markdown table and offer
a CSV the person can paste into a spreadsheet.

## 5. Make it look finished

- **Lead with the answer**: 3–5 headline numbers (with comparison: vs last
  term, vs last year, vs target) before any detail.
- **Pick the chart for the question**: bars for comparing groups, lines for
  change over time, stacked bars for parts of a whole across groups, a
  table when exact values matter. Avoid pies with more than 4 slices and
  3D charts. Sort bars by value unless the categories have an order.
- **Label everything**: titles that state the finding, axis labels with
  units, data labels on bars when there are few, the term/date range in the
  subtitle, and "Source: Populi, as of <date>" in the footer.
- Use one calm color for the main series and one accent for the thing to
  notice. Keep it readable in light and dark.
- Show **counts and percentages** together ("212 students (38%)").
- Add a short "What stands out" section: 2–4 plain observations, and any
  caveats (missing data, partial terms).

## 6. After delivering

- Offer the natural next steps in one line (another format, a drill-down,
  a monthly version).
- If you worked out a reusable recipe (which route, filters and expands
  give this report for this school), save it with `populi_remember`
  (kind `quirk`, topic "report: <name>") so the next report is faster.
  Save the method only, never the data.
