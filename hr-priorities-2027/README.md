# What’s missing from HR’s 2027 agenda?

[Open the interactive analysis](https://lstehlik2809.github.io/david-green-hr-people-network/hr-priorities-2027/) · [Read David Green’s question](https://www.linkedin.com/posts/davidrgreen_the-future-is-unwritten-joe-strummer-activity-7536782692114296832-V0Hb)

David Green asked readers to add two opportunities to a list of ten. Which ideas came up most often, and how much does the answer depend on which responses we include? Select a topic to read examples and compare all three views. Use **Copy link** to share a particular example.

## Reading the figures

The 31 December 2026 snapshot contains 313 messages. Of these, 137 came from the author, 35 contained no substantive proposal and one was a duplicate. Qualitative coding of the remaining 140 messages produced 43 topics in six groups. See **Method** on the site for the coding process and limitations.

| View | People counted | Eligible messages |
| --- | ---: | ---: |
| Full discussion | 126 | 140 |
| Explicit #11 or #12 | 58 | 59 |
| Top-level only | 106 | 106 |

Each bar shows the number of distinct contributors who raised the topic divided by the people in that view. Each person counts once per topic. Topics and views overlap. Search and group filters narrow the displayed rows while keeping that denominator fixed. The CSV includes all matching topics, including those beyond the first ten rows.

The figures describe a self-selected discussion. Small differences in counts offer little evidence that one priority matters more to the wider HR community.

## Data and design

- `topics.js` stores a stable topic ID, label, group, definition, three counts in the order above and paraphrased examples. Each example contains text and two flags identifying explicitly numbered proposals and replies, respectively. A contributor can supply several examples. The 293 message–topic pairs can include the same idea under more than one topic.
- The public files omit participant names, account identifiers, verbatim comments and individual comment links. Contributor counts are computed before publication. Counting rows of examples would overcount some people.
- Horizontal bars use a common zero to 20% scale across views so that a change in sample size does not change the visual scale. Adjacent counts and percentages make ties visible. Petrol marks the current view and slate marks comparisons, following the [People Analytics blog chart palette](https://github.com/lstehlik2809/People_Analytics_Blog/tree/master/scripts/charts).
- The first visit uses the light theme. The theme button saves a manual choice in local storage when available. The dark theme uses lighter versions of the same colours. Source Sans 3 and Source Serif 4 are served locally with their SIL Open Font Licenses in `fonts/`.

## Running locally

Run `python3 -m http.server 8000` from this directory and visit [localhost](http://localhost:8000/). The site uses static HTML, CSS and JavaScript. GitHub Pages serves this subdirectory from the `main` branch.

Keep the order of examples stable for existing shared URLs. If the dataset changes, check the denominators, the 20% scale, the editorial notes and the social preview before publishing.
