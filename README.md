# India Electoral Intelligence

**Live site:** https://muse.ai/s/india-electoral-intelligence-xsp6xwwxrljxhvi/CxJlwnvZCohV4pjrVnNio3ZXVF3C8lrLHH_yFarUOjA

An all-India electoral data dashboard built entirely from official Election Commission of India (ECI) and Chief Electoral Officer publications — every figure labelled by state, dataset and election year, never mixed.

## What it covers
- All 31 states/UTs with legislative assemblies: 4,122 assembly constituencies
- 95.99 crore electors and 10,98,864 polling stations (sum of each state's latest assembly election, 2022–2026, ECI statistical reports)
- Per constituency: electors by gender, turnout, NOTA, polling stations, winner, runner-up and margin
- Filter by state, then district, then constituency
- Telangana in full depth: 119 constituencies, the complete 36,353-booth SIR 2026 list, the "What changed in SIR" panel (roll down 20.08%) and the Greater Hyderabad breakdown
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
| `index.html` | Page structure: header totals, state selector, constituency table, Telangana SIR 2026 panels, sources |
| `styles.css` | All styling (plain CSS, responsive, no frameworks or CDN links — works fully offline) |
| `app.js` | Client-side logic: renders the totals, state summaries, searchable constituency table and SIR panels from `data.js` |
| `data.js` | The dataset (`ELECTION_DATA`): all-India index for 31 states/UTs, constituency detail, and the Telangana SIR 2026 panel data |

### Run it
- Easiest: open `index.html` in any browser, or
- Serve the folder: `python3 -m http.server` in this directory, then open http://localhost:8000

### What's in the data — and what isn't
- **All-India index (all 31 states/UTs):** each state's latest assembly election (2022–2026) — constituencies, districts, electors, votes polled, poll %, NOTA and polling stations, from that election's official ECI statistical report. Totals: 4,122 constituencies · 95,98,99,704 electors · 69,99,24,753 votes polled · 10,98,864 polling stations.
- **Constituency-level detail** is bundled for **Telangana (119, 2023 election)**, **Maharashtra (288, 2024)** and **Bihar (243, 2025)** — name, district, category, electors, votes polled, poll %, NOTA, polling stations and winning party where the report provides it. For the other 28 states, the page shows the verified state-level totals and links to the official ECI statistical report for that state. (Telangana constituency polling-station counts come from the CEO Telangana SSR-2025 final roll, 6 Jan 2025 — a separate dataset, labelled as such in the app; winning party is not shown for Telangana in this edition.)
- **Telangana panels:** SSR-2025 final roll (3,35,27,925 electors, CEO Telangana, 6 Jan 2025) and the SIR 2026 final roll (22 Dec 2026): pre-SIR 3,38,26,448 → final 2,70,35,152 (−67,91,296, −20.08%), the ASDD breakdown (shifted 45,18,963 · absent 11,25,546 · dead 9,22,229 · duplicate 6,70,203 · others 1,02,294) and the Greater Hyderabad breakdown (three districts = −39,37,096, 57.83% of the statewide fall).
- **Aggregate data only** — no individual voter records (names, EPIC numbers, addresses) are included or searchable, by design.
- Snapshot retrieved 26 December 2026. The live Muse version (link above) is checked daily against new ECI publications and carries full constituency depth for every state.
