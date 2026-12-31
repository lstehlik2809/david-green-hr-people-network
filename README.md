# People Analytics network

The [map](https://lstehlik2809.github.io/david-green-hr-people-network/) counts appearances in David Green’s monthly reading lists. Two names share an edge if they appear in the same issue, even under different articles.

## How to update the network

The baseline in `data.js` covers April 2021 through March 2026. It contains aggregate counts for 2,571 names and 237,356 unordered pairs. Keep it unchanged. Individual issues cannot be recovered from those totals.

For later months, [issues.csv](tools/issues.csv) identifies the monthly editions and [credits.csv](tools/credits.csv) records the positive editorial decisions. Each row points to a zero-based content block in one issue. The same person can have several credits. The build counts a name once per issue and the app adds one to every unordered pair in that issue.

### 1. Find the monthly edition

Open [Data Driven HR Monthly](https://www.linkedin.com/newsletters/data-driven-hr-monthly-6793421002836590592/). Use the month in the title, even when published the following month. Skip annual collections, special editions and promotional posts. Append the next month and its full LinkedIn Pulse URL to `tools/issues.csv`.

Use Python 3, Beautiful Soup 4, curl and Node.js. The inspection command downloads a missing file into a local archive outside the repo. You can also save the complete public article there as `YYYY-MM.html`. Keep the full articles and all unreviewed mentions out of the public app.

```sh
python -m pip install beautifulsoup4
python tools/editions.py --archive ../issues --inspect 2026-12
```

### 2. Check the credit in context

Read the numbered paragraphs alongside the original. The inspector stops at closing headings and lists tagged profiles for review. Check bylines and plain text too. A profile link alone is insufficient evidence.

* Include named authors, coauthors, research contributors, editors, hosts, interviewees, podcast guests and creators of featured tools. Include a contributor in a sponsored section only if Green describes a specific published contribution.
* Exclude reactions, referrals, sponsor contacts, conference attendance, case subjects, incidental quotes, award lists and acknowledgements. Exclude Green as the curator. Look for an independent contribution elsewhere before discarding a name.
* In April 2026, Richard Rosenow is thanked for pointing to Kyle Davidson’s work. Only Davidson qualifies there. In July, the census entry credits six people, including Rosenow. The subsequent list of influencers grants no additional credits. In November, Ravin Jesuthasan qualifies for a featured video even though he is also thanked for a referral.
* Add a row to `tools/credits.csv` with the month, block number, exact source spelling, display name and kind of resource. Use `roundup` for mixed lists. Keep accents, remove degrees and emoji, and reuse existing names when supported. A full byline can resolve a shortened profile label. Avoid guessing from initials or merging similar surnames. Uncertain identities can remain separate.

### 3. Rebuild and verify

```sh
python tools/editions.py --archive ../issues
python tools/editions.py --check
node tools/check.cjs
```

The archive check verifies issue order, headings, and the wording and location of each credited name. It cannot determine the person's role. Resolve any changed block numbers against the article before rebuilding. The offline check compares the generated file with the ledger. The Node test independently checks every name and pair, including reversed edges and repeat credits.

Commit both CSVs and the generated `editions.js`. Open the app and check search, source links, filters, Reset and Pairs on mobile and desktop. Refresh the [blog post](https://blog-about-people-analytics.netlify.app/posts/2026-03-29-david-green-hr-people-sna-network/) and screenshot after the counts change.
