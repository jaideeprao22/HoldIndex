# HoldIndex

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24946244.svg)](https://doi.org/10.5281/zenodo.24946244)

**HoldIndex: India's first open-source index that prices every mutual fund investor decision against simply holding. MIT License.**

Most portfolio tools tell an investor what their funds returned. HoldIndex answers a different question: *what did my own decisions cost or earn me, compared with leaving the money alone?* It reads a transaction history, prices every sale, switch and stopped SIP against simply holding, and reports the result as a decision-by-decision ledger, a rupee "behaviour bill" and one number out of 100, the **Hold Index**.

- First released: **6 December 2026**
- Author: **Dr. Jaideep Rao M.**
- Licence: **MIT License**
- Live site: **https://holdindex.jaideeprao.com**
- DOI (all versions): **[10.5281/zenodo.24946244](https://doi.org/10.5281/zenodo.24946244)** · v0.6.0: [10.5281/zenodo.24946245](https://doi.org/10.5281/zenodo.24946245)

## Two tools in one

1. **My decisions.** Enter a transaction history (row by row, as a monthly SIP run, or by CSV) and get every decision priced.
2. **Crash-test a fund.** Pick any fund in India. HoldIndex finds every fall in its real price record and prices two reactions against simply holding: selling on the day the fall crossed the line and coming back 6 or 12 months later, stopping a monthly SIP for 12 months, and switching to another fund of your choice. It also shows how every past holding period of 1, 3, 5, 7 and 10 years ended, and compares up to four funds side by side. It needs no statement and no login.

3. **More fund tests.** Four further tests on any fund's real record:
   - **Before-You-Act Mirror:** every past day the fund stood as far below its high as it does today, and how selling or holding ended from those days.
   - **The Scare Ledger:** what selling on nine of India's most frightening market days (2008 to 2024) cost by today.
   - **Tactic Lab:** four popular rules (book profit at +20%, stop-loss at 10%, wait for a dip, pause at highs) against a plain SIP that is simply held.
   - **Launch Ledger:** the fund against simply holding a reference index fund from its first day.
4. **Crash Flight Simulator.** A real fall from a real fund, replayed with the name and dates hidden. You choose to hold, sell or stop the SIP; the reveal shows the cost and your panic threshold.

5. **India's investors.**
   - **Every category's investor gap:** for each kind of fund, the funds' own yearly return against the yearly return of the money investors actually put in and took out, from SEBI's monthly figures on assets and net inflows since April 2020. A GitHub workflow re-reads SEBI's pages on the 14th of every month and updates `data/categories.json`.
   - **India's Hold Index:** investors can add their own anonymised result (ratios and counts only: no name, contact, rupee amount, fund name or date finer than a year). The tab shows the national median and spread, and withholds any group under five people. Each donor gets a removal code.

6. **Decision labs** (new in 0.6.0). Each lab replays one common decision on every past start date in a fund's real record:
   - **Lump sum or STP:** a lump sum put in at once against the same money moved across from a liquid fund over 3, 6 or 12 months, with the subset of starts made after a 10% fall.
   - **SIP date lab:** the same SIP on each day of the month from 1 to 28, over the whole record and every five-year window.
   - **The FD line:** for each holding period, how often the fund beat a fixed deposit, and the shortest period after which at least 95% of start dates did.
   - **Regular plan against its Direct twin:** the twin is found automatically from the scheme name.
   - **Rebalance lab:** an equity-debt mix simply held against yearly and band rebalancing.
   - **Winner-chase lab:** moving every year into last year's best fund (or worst) against simply holding each.
7. **Links and embeds.** Every fund test has a shareable link that reruns it, and the crash test can be embedded on any web page through `embed.html?fund=CODE&fall=15`.

India's investors also shows **the lock-in experiment** (ELSS money, locked for three years, against eight open equity categories, from SEBI's figures) and **every category's investor gap through time** over trailing 12-month windows.

The report on your own history also carries **the cost of acting today** (tax and exit load if each holding were sold now, and the extra yearly return a new fund would need for a switch to end level with holding after 1, 3 and 5 years), **the commission ledger** (the same rupees on the same dates in each fund's Direct plan), a **reason diary** (the bill split by the reason you gave for each decision), **the bill in time** (months of SIP, and extra time needed to catch up) and a **calm twin log** kept on the device.

## What it produces

| Output | What it is |
|---|---|
| **Hold Index** | 100 × (what the investor has from the priced decisions) ÷ (what leaving them alone would have given). 100 means the same as simply holding. |
| **Behaviour bill** | The same gap in rupees, summed over every priced decision. |
| **The ledger** | One row per decision: date, amount, label, value if left alone, value the investor has, difference. |
| **Habit summary** | The differences added up by habit, largest cost first. |
| **Money through time** | A chart of what actually happened against what leaving every priced decision alone would hold, month by month. |
| **The path of each decision** | Its difference after 3 months, 1 year and 3 years, the months it was ahead, and its lowest and highest points. |
| **Where the bill came from** | The bill split by habit, by fund and by year. |
| **Tax and exit load** | An estimate of the tax and exit load paid on each sale and switch (equity-fund rates, first-in first-out), shown beside the bill. |
| **Result card** | A square image of the result to save or share. |
| **Totals** | Money paid in, money taken out, fund value today, the investor's own yearly return (XIRR), and the value had every priced decision been left alone. |

## How each decision is priced

| Decision | Compared with leaving it alone | Label |
|---|---|---|
| Switch to another fund | Units sold, valued today in the old fund, against the units bought, valued today in the new fund | Switched funds; or Sold after a fall |
| Sale, then a lump-sum purchase within 365 days | Units sold, valued today, against the units bought back, valued today | Sold and came back; or Sold after a fall |
| Sale with no purchase after it | Shown for information only | Money taken out (left out of the bill) |
| SIP stopped (gap over 75 days) | Missed instalments, bought on their due dates and valued today, against the cash kept | Stopped SIP; or Stopped SIP after a fall |
| Lump sum after the fund rose 25% or more in a year | No price is put on it | Bought after a strong run (flag only) |

"After a fall" means the fund's NAV on the decision date was at least 10% below its one-year high. A SIP that never restarted is priced for its first 12 missed instalments. Every threshold is a named setting in `engine.js` (`DEFAULTS`) and can be changed.

## Use it

Open `index.html` (or the hosted site, https://holdindex.jaideeprao.com) and press **See the sample report**. The sample uses invented prices and an invented investor.

For a real history, add rows in the page (a search box finds each fund's scheme code), or import a CSV with one row per transaction. The `fund` column takes the AMFI scheme code:

```
date,type,fund,amount,to_fund
05-02-2019,SIP,120503,10000,
25-03-2020,SWITCH,120503,80000,122639
20-06-2022,SELL,120503,150000,
10-08-2023,BUY,120503,50000,
```

The file is read inside the browser and stays on the device. Only the scheme codes are sent out, to fetch each fund's daily NAV history from the free [mfapi.in](https://www.mfapi.in) service. The site has a search box to find a fund's scheme code by name.

## Use the engine in your own code

`engine.js` has no dependencies and runs in a browser or in Node.

```js
const HoldIndex = require('./engine.js');
const result = HoldIndex.analyse(transactions, navs, '2026-11-30');
// transactions: [{ date, type, fund, amount, toFund }]
// navs: { fund: [[date, nav], ...] }
console.log(result.holdIndex, result.bill, result.decisions, result.series);

const crash = HoldIndex.crashTest(navSeries, { fallPct: 15 });
console.log(crash.summary, crash.episodes);

// batch 2
HoldIndex.exitToday(transactions, navs, '2026-11-30');      // tax, exit load and switch hurdle per holding
HoldIndex.twinReplay(transactions, navs, directNavs, '2026-11-30'); // same rupees in the Direct plans
HoldIndex.stpLab(navSeries); HoldIndex.sipDates(navSeries); HoldIndex.fdLine(navSeries, { fdPct: 7 });
HoldIndex.rebalanceLab(equitySeries, debtSeries, { equityPct: 60 });
HoldIndex.chaseLab([{ name, series }, ...]);
HoldIndex.lockInStudy(categoriesJson); HoldIndex.gapTimeline(categoriesJson, 'Mid Cap');
```

## Checks

```
node test/engine.test.js
```

Twenty-eight checks, including: one switch against hand arithmetic; flat prices giving a bill of exactly zero; a rebuilt portfolio (the same investor with the switch, the round trip and the SIP stop removed) arriving at the engine's "left alone" value by a separate route; decision paths and the crash test against hand arithmetic; short-term tax, exit load and the switch hurdle; the Direct-plan replay; and the labs on flat and steady prices, where the answer is known in advance.

## Limits

- It describes the past only. It gives no recommendation to buy, sell, switch or hold, and it is not investment advice.
- A decision that cost money in hindsight may still have been right for the investor's needs at the time. Money taken out is left out of the bill for that reason.
- Each decision is priced as if its result was then held to the valuation date.
- Stamp duty is left out. Tax and exit load are estimates at equity-fund rates and are shown beside the bill, not inside it.
- Growth plans are priced correctly. Payout (IDCW / dividend) plans are under-valued, because their NAV drops at each payout; the site shows a warning for them.
- If the file shows more units sold than bought, the history is incomplete and the site says so.
- Reading the CAMS / KFintech account statement directly is the next step.

## Running India's Hold Index

The donations are stored through a small server function (`api/cohort.js`) in a Postbase project. Set one environment variable in Vercel: `POSTBASE_SERVICE_KEY` (and `POSTBASE_URL` if the database is not at https://db.clinoble.com). The table is created on first use. Until the key is set, the site says the cohort is being set up.

## Command line and AI agents

`cli-anything-holdindex` runs the same engine from a terminal or an AI agent (Claude Code, Cursor, Codex), with `--json` output on every command. Needs Python 3.10+ and Node.js 18+.

```
pip install "git+https://github.com/jaideeprao22/HoldIndex.git#subdirectory=cli"
cli-anything-holdindex sample
cli-anything-holdindex crash-test 122639
cli-anything-holdindex --json analyse my-history.csv
```

Commands, CSV format and the agent skill file: [cli/cli_anything/holdindex/README.md](cli/cli_anything/holdindex/README.md) and [SKILL.md](cli/skills/cli-anything-holdindex/SKILL.md). Built to the [CLI-Anything](https://github.com/HKUDS/CLI-Anything) harness layout.

## How to cite

Jaideep Rao M. HoldIndex: India's first open-source index that prices every mutual fund investor decision against simply holding. Zenodo; 2026. doi:10.5281/zenodo.24946244

## Licence

MIT License. Copyright (c) 2026 Dr. Jaideep Rao M.
