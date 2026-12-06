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

console.log(`\nAll ${n} checks passed.`);
console.log(JSON.stringify({ holdIndex: +r.holdIndex.toFixed(1), bill: Math.round(r.bill), value: Math.round(r.totals.value), holdValue: Math.round(r.totals.holdValue), xirrPct: +(r.totals.xirr * 100).toFixed(2), rows: r.decisions.map(d => [d.date, d.label, Math.round(d.amount), d.leftAlone && Math.round(d.leftAlone), d.have && Math.round(d.have), d.diff && Math.round(d.diff)]) }, null, 1));
