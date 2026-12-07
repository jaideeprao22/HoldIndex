// Run with:  node test/engine.test.js
const assert = require('assert');
const H = require('../engine.js');
const S = require('../sample.js');

const near = (a, b, tol = 0.01, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} expected ${b}, got ${a}`);
let n = 0; const ok = (name) => console.log(`ok ${++n} - ${name}`);

// ---- 1. Hand arithmetic on one switch -------------------------------------
{
  const navs = { X: [['2020-01-01', 10], ['2021-01-01', 20]], Y: [['2020-01-01', 50], ['2021-01-01', 60]] };
  const r = H.analyse([{ date: '2019-12-01', type: 'BUY', fund: 'X', amount: 1000 }, { date: '2020-01-01', type: 'SWITCH', fund: 'X', amount: 1000, toFund: 'Y' }], navs, '2021-01-01');
  const d = r.decisions.find(x => x.kind === 'switch');
  near(d.leftAlone, 1000 / 10 * 20, 1e-9, 'left alone');   // 2000
  near(d.have, 1000 / 50 * 60, 1e-9, 'have');              // 1200
  near(d.diff, -800, 1e-9, 'difference');
  near(r.bill, -800, 1e-9, 'bill');
  near(r.holdIndex, 60, 1e-9, 'hold index');               // 1200 / 2000
  ok('one switch matches hand arithmetic');
}

// ---- 2. Flat prices: every decision costs exactly nothing ------------------
{
  const flat = {};
  Object.keys(S.navs).forEach(k => { flat[k] = S.navs[k].map(r => [r[0], 100]); });
  const r = H.analyse(S.txns, flat, S.asOf);
  near(r.bill, 0, 1e-6, 'bill');
  near(r.holdIndex, 100, 1e-9, 'hold index');
  assert.ok(r.totals.pricedDecisions >= 3);
  ok('flat prices give a bill of zero and a Hold Index of 100');
}

// ---- 3. Sample history: decisions found as designed ------------------------
const r = H.analyse(S.txns, S.navs, S.asOf);
{
  const kinds = r.decisions.map(d => d.kind + ':' + d.date);
  assert.deepStrictEqual(kinds, ['switch:2020-03-25', 'sip_stop:2020-04-05', 'strong_run:2021-09-15', 'withdrawal:2022-06-20', 'roundtrip:2023-02-10']);
  const by = k => r.decisions.find(d => d.kind === k);
  assert.strictEqual(by('switch').label, 'switch_fall');
  assert.strictEqual(by('sip_stop').label, 'sip_stop_fall');
  assert.strictEqual(by('sip_stop').instalments, 10);
  assert.strictEqual(by('sip_stop').amount, 100000);
  assert.strictEqual(by('roundtrip').backOnDate, '2023-08-10');
  assert.strictEqual(by('withdrawal').priced, false);
  assert.strictEqual(by('strong_run').priced, false);
  near(r.totals.paidIn, 84 * 10000 + 150000, 1e-6, 'paid in');
  near(r.totals.takenOut, 200000, 1e-6, 'taken out');
  ok('sample history: five decisions, right labels, right totals');
}

// ---- 4. Rebuilt portfolio: a second route to the same "left alone" value ---
{
  // the same investor, but the SIP never stops and the switch and round trip never happen
  const A = S.fundA, t = [];
  let y = 2019, m = 2;
  while (y < 2026 || (y === 2026 && m <= 11)) { t.push({ date: `${y}-${String(m).padStart(2, '0')}-05`, type: 'SIP', fund: A, amount: 10000 }); m++; if (m > 12) { m = 1; y++; } }
  t.push({ date: '2021-09-15', type: 'BUY', fund: A, amount: 100000 });
  t.push({ date: '2022-06-20', type: 'SELL', fund: A, amount: 150000 });
  const rebuilt = H.analyse(t, S.navs, S.asOf);
  assert.strictEqual(rebuilt.totals.pricedDecisions, 0);
  near(rebuilt.totals.value, r.totals.holdValue, 0.01, 'rebuilt value vs engine hold value');
  near(r.totals.extraPaidIn, 100000, 1e-6, 'extra paid in');
  ok(`rebuilt portfolio agrees with the engine (Rs ${rebuilt.totals.value.toFixed(2)})`);
}

// ---- 5. Bill, Hold Index and hold value are consistent ---------------------
{
  const priced = r.decisions.filter(d => d.priced);
  near(r.bill, priced.reduce((s, d) => s + d.diff, 0), 1e-6, 'bill');
  near(r.holdIndex, 100 * priced.reduce((s, d) => s + d.have, 0) / priced.reduce((s, d) => s + d.leftAlone, 0), 1e-9, 'hold index');
  assert.ok(r.bill < 0 && r.holdIndex < 100);
  ok('bill and Hold Index add up from the ledger rows');
}

// ---- 6. XIRR on a known case ----------------------------------------------
{
  const x = H.xirr([[Date.UTC(2020, 0, 1), -1000], [Date.UTC(2021, 0, 1), 1100]]);
  near(x, Math.pow(1.1, 365 / 366) - 1, 1e-6, 'xirr'); // 2020 is a leap year: 366 days
  ok('XIRR matches a one-year 10% gain');
}

// ---- 7. A SIP that never restarts is capped at 12 missed instalments -------
{
  const navs = { X: [['2019-01-01', 10], ['2026-01-01', 30]] };
  const t = ['2020-01-05', '2020-02-05', '2020-03-05'].map(date => ({ date, type: 'SIP', fund: 'X', amount: 5000 }));
  const q = H.analyse(t, navs, '2026-01-01');
  const d = q.decisions.find(x => x.kind === 'sip_stop');
  assert.strictEqual(d.instalments, 12);
  assert.strictEqual(d.resumed, false);
  ok('unresumed SIP capped at 12 instalments');
}

// ---- 8. CSV reader ---------------------------------------------------------
{
  const csv = 'date,type,fund,amount,to_fund\n05-02-2019,SIP,120503,"10,000",\n25-Mar-2020,Switch,120503,80000,119551\n';
  const rows = H.parseCSV(csv);
  assert.strictEqual(rows.length, 2);
  assert.strictEqual(rows[0].amount, '10,000');
  assert.strictEqual(rows[1].toFund, '119551');
  assert.strictEqual(H.iso(H.parseDate(rows[0].date)), '2019-02-05');
  assert.strictEqual(H.iso(H.parseDate(rows[1].date)), '2020-03-25');
  assert.throws(() => H.analyse(rows, {}, '2026-01-01'), /NAV history missing/);
  ok('CSV reader and date formats');
}

// ---- 9. Incomplete history is flagged -------------------------------------
{
  const navs = { X: [['2020-01-01', 10], ['2021-01-01', 20]], Y: [['2020-01-01', 50], ['2021-01-01', 60]] };
  const q = H.analyse([{ date: '2020-01-01', type: 'BUY', fund: 'X', amount: 500 }, { date: '2020-06-01', type: 'SWITCH', fund: 'X', amount: 5000, toFund: 'Y' }], navs, '2021-01-01');
  assert.deepStrictEqual(q.warnings, [{ code: 'oversold', fund: 'X' }]);
  assert.deepStrictEqual(r.warnings, []);
  ok('more sold than bought raises an incomplete-history warning');
}

// ---- 10. Value-through-time series ends where the totals end ----------------
{
  const last = r.series[r.series.length - 1];
  near(last.actual, r.totals.value, 0.01, 'series actual end');
  near(last.hold, r.totals.holdValue, 0.01, 'series hold end');
  assert.ok(r.series.length > 90);
  // before the first decision the two lines are the same line
  r.series.filter(p => p.date < '2020-03-25').forEach(p => near(p.hold, p.actual, 1e-6, 'pre-decision ' + p.date));
  ok('value-through-time series matches the totals and starts as one line');
}

// ---- 11. Decision paths: hand check on the one-switch case -----------------
{
  const navs = { X: [['2020-01-01', 10], ['2020-04-01', 8], ['2021-01-01', 20]], Y: [['2020-01-01', 50], ['2020-04-01', 50], ['2021-01-01', 60]] };
  const q = H.analyse([{ date: '2019-12-01', type: 'BUY', fund: 'X', amount: 1000 }, { date: '2020-01-01', type: 'SWITCH', fund: 'X', amount: 1000, toFund: 'Y' }], navs, '2021-01-01');
  const d = q.decisions[0];
  near(d.path.m3, 1000 - 800, 1e-9, '3-month difference');   // ahead by 200 after three months
  near(d.path.y1, 1200 - 2000, 1e-9, '1-year difference');  // behind by 800 after a year
  assert.strictEqual(d.path.y3, null);
  assert.ok(d.path.aheadShare > 0 && d.path.aheadShare < 1);
  near(d.path.points[d.path.points.length - 1][1], d.diff, 1e-9, 'path ends at the ledger difference');
  r.decisions.filter(x => x.priced).forEach(x => near(x.path.points[x.path.points.length - 1][1], x.diff, 1e-6, 'path end'));
  ok('decision paths: ahead at 3 months, behind at 1 year, ends at the ledger figure');
}

// ---- 12. Crash test on a hand-built price history --------------------------
{
  // 100 -> falls to 70 -> recovers to 100 -> ends at 200
  const s = [['2020-01-01', 100], ['2020-02-01', 84], ['2020-03-01', 70], ['2020-08-01', 90], ['2021-02-01', 100], ['2022-02-01', 200]];
  const c = H.crashTest(s, { fallPct: 15, waitMonths: [6, 12], sipMonths: 12, lump: 100000, sip: 10000 });
  assert.strictEqual(c.episodes.length, 1);
  const e = c.episodes[0];
  assert.strictEqual(e.panicDate, '2020-02-01'); assert.strictEqual(e.troughDate, '2020-03-01'); assert.strictEqual(e.recoveryDate, '2021-02-01');
  near(e.depthPct, 30, 1e-9, 'depth');
  near(e.sell[0].left, 100000 / 84 * 200, 1e-6, 'hold value');
  near(e.sell[0].have, 100000 / 90 * 200, 1e-6, 'sold, back after 6 months at 90');
  near(e.sell[1].have, 100000 / 100 * 200, 1e-6, 'sold, back after 12 months at 100');
  assert.ok(e.sell[0].diff < 0 && e.sell[1].diff < 0);
  assert.strictEqual(e.sip.instalments, 12);
  near(e.sip.have, 120000, 1e-9, 'cash kept');
  assert.ok(e.sip.left > 120000);
  near(c.summary.sell[0].index, 100 * 84 / 90, 1e-6, 'summary index');
  assert.strictEqual(H.crashTest([['2020-01-01', 100], ['2021-01-01', 120], ['2022-01-01', 150]]).episodes.length, 0);
  ok('crash test: one fall found and priced by hand arithmetic; steady rise has none');
}

// ---- 13. Rules can be changed ----------------------------------------------
{
  const q = H.analyse(S.txns, S.navs, S.asOf, { buybackDays: 30, fallPct: 60 });
  assert.ok(!q.decisions.some(d => d.kind === 'roundtrip'));
  assert.ok(!q.decisions.some(d => /fall/.test(d.label)));
  ok('changing the rules changes the labels');
}

// ---- 14. Tax and exit load: hand arithmetic --------------------------------
{
  const navs = { X: [['2025-01-01', 10], ['2025-06-01', 15], ['2026-06-01', 15]] };
  const q = H.analyse([{ date: '2025-01-01', type: 'BUY', fund: 'X', amount: 1000 }, { date: '2025-06-01', type: 'SELL', fund: 'X', amount: 1500 }], navs, '2026-06-01');
  near(q.totals.taxPaid, 0.20 * 500, 1e-9, 'short-term tax');      // gain 500 within a year, 20%
  near(q.totals.loadPaid, 0.01 * 1500, 1e-9, 'exit load');         // 1% of 1,500
  near(q.decisions[0].tax, 100, 1e-9, 'tax on the ledger row');
  // long-term: Rs 2,00,000 gain after two years -> Rs 75,000 above the exemption at 12.5%
  const n2 = { Y: [['2023-01-01', 10], ['2025-08-01', 30], ['2026-01-01', 30]] };
  const w = H.analyse([{ date: '2023-01-01', type: 'BUY', fund: 'Y', amount: 100000 }, { date: '2025-08-01', type: 'SELL', fund: 'Y', amount: 300000 }], n2, '2026-01-01');
  near(w.totals.taxPaid, 0.125 * 75000, 1e-6, 'long-term tax');
  near(w.totals.loadPaid, 0, 1e-9, 'no exit load after a year');
  // before 23 July 2024: 15% short-term
  const n3 = { Z: [['2022-01-01', 10], ['2022-06-01', 15], ['2023-01-01', 15]] };
  const z = H.analyse([{ date: '2022-01-01', type: 'BUY', fund: 'Z', amount: 1000 }, { date: '2022-06-01', type: 'SELL', fund: 'Z', amount: 1500 }], n3, '2023-01-01');
  near(z.totals.taxPaid, 0.15 * 500, 1e-9, 'old short-term rate');
  ok('tax and exit load match hand arithmetic, old and new rates');
}

// ---- 15. Holding odds on a steady 10%-a-year price ---------------------------
{
  const s = []; for (let y = 2010; y <= 2026; y++) for (let m = 0; m < 12; m++) s.push([Date.UTC(y, m, 1), 100 * Math.pow(1.1, (y - 2010) + m / 12)]);
  const o = H.holdingOdds(s, [1, 5, 30]);
  near(o[0].median, 0.10, 2e-3, '1-year median'); near(o[1].worst, 0.10, 2e-3, '5-year worst'); near(o[1].best, 0.10, 2e-3, '5-year best');
  assert.strictEqual(o[0].lossShare, 0); assert.strictEqual(o[2].n, 0);
  const f = H.holdingOdds([['2020-01-01', 100], ['2021-01-01', 50], ['2022-01-01', 100]], [1]);
  assert.ok(f[0].lossShare > 0 && f[0].worst < 0);
  ok('holding odds: steady growth never loses; a halving does');
}

// ---- 16. Crash test: switching to another fund -----------------------------
{
  const s = [['2020-01-01', 100], ['2020-02-01', 84], ['2020-03-01', 70], ['2021-02-01', 100], ['2022-02-01', 200]];
  const b = [['2020-01-01', 10], ['2020-02-01', 10], ['2022-02-01', 11]];
  const c = H.crashTest(s, { fallPct: 15, switchSeries: b });
  near(c.episodes[0].switched.have, 100000 / 10 * 11, 1e-6, 'switched value');
  near(c.episodes[0].switched.left, 100000 / 84 * 200, 1e-6, 'hold value');
  assert.strictEqual(c.summary.switched.lost, 1);
  assert.strictEqual(H.crashTest(s, { fallPct: 15 }).episodes[0].switched, null);
  ok('crash test prices a switch to another fund');
}

// ---- 17. Mirror: hand-built record -----------------------------------------
{
  // 100, then 90 (10% down), back to 100, 90 again, 120, and 108 today (10% below the 120 peak)
  const s = [['2020-01-01', 100], ['2020-02-01', 90], ['2020-08-01', 100], ['2021-01-01', 90], ['2021-07-01', 120], ['2022-07-01', 108]];
  const m = H.mirror(s, { bandPts: 1, waits: [6], forward: [1] });
  near(m.drawdownNow, 10, 1e-9, 'drawdown today');
  assert.strictEqual(m.days, 2);                                  // 1 Feb 2020 and 1 Jan 2021
  near(m.sell[0].worst, 100 * 90 / 120, 1e-9, 'sold at 90, back at 120');
  near(m.sell[0].best, 100 * 90 / 100, 1e-9, 'sold at 90, back at 100');
  assert.strictEqual(m.sell[0].aheadShare, 0);
  assert.strictEqual(m.held[0].lossShare, 0);
  ok('mirror finds the past days at today\'s level and prices selling on them');
}

// ---- 18. Tactic lab ----------------------------------------------------------
{
  const flat = []; for (let i = 0; i < 1500; i++) flat.push([Date.UTC(2020, 0, 1) + i * 86400000, 50]);
  const f = H.tactics(flat, { cashRatePct: 0 });
  f.rules.forEach(r => near(r.index, 100, 1e-9, 'flat price ' + r.rule));
  const up = []; for (let i = 0; i < 1500; i++) up.push([Date.UTC(2020, 0, 1) + i * 86400000, 50 * Math.pow(1.0005, i)]);
  const u = H.tactics(up, { cashRatePct: 0 });
  const by = k => u.rules.find(r => r.rule === k);
  near(by('dip').value, u.paidIn, 1e-6, 'waiting for a dip that never comes keeps everything in cash');
  assert.ok(by('dip').index < 100 && by('high').index < 100 && by('profit').index < 100);
  near(by('stop').index, 100, 1e-9, 'a stop-loss never fires in a steady rise');
  ok('tactic lab: flat price is neutral; a steady rise punishes waiting');
}

// ---- 19. Launch ledger -------------------------------------------------------
{
  const f = [['2020-01-01', 10], ['2021-01-01', 12], ['2022-01-01', 18]], r = [['2019-01-01', 80], ['2020-01-01', 100], ['2021-01-01', 110], ['2022-01-01', 150]];
  const l = H.sinceLaunch(f, r, { checkpoints: [1, 5] });
  assert.strictEqual(l.from, '2020-01-01');
  near(l.lump.index, 100 * 1.8 / 1.5, 1e-9, 'lump index');
  near(l.checkpoints[0].index, 100 * 1.2 / 1.1, 1e-9, '1-year index');
  assert.strictEqual(l.checkpoints[1].index, null);
  ok('launch ledger matches hand arithmetic');
}

// ---- 20. Scare ledger --------------------------------------------------------
{
  const s = [['2020-03-20', 100], ['2020-03-23', 87], ['2020-09-23', 130], ['2021-03-23', 160], ['2022-01-01', 174]];
  const c = H.scare(s);
  const e = c.events.find(x => x.date === '2020-03-23');
  near(e.dayMovePct, -13, 1e-9, 'fall on the day'); near(e.held, 100000 / 87 * 174, 1e-6, 'held');
  near(e.sell[0].have, 100000 / 130 * 174, 1e-6, 'back after 6 months'); near(e.sell[1].index, 100 * 87 / 160, 1e-9, 'index after 12 months');
  assert.strictEqual(c.events.find(x => x.date === '2008-01-21').inRecord, false);
  assert.strictEqual(H.SCARE_DAYS.length, 9);
  ok('scare ledger prices selling on a listed day; days before the record are skipped');
}

// ---- 21. Flight simulator scoring -------------------------------------------
{
  const s = [['2020-01-01', 100], ['2020-02-01', 80], ['2020-03-01', 60], ['2020-04-01', 90], ['2020-05-01', 120]];
  const none = H.simScore(s, '2020-01-01', '2020-05-01', [], { lump: 1000, sip: 0 });
  near(none.index, 100, 1e-9, 'no moves'); near(none.you, 1200, 1e-9, 'held value'); near(none.deepestPct, 40, 1e-9, 'deepest');
  const sold = H.simScore(s, '2020-01-01', '2020-05-01', [{ t: '2020-02-01', type: 'sell' }, { t: '2020-04-01', type: 'buy' }], { lump: 1000, sip: 0 });
  near(sold.you, 1000 / 100 * 80 / 90 * 120, 1e-9, 'sold at 80, back at 90');
  near(sold.firstExit.drawdownPct, 20, 1e-9, 'panic threshold');
  const stop = H.simScore(s, '2020-01-01', '2020-05-01', [{ t: '2020-01-15', type: 'stop' }], { lump: 1000, sip: 100 });
  near(stop.you, 1200 + 400, 1e-9, 'four instalments kept as cash');
  near(stop.hold, 1200 + 100 / 80 * 120 + 100 / 60 * 120 + 100 / 90 * 120 + 100, 1e-9, 'held with SIP');
  ok('simulator scoring matches hand arithmetic');
}

// ---- 22. Investor gap -------------------------------------------------------
{
  const n = 40, months = [...Array(n)].map((_, i) => 'm' + i);
  // 1% a month, no flows: investors earn exactly the category's return
  const a = [100], f = [0]; for (let i = 1; i < n; i++) { a.push(a[i - 1] * 1.01); f.push(0); }
  // money arrives just before a fall: 2% a month for 20 months, a big inflow, then -1% a month
  const b = [100], g = [0]; for (let i = 1; i < n; i++) { const r = i <= 20 ? 0.02 : -0.01, fl = i === 20 ? 500 : 0; b.push(b[i - 1] * (1 + r) + fl); g.push(fl); }
  // a misprinted month in the middle splits the series; the longer run is used
  const c = [100], h = [0]; for (let i = 1; i < n; i++) { c.push(c[i - 1] * 1.01); h.push(i === 10 ? 999 : 0); }
  const res = H.investorGap({ months, categories: { Steady: { aum: a, flow: f }, Timed: { aum: b, flow: g }, Glitch: { aum: c, flow: h }, Arbitrage: { aum: a, flow: f } } });
  const by = k => res.find(x => x.category === k);
  near(by('Steady').full.gap, 0, 1e-9, 'no flows, no gap');
  near(by('Steady').full.categoryReturn, Math.pow(1.01, 12) - 1, 1e-9, 'category return');
  assert.ok(by('Timed').full.gap < -0.02, 'buying before a fall shows a negative gap');
  assert.strictEqual(by('Glitch').full.from, 'm10'); assert.deepStrictEqual(by('Glitch').breaks, ['m10']);
  assert.ok(by('Arbitrage').excluded);
  // the identity holds: category return from assets and flows matches a hand calculation
  const two = H.investorGap({ months: [...Array(26)].map((_, i) => 'x' + i), categories: { T: { aum: [100, ...Array(25).fill(0).map((_, i) => 100 * Math.pow(1.02, i + 1) + 10 * (i + 1))], flow: [0, ...Array(25).fill(10)] } } });
  assert.ok(two[0].enough);
  ok('investor gap: zero without flows, negative when money arrives before a fall, misprints split the series');
}

// ---- 23. India's Hold Index: payload and aggregates --------------------------
{
  const p = H.cohortPayload(r);
  assert.strictEqual(H.checkPayload(p), null);
  assert.deepStrictEqual(Object.keys(p).sort(), ['billPct', 'habits', 'holdIndex', 'movesPerYear', 'priced', 'startYear', 'v', 'years']);
  assert.ok(!JSON.stringify(p).includes('Sample'), 'no fund names');
  near(p.billPct, Math.round(1000 * r.bill / r.totals.paidIn) / 10, 1e-9, 'bill as a share of money paid in');
  assert.strictEqual(p.startYear, 2019);
  assert.ok(H.checkPayload({ ...p, holdIndex: 5000 })); assert.ok(H.checkPayload({ ...p, habits: { hack: { n: 1, pct: 1 } } })); assert.ok(H.checkPayload({ ...p, extra: 1, v: 2 }));
  const rows = [40, 60, 75, 85, 95, 100, 100, 120].map((x, i) => ({ holdIndex: x, billPct: x - 100, startYear: i < 6 ? 2020 : 2021, priced: x === 100 ? 0 : 2, habits: x < 100 ? { sip_stop: { n: 1, pct: (x - 100) / 2 } } : {} }));
  const st = H.cohortStats(rows);
  assert.strictEqual(st.n, 8); near(st.medianHoldIndex, 90, 1e-9, 'median'); assert.strictEqual(st.simplyHeld, 2);
  assert.strictEqual(st.bins.reduce((a, b) => a + b.n, 0), 8);
  assert.strictEqual(st.byHabit.find(x => x.label === 'sip_stop').donors, 5);
  assert.ok(st.byHabit.find(x => x.label === 'switch').withheld);
  assert.ok(st.byStartYear.find(x => x.year === 2021).withheld);
  assert.strictEqual(H.cohortStats(rows.slice(0, 3)).medianHoldIndex, null);
  ok('cohort payload carries ratios only; aggregates withhold groups under five donors');
}


// ==== BATCH 2 =================================================================
const daily = (from, to, f) => { const out = []; for (let t = Date.UTC(...from); t <= Date.UTC(...to); t += 86400000) out.push([new Date(t).toISOString().slice(0, 10), f(t)]); return out; };
const Y = 365.25 * 86400000, T0 = Date.UTC(2010, 0, 1);
const grow = (r) => (t) => 100 * Math.pow(1 + r, (t - T0) / Y);

// ---- exitToday: tax, exit load and the switch hurdle ----------------------
{
  const navs = { X: [['2025-06-01', 10], ['2025-12-01', 20]] };
  const r = H.exitToday([{ date: '2025-06-01', type: 'BUY', fund: 'X', amount: 1000 }], navs, '2025-12-01', { growthPct: 10 });
  const f = r.funds[0];
  near(f.value, 2000, 1e-9, 'value'); near(f.stGain, 1000, 1e-9, 'short-term gain');
  near(f.tax, 200, 1e-9, 'tax at 20%'); near(f.load, 20, 1e-9, 'exit load 1% of 2000'); near(f.cost, 220, 1e-9, 'cost');
  const g = H.exitToday([{ date: '2015-01-01', type: 'BUY', fund: 'X', amount: 1000 }], { X: [['2015-01-01', 10], ['2025-12-01', 20]] }, '2025-12-01', { growthPct: 0 }).funds[0];
  near(g.cost, 0, 1e-9, 'long-term gain under the exemption is tax free'); near(g.hurdles[1].extraPct, 0, 1e-6, 'no cost means no hurdle');
  assert.ok(f.hurdles.every(h => h.extraPct > 0), 'a real cost needs a positive hurdle');
  ok('cost of acting today: short-term tax, exit load and hurdle match hand arithmetic');
}

// ---- twinReplay: the same rupees in a twin plan ----------------------------
{
  const navs = { X: [['2020-01-01', 10], ['2021-01-01', 10], ['2022-01-01', 10]] }, twin = { X: [['2020-01-01', 10], ['2021-01-01', 10.5], ['2022-01-01', 11]] };
  const tx = [{ date: '2020-01-01', type: 'BUY', fund: 'X', amount: 1000 }, { date: '2021-01-01', type: 'SELL', fund: 'X', amount: 500 }];
  const r = H.twinReplay(tx, navs, twin, '2022-01-01');
  near(r.actual, 500, 1e-9, 'actual'); near(r.twin, (100 - 500 / 10.5) * 11, 1e-9, 'twin'); assert.ok(r.yearlyGap > 0);
  near(H.twinReplay(tx, navs, {}, '2022-01-01').diff, 0, 1e-9, 'no twin, no gap');
  ok('commission ledger replays the same rupees in the twin plan');
}

// ---- stpLab, sipDates, fdLine on prices with known shapes ------------------
{
  const flat = daily([2010, 0, 1], [2016, 0, 1], () => 100);
  const a = H.stpLab(flat, { liquidPct: 0 });
  a.results.forEach(x => { near(x.all.median, 0, 1e-9, 'flat prices, no interest: lump equals STP'); assert.strictEqual(x.all.lumpAheadShare, 0); });
  H.stpLab(flat, { liquidPct: 6.5 }).results.forEach(x => assert.ok(x.all.median < 0, 'interest on the parked money puts STP ahead on flat prices'));
  const sd = H.sipDates(flat);
  near(sd.fullSpreadPct, 0, 1e-9, 'flat prices: every SIP day ends equal'); near(sd.medianSpreadPct, 0, 1e-9);
  const ten = daily([2010, 0, 1], [2022, 0, 1], grow(0.10));
  const fd7 = H.fdLine(ten, { fdPct: 7 }), fd12 = H.fdLine(ten, { fdPct: 12 });
  fd7.rows.filter(x => x.n).forEach(x => { assert.strictEqual(x.beatShare, 1); near(x.medianExcess, 0.03, 0.002); });
  fd12.rows.filter(x => x.n).forEach(x => assert.strictEqual(x.beatShare, 0));
  assert.strictEqual(fd7.yearsToTarget, 1); assert.strictEqual(fd12.yearsToTarget, null);
  ok('STP lab, SIP date lab and FD line behave exactly on flat and steady prices');
}

// ---- rebalanceLab and chaseLab ---------------------------------------------
{
  const s = daily([2010, 0, 1], [2016, 0, 1], grow(0.08));
  const r = H.rebalanceLab(s, s, { equityPct: 60 });
  near(r.yearly.index, 100, 1e-9, 'identical funds: rebalancing changes nothing'); assert.strictEqual(r.band.rebalances, 0);
  near(r.held.cagr, 0.08, 0.001, 'yearly return');
  const fast = daily([2010, 0, 1], [2018, 0, 1], grow(0.20)), slow = daily([2010, 0, 1], [2018, 0, 1], grow(0.05));
  const c = H.chaseLab([{ name: 'Fast', series: fast }, { name: 'Slow', series: slow }]);
  near(c.chaseWinner.value, c.held[0].value, 1e-6, 'chasing the winner = holding the steady winner'); assert.strictEqual(c.chaseWinner.switches, 0);
  near(c.chaseLoser.value, c.held[1].value, 1e-6, 'chasing the loser = holding the steady loser');
  ok('rebalance lab and winner-chase lab match the closed-form cases');
}

// ---- gapTimeline and lockInStudy ------------------------------------------
{
  const months = [], aum = [], flow = [];
  for (let i = 0; i < 40; i++) { months.push(`20${20 + Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`); aum.push(100 * Math.pow(1.01, i)); flow.push(i ? 0 : null); }
  const ds = { months, categories: { 'ELSS (Tax Saver)': { aum, flow }, 'Large Cap': { aum, flow } } };
  const g = H.gapTimeline(ds, 'Large Cap');
  assert.strictEqual(g.points.length, 40 - 1 - 12 + 1 - 1 + 1);
  g.points.forEach(p => { near(p.gap, 0, 1e-9, 'no flows: investors earn what the category earns'); near(p.categoryReturn, Math.pow(1.01, 12) - 1, 1e-9); });
  const L = H.lockInStudy(ds, { peers: ['Large Cap'] });
  near(L.lockInAdvantage, 0, 1e-9); assert.strictEqual(L.peersTotal, 1);
  const real = H.lockInStudy(require('../data/categories.json'));
  assert.ok(real.peersTotal >= 5 && real.lockInAdvantage != null);
  ok('investor gap through time and the lock-in study agree with a no-flow category');
}

console.log(`\nAll ${n} checks passed.`);
console.log(JSON.stringify({ holdIndex: +r.holdIndex.toFixed(1), bill: Math.round(r.bill), value: Math.round(r.totals.value), holdValue: Math.round(r.totals.holdValue), xirrPct: +(r.totals.xirr * 100).toFixed(2), rows: r.decisions.map(d => [d.date, d.label, Math.round(d.amount), d.leftAlone && Math.round(d.leftAlone), d.have && Math.round(d.have), d.diff && Math.round(d.diff)]) }, null, 1));
