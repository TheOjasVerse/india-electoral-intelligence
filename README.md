# India Electoral Intelligence

**Live site:** https://theojasverse.github.io/india-electoral-intelligence/

## About the developer

**India Electoral Intelligence is designed, built and maintained by Sai Rakesh** — an independent developer with a deep interest in Indian public data, electoral transparency and data-driven civic tools.

Frustrated by how hard it is to find clean, comparable election numbers — scattered across hundreds of ECI and CEO PDFs, one state and one election at a time — Sai Rakesh built this dashboard to bring India's official electoral record together in one place: every state, every constituency, every polling booth, with each figure traced back to its official publication and labelled by dataset and year, never mixed.

The project is a labour of accuracy over noise: official sources only, totals reconciled constituency-by-constituency, gaps stated plainly instead of filled in, and the data re-checked daily so the dashboard moves when the Election Commission publishes — not when rumours do.

## About the project

An all-India electoral data dashboard built entirely from official Election Commission of India (ECI) and Chief Electoral Officer publications — every figure labelled by state, dataset and election year, never mixed.

## What it covers
- All 31 states/UTs with legislative assemblies: 4,122 assembly constituencies
- 95.99 crore electors and 10,98,864 polling stations (sum of each state's latest assembly election, 2022–2026, ECI statistical reports)
- Per constituency — for all 4,122 constituencies in all 31 states/UTs: district, category, electors, turnout, NOTA, polling stations and winning party
- Filter by state, then district, then constituency; the constituency table is paginated (10 constituencies per page, with Previous / Next controls) and the search box filters the full list before pagination. Click a constituency for its detail panel, including a "Polling booths & votes polled by booth" section with its polling-station count, its total votes polled, and the official ECI roll selector link for booth-level rolls
- Telangana in full depth: 119 constituencies, the complete named polling-booth (part) list for every constituency (36,353 booths, SIR 2026 final roll) in a dedicated Polling booths section, the "What changed in SIR" panel and the Greater Hyderabad breakdown
- A state-aware "What changed in SIR 2026" panel: select any state/UT and the panel shows that state's own SIR 2025–26 figures (pre-SIR, draft and final rolls with dates, gender split and polling stations where published), its status — final roll published, draft-stage only, Special Revision (Assam), or not yet published — and a statewide falls ranking comparing all published final rolls, with the selected state highlighted
- The 5 UTs without legislative assemblies, with official ECI roll links

## Data principles
- Official sources only (ECI statistical reports, CEO electors summaries)
- Datasets labelled separately and never combined into a single figure
- Aggregate statistics only — no searchable individual voter records, ever
- Checked daily against new ECI publications; the site updates when ECI publishes

## Companion project
Telangana Public Spending Intelligence — from who votes to where the money goes.

---

## This repository — static code edition

This repo holds a standalone, dependency-free static version of the dashboard (plain HTML/CSS/JavaScript, no build step, no backend), so anyone can read the code and run it locally.

### Files
| File | What it is |
|---|---|
| `docs/index.html` | Page structure: header totals, state selector, constituency table, Polling booths section, state-aware SIR 2026 panel with falls ranking, Telangana SIR detail, sources |
| `docs/styles.css` | All styling (plain CSS, responsive, no frameworks or CDN links — works fully offline) |
| `docs/app.js` | Client-side logic: renders the totals, state summaries, the searchable constituency table (paginated, 10 per page), the constituency detail panel, the Polling booths section (Telangana booth table paginated 10 per page, with search and part-number sort) and the state-aware SIR panel from `data.js` and `booths.js` |
| `docs/data.js` | The dataset (`ELECTION_DATA`): all-India index for 31 states/UTs, constituency detail for all 4,122 constituencies, per-state SIR 2025–26 records for all 36 states/UTs with the falls ranking, and the Telangana SIR 2026 detail data |
| `docs/booths.js` | The Telangana booth dataset (`BOOTH_DATA`): named polling-booth (part) lists for all 119 Telangana constituencies — 36,353 booths from the SIR 2026 final roll (22 Dec 2026), part number = array index + 1 per constituency |
| `docs/manifest.webmanifest`, `docs/sw.js`, `docs/pwa.js` and `docs/icon-*.png` | Progressive Web App support: install metadata, app icons, offline caching and automatic update checks |
| `docs/analytics.js` | Google Analytics 4 usage measurement: anonymous activity events only (states/constituencies viewed, searches, SIR views, PWA installs) — no individual voter information |

### Install it as an app (PWA)
- **Android (Chrome):** open the live site, then use the **Install app** button or Chrome's “Install app / Add to Home screen” option.
- **iPhone (Safari):** open the live site, tap **Share**, then **Add to Home Screen**.
- The installed app opens full-screen and keeps the last successfully loaded data available offline.
- **Refresh:** the app checks for a new service-worker version when it opens, when it returns to the foreground and every hour while open. Its page and data requests are network-first, so after a new dataset is deployed to GitHub Pages, the next online launch fetches the fresh copy; the cached copy is only the offline fallback. No app-store update is needed.

### Usage analytics
The live site uses Google Analytics 4 (property “India Electoral Intelligence”) to count anonymous usage: visits, states and constituencies viewed, constituency and booth searches, SIR state views, and PWA installs. A Looker Studio dashboard presents these as user and activity charts. No individual voter information is collected or sent.

### Run it
- The website lives in the `docs/` folder (GitHub Pages serves it from there).
- Easiest: open `docs/index.html` in any browser, or
- Serve it: `python3 -m http.server` inside the `docs/` directory, then open http://localhost:8000

### What's in the data — and what isn't
- **All-India index (all 31 states/UTs):** each state's latest assembly election (2022–2026) — constituencies, districts, electors, votes polled, poll %, NOTA and polling stations, from that election's official ECI statistical report. Totals: 4,122 constituencies · 95,98,99,704 electors · 69,99,24,753 votes polled · 10,98,864 polling stations.
- **Constituency-level detail is bundled for all 31 states/UTs — all 4,122 constituencies** — name, district, category, electors, votes polled, poll %, NOTA, polling stations and winning party, each from that state's latest assembly election ECI statistical report (2022–2026). Clicking a constituency opens its detail panel with the same figures, plus the **winner and runner-up** for that seat — candidate names, parties, votes and victory margin, from the Detailed Results of the same ECI statistical report (11 seats were won unopposed and show the winner only) — plus a polling-booth block: the constituency's polling-station count and the official ECI roll selector link for that state. (Telangana constituency polling-station counts in the constituency table come from the CEO Telangana SSR-2025 final roll, 6 Jan 2025 — a separate dataset, labelled as such in the app; winning party is not shown for Telangana in this edition. The full Telangana booth/part list — 36,353 booths from the SIR 2026 final roll — IS included in this edition, in `docs/booths.js`, and is shown in the Polling booths section for the selected Telangana constituency, paginated 10 per page with search and part-number sort.)
- **Booth-wise data:** named booth (part) lists are included for Telangana only (36,353 booths, SIR 2026 final roll, in `docs/booths.js`); for other states, named booth lists are published only through the official ECI roll selector, so the Polling booths section shows the constituency's polling-station count, its votes-polled total and that selector link instead — no booth names are invented. ECI does not publish booth-wise elector counts or booth voter lists as open aggregate data — they exist only inside the official electoral roll PDF for each booth (part) on the captcha-gated ECI Voters' Service Portal. Likewise, votes polled by individual booth are recorded in the Form 20 polling-station-level result sheets, which CEO/ECI offices publish only as per-constituency PDF documents, not as bulk open data — so in the booth table the "Electors in Booth" and "Votes Polled in Booth" columns read "Not published per booth", and this edition includes no individual voter information and no invented booth-level figures.
- **Telangana panels:** SSR-2025 final roll (3,35,27,925 electors, CEO Telangana, 6 Jan 2025) and the SIR 2026 final roll (22 Dec 2026): pre-SIR 3,38,26,448 → final 2,70,35,152 (−67,91,296, −20.08%), the ASDD breakdown (shifted 45,18,963 · absent 11,25,546 · dead 9,22,229 · duplicate 6,70,203 · others 1,02,294) and the Greater Hyderabad breakdown (three districts = −39,37,096, 57.83% of the statewide fall).
- **SIR 2025–26, all states/UTs (retrieved 28 December 2026):** a per-state record for all 36 states/UTs — 28 with a final roll published, 3 at draft stage only (Jharkhand, Maharashtra, NCT of Delhi), Assam under a separate Special Revision, and 4 with no SIR roll published yet (Himachal Pradesh, Jammu & Kashmir, Tripura, Ladakh). Each record carries its own sources. Caveats carried from the source data: 7 states/UTs rest on rounded compiled totals and are marked ≈; West Bengal's final total includes 60,06,675 electors marked 'under adjudication' (excluding them: 6,44,52,609, a fall of 15.9%); Dadra & Nagar Haveli and Daman & Diu carries the dataset's lowest-confidence flag, so its −29.6% is indicative only. The falls ranking covers published final rolls only — highest percentage fall Dadra & Nagar Haveli and Daman & Diu (−29.6%, ≈), largest absolute fall Uttar Pradesh (−2,04,45,300, −13.24%).
- **Aggregate data only** — no individual voter records (names, EPIC numbers, addresses) are included or searchable, by design.
- Snapshot retrieved 26 December 2026 (SIR records: 28 December 2026).

---

© 2026 Sai Rakesh. All rights reserved. This repository is public for viewing and evaluation; please contact the author before reusing, redistributing or building on the code or the compiled dataset. Electoral figures remain the property of their official sources (ECI / CEO publications), cited in the app.
