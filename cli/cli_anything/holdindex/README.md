# cli-anything-holdindex

**HoldIndex** — India's first open-source index that prices every mutual fund investor decision against simply holding. MIT License.

Command-line and AI-agent access to the HoldIndex engine (the same `engine.js` that runs https://holdindex.jaideeprao.com). Every command takes `--json` for machine-readable output.

## Install

Needs Python 3.10+ and Node.js 18+ (the engine is JavaScript).

```
pip install "git+https://github.com/jaideeprao22/HoldIndex.git#subdirectory=cli"
```

## Commands

| Command | What it does |
|---|---|
| `search QUERY` | Find a fund's scheme code |
| `analyse FILE.csv` | Price every sale, switch and stopped SIP; Hold Index and rupee bill |
| `exit-today FILE.csv` | Tax and exit load if sold today, and the switch hurdle |
| `sample` | Full report on the built-in sample investor (invented prices) |
| `crash-test CODE [--fall 15] [--switch-to CODE]` | What reacting to every past fall cost |
| `odds CODE` | How often holding 1–10 years lost money |
| `mirror CODE` | Past days like today, and what selling then did |
| `tactics CODE` | Profit-booking, stop-loss, buy-the-dip against a plain SIP |
| `scare CODE` | Selling on India's scariest market days |
| `since-launch CODE REF` | A fund against a reference fund (Regular vs Direct, NFO vs index) |
| `lump-vs-stp CODE` | Lump sum or STP from every past start date |
| `sip-dates CODE` | Does the SIP day of the month matter? |
| `fd-line CODE [--fd 7]` | How long holding took to beat a fixed deposit |
| `rebalance EQUITY DEBT` | Held mix against yearly and band rebalancing |
| `chase CODE CODE ...` | Moving every year into last year's best fund |
| `gap [--category NAME]` | Investor gap for every SEBI category |
| `gap-timeline CATEGORY` | One category's gap over trailing 12 months |
| `lock-in` | ELSS lock-in against open equity categories |
| `info` | Versions, sources, licence, DOI |

CSV columns for `analyse`: `date, type, fund, amount, to_fund` — type is SIP, BUY, SELL or SWITCH; fund is the AMFI scheme code.

## Data

NAVs from mfapi.in (AMFI). Category figures from SEBI's monthly statistics, as published with HoldIndex. Nothing about you is sent anywhere except the scheme codes needed to fetch prices.

Past prices only. This describes what happened and is not investment advice.

Cite: Jaideep Rao M. HoldIndex. Zenodo; 2026. doi:10.5281/zenodo.24946244 · MIT License · Copyright (c) 2026 Dr. Jaideep Rao M.
