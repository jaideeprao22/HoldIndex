---
name: cli-anything-holdindex
description: Price Indian mutual fund investor decisions against simply holding with HoldIndex (MIT License) — Hold Index and rupee bill for a transaction history, crash tests, holding odds, lump sum vs STP, SIP date, FD line, rebalancing, winner-chasing, and SEBI category investor gaps. Use when a user asks what selling, switching, stopping a SIP or timing the market cost them, or how an Indian fund behaved after falls.
---

# HoldIndex CLI

Command: `cli-anything-holdindex`. Always add `--json` when you need to read the result. Requires Node.js 18+.

## Find a fund
`cli-anything-holdindex --json search "parag parikh flexi"` → list of `{schemeCode, schemeName}`. Prefer Direct/Regular Growth plans as the user means.

## A user's own history
1. Write a CSV with header `date,type,fund,amount,to_fund` (type SIP/BUY/SELL/SWITCH; fund = scheme code; to_fund only for SWITCH; dates YYYY-MM-DD).
2. `cli-anything-holdindex --json analyse history.csv` → `holdIndex` (100 = same as simply holding; below 100 means the moves cost money), `bill` (rupees; negative = cost), `totals`, `decisions` (each with `label`, `diff`).
3. `cli-anything-holdindex --json exit-today history.csv` → tax and exit load if sold now, and `hurdles` (extra yearly return a new fund needs to break even after 1/3/5 years).

## One fund
- `crash-test CODE --fall 15` — selling at each fall / stopping the SIP, as Hold Index.
- `odds CODE` — share of past start dates that lost money over 1–10 years.
- `mirror CODE`, `tactics CODE`, `scare CODE`, `since-launch CODE REF`.
- `lump-vs-stp CODE --liquid 6.5 --horizon 3`, `sip-dates CODE`, `fd-line CODE --fd 7`.

## Several funds
- `rebalance EQUITY_CODE DEBT_CODE --equity-pct 60 --band 5`
- `chase CODE CODE [CODE ...]` (2–6 funds)

## India-wide (SEBI data)
- `gap`, `gap --category "Mid Cap"`, `gap-timeline "Mid Cap"`, `lock-in`.

## Reporting rules
- Say these are past prices only and not investment advice.
- Tax figures are estimates at current Indian equity rates (20% short-term, 12.5% long-term above Rs 1.25 lakh), before cess.
- Credit: HoldIndex by Dr. Jaideep Rao M., MIT License, https://holdindex.jaideeprao.com
