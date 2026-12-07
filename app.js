/*! HoldIndex site logic. Copyright (c) 2026 Dr. Jaideep Rao M. — MIT License */
(function () {
'use strict';
var $ = function (id) { return document.getElementById(id); };
var T = {
 en: { labels: { switch: 'Switched funds', switch_fall: 'Sold after a fall', roundtrip: 'Sold and came back', roundtrip_fall: 'Sold after a fall', withdrawal: 'Money taken out', sip_stop: 'Stopped SIP', sip_stop_fall: 'Stopped SIP after a fall', strong_run: 'Bought after a strong run' },
  types: { sip: 'SIP', buy: 'Purchase', sell: 'Sale', switch: 'Switch' },
  sw: 'Switch to', back: 'Bought back on', daysOut: 'days out of the market', inst: 'instalments missed', notResumed: 'SIP did not restart; first 12 months priced', outBill: 'left out of the bill', flagOnly: 'flag only: fund was up', overYear: 'over the year before',
  kBill: 'Behaviour bill', kValue: 'Fund value today', kHold: 'Value had every priced decision been left alone', kPaid: 'Money paid in', kOut: 'Money taken out', kX: 'Your own yearly return', kHX: 'Yearly return had you simply held', kExtra: 'more would have gone in through the SIP', kN: 'Priced decisions',
  capGood: 'Your decisions matched or beat holding.', capMid: 'Your decisions cost part of what holding would have given.', capBad: 'Your decisions kept under half of what holding would have given.', capNone: 'No priced decisions found. You simply held.',
  freq: 'Frequent switching: {n} switches and round trips a year.', sampleTitle: 'Sample report (invented prices and investor), valued on ', yourTitle: 'Your report, valued on ',
  wOver: 'More units were sold than this history shows bought in: {f}. The history looks incomplete, so add the earlier purchases for a true result.', wIdcw: 'Payout (IDCW / dividend) plan: {f}. Its NAV drops at each payout, so holding is under-valued for it. Growth plans are priced correctly.',
  qNone: 'No fund found.', qErr: 'Search could not be reached. Check your internet connection.', noNav: 'Price history could not be loaded for scheme code ', netErr: '. Check the code and your internet connection.', none: 'No decisions to list.',
  noRows: 'Add at least one transaction first.', badRow: 'Row {n} is incomplete: it needs a date, a fund and an amount.', pickFund: 'Enter a fund scheme code first, or use the search.',
  showPath: 'Show its path', hidePath: 'Hide path', p3: 'After 3 months', p1: 'After 1 year', p3y: 'After 3 years', pNow: 'Today', pAhead: 'Months it was ahead', pWorst: 'Lowest point', pBest: 'Highest point', tooSoon: 'too soon',
  actual: 'Actual', hold: 'Left alone', gap: 'Gap',
  cTitle: 'Crash test: ', cSample: 'Sample Equity Fund (invented prices)', cFrom: 'Price record from {a} to {b}', cFalls: 'Falls of {p}% or more', cSell: 'Sold and came back after {m} months: Hold Index', cLost: 'cost money in {a} of {b} falls', cSip: 'SIP stopped for 12 months: Hold Index', cNone: 'This fund has had no fall of {p}% or more in its record. Try a smaller percentage.', notYet: 'still below its old peak', days: 'days', deeper: 'fell a further {p}% after that day', ahead: 'came out ahead', idx: 'index', kFr: 'Tax and exit load paid on your moves (estimate)', fr: 'tax and exit load paid that day (estimate)', frSplit: 'tax {a} · exit load {b}', cSw: 'Switched and stayed: Hold Index', yrs: '{n} years', yr: '1 year', noRec: 'record too short', cardSub: 'of what simply holding would have given', cardBill: 'Behaviour bill', cardCrash: 'Reacting to {n} falls of {p}% or more', cardSell: 'Sold, back in {m} months', cardSip: 'SIP stopped 12 months', cardTag: "India's first open-source index that prices every mutual fund decision against simply holding", tooMany: 'Compare at most 3 other funds.',
  reasons: ['', 'The market looked risky', 'The fund was doing badly', 'I needed the money', 'Someone advised it', 'News or social media', 'A planned rebalance', 'To save tax', 'Another reason'], reasonPick: 'Why? (pick a reason)', noReason: 'No reason given yet',
  tSip: 'Months of your SIP the bill equals', tSipSub: 'at {a} a month', tYears: 'Extra time your money needs to catch up', tYearsSub: 'growing at the simply-held yearly return of {a}', yM: '{y} years {m} months', mOnly: '{m} months',
  mirAt: 'Today this fund is {a}% below its highest price. In its record it stood within {b} points of that on {c} days, spread over {d} months.', mirPeak: 'Today this fund is at or near its highest price ({a}% below it). In its record it stood within {b} points of that on {c} days, spread over {d} months.', mo: '{n} months',
  notIn: 'before this fund\'s record', rules4: { profit: 'Book profit at +20%, return after 6 months', stop: 'Sell at 10% below the high, return after 6 months', dip: 'Keep the SIP in cash until a 10% dip', high: 'Pause the SIP near all-time highs' },
  tacLead: 'A {a} monthly SIP from {b} to {c}: {d} paid in, worth {e} today if simply held.', launchLead: '{a} against {b}, from {c} to {d}.', lRet: 'Yearly return: fund / reference', lLump: 'Lump sum: index', lSip: 'Monthly SIP: index', refStart: 'The reference fund\'s record starts later than this fund\'s, so the comparison starts on the reference fund\'s first day.',
  week: 'Week {n} of about {m}', sVal: 'Your value', sPaid: 'Paid in so far', sCash: 'Held as cash', sDown: 'Fund below its high so far', sellAll: 'Sell everything', buyBack: 'Buy back with all cash', stopSip: 'Stop the SIP', startSip: 'Restart the SIP', hidden: 'Hidden fund', wk: 'Week',
  revTitle: 'It was {a}, from {b} to {c}', sHeld: 'Held throughout, you matched simply holding.', sLost: 'Your moves cost {a} against simply holding.', sWon: 'Your moves gained {a} against simply holding.', rYou: 'You ended with', rHold: 'Simply holding ended with', rDeep: 'Deepest fall in this stretch', rPanic: 'Your panic threshold', rPanicNone: 'You never sold or stopped', rPanicAt: 'first move at {a}% below the high', mv: { sell: 'Sold everything', buy: 'Bought back', stop: 'Stopped the SIP', start: 'Restarted the SIP' }, noMoves: 'No moves: you held all the way.', noFall: 'This fund has no fall deep enough for a run. Try another fund.',
  dHI: 'Hold Index', dBill: 'Behaviour bill as a share of money paid in', dYears: 'Years of history', dStart: 'Starting year', dPriced: 'Priced decisions', dMoves: 'Switches and round trips a year', dHabit: '{a}: times, share of money paid in',
  dDone: 'Added. Keep this removal code if you may want your result taken out later; it is shown only once:', dNeed: 'Tick the box to agree first.', dOff: 'India\'s Hold Index is being set up and is accepting results soon.', dErr: 'Your result could not be added: ',
  cOff: 'India\'s Hold Index is being set up. Results can be added from the “My decisions” tab once it opens.', cFew: '{n} investors have added their result so far. Figures appear once there are at least five.', cHead: 'Median Hold Index of {n} investors', cIQR: 'middle half between {a} and {b}', cBill: 'Median behaviour bill', cBillSub: 'as a share of money paid in', cHeld: 'Simply held', cHeldSub: 'investors with no priced decision',
  cBins: 'How results spread', cBinLab: ['under 50', '50 to 70', '70 to 80', '80 to 90', '90 to 99', '100 (held)', 'over 100'], cHabitH: 'Habit', cDonH: 'Investors with it', cMedH: 'Median cost, share of money paid in', cYearH: 'Started investing in', cWith: 'withheld (under five)', cErr: 'India\'s Hold Index could not be loaded just now.',
  rmDone: 'Removed.', rmNone: 'No result matched that code.', rmBad: 'That code is not valid.',
  gCat: 'Category', gWin: 'Months', gCatR: 'Funds\' yearly return', gInvR: 'Investors\' yearly return', gGap: 'Gap', gRecent: 'Gap, last 3 years', gSrc: 'Source: SEBI monthly statistics, {a} to {b}. Read again on {c}.', gNone: 'The category figures are being prepared and will appear after the first monthly update.', gShort: 'too few unbroken months', gOut: 'Left out', gBreak: 'restarts after a misprint or reclassification in {a}' }
};
var L = function () { return 'en'; };
var reasons = {}; try { reasons = JSON.parse(load('hi_reasons') || '{}') || {}; } catch (e) {}
var last = null, lastMore = null, lastCrash = null, navCache = {}, focusBox = null, open = {};

// ---------- helpers ----------
function inr(v) { if (v == null) return ''; return (v < 0 ? '−' : '') + '₹' + Math.round(Math.abs(v)).toLocaleString('en-IN'); }
function sgn(v) { if (v == null) return ''; return (v > 0.5 ? '+' : v < -0.5 ? '−' : '') + '₹' + Math.round(Math.abs(v)).toLocaleString('en-IN'); }
function cls(v) { return v < -0.5 ? 'neg' : v > 0.5 ? 'pos' : ''; }
function short(v) { var a = Math.abs(v); return (v < 0 ? '−' : '') + (a >= 1e7 ? '₹' + (a / 1e7).toFixed(a >= 1e8 ? 0 : 1) + ' Cr' : a >= 1e5 ? '₹' + (a / 1e5).toFixed(a >= 1e6 ? 0 : 1) + ' L' : a >= 1e3 ? '₹' + Math.round(a / 1e3) + 'K' : '₹' + Math.round(a)); }
var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function dmy(s) { var p = s.split('-'); return (+p[2]) + ' ' + MON[+p[1] - 1] + ' ' + p[0]; }
function dmyT(t) { return dmy(HoldIndex.iso(t)); }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function nm(f) { return esc((last && last.names && last.names[f]) || f); }
function download(name, text) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
function csvLine(r) { return r.map(function (s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; }).join(','); }
function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

// ---------- tabs ----------
document.querySelectorAll('.tab').forEach(function (b) {
  b.onclick = function () {
    document.querySelectorAll('.tab').forEach(function (x) { x.classList.toggle('on', x === b); });
    document.querySelectorAll('.pane').forEach(function (p) { p.classList.toggle('on', p.id === 'pane-' + b.getAttribute('data-pane')); });
    if (last) drawMoney(); if (lastCrash) drawCrash(); if (sim) drawSim();
    if (b.getAttribute('data-pane') === 'india') { loadCohort(); loadGap(); loadLock(); }
    if (lastLab) drawSd(); if (lastRb) drawRb(); if (lastGt) drawGt();
    setHash(b.getAttribute('data-pane'));
  };
});

// ---------- chart (canvas, with axes and a touch line) ----------
function chart(box, cfg) {
  var cv = box.querySelector('canvas'), tip = box.querySelector('.tip');
  var W = box.clientWidth, H = box.clientHeight; if (!W) return;
  var dpr = window.devicePixelRatio || 1; cv.width = W * dpr; cv.height = H * dpr;
  var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  var m = { l: 58, r: 12, t: 12, b: 28 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
  var xs = cfg.x, x0 = xs[0], x1 = xs[xs.length - 1], lo = Infinity, hi = -Infinity;
  cfg.series.forEach(function (s) { s.y.forEach(function (v) { if (v < lo) lo = v; if (v > hi) hi = v; }); });
  if (cfg.zero !== false) lo = Math.min(lo, 0);
  if (hi === lo) hi = lo + 1;
  var pad = (hi - lo) * 0.06; hi += pad; if (lo < 0 || cfg.zero === false) lo -= pad;
  var X = function (t) { return m.l + (t - x0) / (x1 - x0 || 1) * pw; }, Y = function (v) { return m.t + (1 - (v - lo) / (hi - lo)) * ph; };
  function base() {
    g.clearRect(0, 0, W, H);
    (cfg.bands || []).forEach(function (b) { g.fillStyle = '#f3c9c5'; var a = X(Math.max(b[0], x0)), c = X(Math.min(b[1], x1)); g.fillRect(a, m.t, Math.max(c - a, 2), ph); });
    g.font = '11px JetBrains Mono, monospace'; g.fillStyle = '#5d6b64'; g.strokeStyle = '#e2e6df'; g.lineWidth = 1;
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for (var i = 0; i <= 4; i++) { var v = lo + (hi - lo) * i / 4, y = Y(v); g.beginPath(); g.moveTo(m.l, y); g.lineTo(W - m.r, y); g.stroke(); g.fillText(cfg.fmtY(v), m.l - 6, y); }
    g.textAlign = 'center'; g.textBaseline = 'top';
    var y0 = new Date(x0).getUTCFullYear(), y1 = new Date(x1).getUTCFullYear(), step = Math.max(1, Math.ceil((y1 - y0 + 1) / Math.max(2, Math.floor(pw / 56))));
    if (cfg.noDates) y1 = y0;
    (cfg.xTicks || []).forEach(function (k) { var x = X(k[0]); g.beginPath(); g.moveTo(x, m.t + ph); g.lineTo(x, m.t + ph + 4); g.stroke(); g.fillText(k[1], x, m.t + ph + 7); });
    for (var yr = y0 + 1; yr <= y1; yr += step) { var t = Date.UTC(yr, 0, 1); if (t < x0 || t > x1) continue; var x = X(t); g.beginPath(); g.moveTo(x, m.t + ph); g.lineTo(x, m.t + ph + 4); g.stroke(); g.fillText(yr, x, m.t + ph + 7); }
    g.strokeStyle = '#9aa69f'; g.beginPath(); g.moveTo(m.l, m.t); g.lineTo(m.l, m.t + ph); g.lineTo(W - m.r, m.t + ph); g.stroke();
    cfg.series.forEach(function (s) { g.strokeStyle = s.color; g.lineWidth = s.width || 2; g.beginPath(); s.y.forEach(function (v, i) { var x = X(xs[i]), y = Y(v); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); });
    (cfg.marks || []).forEach(function (t) { var x = X(t); g.strokeStyle = '#b3261e'; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x, m.t); g.lineTo(x, m.t + ph); g.stroke(); g.setLineDash([]); });
  }
  base();
  function at(px) {
    var t = x0 + (px - m.l) / pw * (x1 - x0), a = 0, b = xs.length - 1;
    while (b - a > 1) { var c = (a + b) >> 1; if (xs[c] < t) a = c; else b = c; }
    var i = (t - xs[a] < xs[b] - t) ? a : b;
    base();
    var x = X(xs[i]); g.strokeStyle = '#10243a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, m.t); g.lineTo(x, m.t + ph); g.stroke();
    cfg.series.forEach(function (s) { g.fillStyle = s.color; g.beginPath(); g.arc(x, Y(s.y[i]), 3.5, 0, 6.3); g.fill(); });
    tip.innerHTML = cfg.tip(i); tip.style.display = 'block';
    var tw = tip.offsetWidth; tip.style.left = Math.max(m.l, Math.min(x + 10, W - tw - 4)) + 'px';
  }
  function ev(e) { var r = cv.getBoundingClientRect(), p = (e.touches ? e.touches[0].clientX : e.clientX) - r.left; if (p >= m.l && p <= W - m.r) at(p); }
  cv.onmousemove = ev; cv.ontouchstart = ev; cv.ontouchmove = ev;
  cv.onmouseleave = function () { base(); tip.style.display = 'none'; };
}

// ---------- fund search ----------
function mountSearch(inp, btn, out, pick) {
  function go() {
    var v = $(inp).value.trim(), o = $(out); if (v.length < 3) return;
    o.textContent = '…';
    fetch('https://api.mfapi.in/mf/search?q=' + encodeURIComponent(v)).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.length) { o.textContent = T[L()].qNone; return; }
      o.innerHTML = j.slice(0, 40).map(function (x) { return '<div data-c="' + esc(x.schemeCode) + '"><b>' + esc(x.schemeCode) + '</b> &nbsp;' + esc(x.schemeName) + '</div>'; }).join('');
      Array.prototype.forEach.call(o.children, function (d) { d.onclick = function () { pick(d.getAttribute('data-c')); }; });
    }).catch(function () { o.textContent = T[L()].qErr; });
  }
  $(btn).onclick = go; $(inp).onkeydown = function (e) { if (e.key === 'Enter') go(); };
}
document.addEventListener('focusin', function (e) { if (e.target.classList && e.target.classList.contains('fundbox')) focusBox = e.target; });
mountSearch('q1', 'q1Btn', 'q1Out', function (c) {
  var box = (focusBox && document.body.contains(focusBox) && focusBox.id !== 'cFund') ? focusBox : null;
  if (!box) { var all = document.querySelectorAll('#rows .fundbox'); for (var i = 0; i < all.length; i++) if (!all[i].value) { box = all[i]; break; } }
  if (!box) { addRow(); box = document.querySelector('#rows tr:last-child .fundbox'); }
  box.value = c; box.dispatchEvent(new Event('change', { bubbles: true }));
});
mountSearch('q2', 'q2Btn', 'q2Out', function (c) { $('cFund').value = c; });

// ---------- transaction builder ----------
var rows = [];
function saveRows() { store('hi_rows', JSON.stringify(rows)); }
function addRow(r) { rows.push(r || { date: '', type: 'sip', fund: '', amount: '', toFund: '' }); drawRows(); saveRows(); }
function drawRows() {
  var t = T[L()], tb = $('rows'); if (!tb) return;
  tb.innerHTML = rows.map(function (r, i) {
    return '<tr data-i="' + i + '"><td><input type="date" data-k="date" value="' + esc(r.date) + '"></td><td><select data-k="type">' +
      ['sip', 'buy', 'sell', 'switch'].map(function (k) { return '<option value="' + k + '"' + (r.type === k ? ' selected' : '') + '>' + t.types[k] + '</option>'; }).join('') +
      '</select></td><td><input class="fundbox" data-k="fund" inputmode="numeric" value="' + esc(r.fund) + '"></td><td><input type="number" data-k="amount" min="1" value="' + esc(r.amount) + '"></td><td><input class="fundbox" data-k="toFund" inputmode="numeric" value="' + esc(r.toFund || '') + '"' + (r.type === 'switch' ? '' : ' disabled') + '></td><td><button class="btn alt sm" data-del="1" aria-label="Remove">✕</button></td></tr>';
  }).join('');
}
$('rows').addEventListener('change', function (e) {
  var tr = e.target.closest('tr'), k = e.target.getAttribute('data-k'); if (!tr || !k) return;
  var r = rows[+tr.getAttribute('data-i')]; r[k] = e.target.value.trim();
  if (k === 'type') { if (r.type !== 'switch') r.toFund = ''; drawRows(); }
  saveRows();
});
$('rows').addEventListener('click', function (e) { if (e.target.getAttribute('data-del')) { rows.splice(+e.target.closest('tr').getAttribute('data-i'), 1); drawRows(); saveRows(); } });
$('addRow').onclick = function () { var p = rows[rows.length - 1]; addRow({ date: '', type: p ? p.type : 'sip', fund: p ? p.fund : '', amount: p ? p.amount : '', toFund: '' }); };
$('clearRows').onclick = function () { rows = []; drawRows(); saveRows(); };
$('addSip').onclick = function () { var b = $('sipBox'); b.style.display = b.style.display === 'none' ? 'block' : 'none'; };
$('sipGo').onclick = function () {
  var f = $('sipFund').value.trim(), a = $('sipAmt').value, d0 = $('sipFrom').value, d1 = $('sipTo').value;
  if (!f || !a || !d0 || !d1) { fail('err1', T[L()].pickFund); return; }
  var t0 = HoldIndex.parseDate(d0), t1 = HoldIndex.parseDate(d1);
  for (var k = 0; k < 600; k++) { var t = HoldIndex.addMonths(t0, k); if (t > t1) break; rows.push({ date: HoldIndex.iso(t), type: 'sip', fund: f, amount: a, toFund: '' }); }
  rows.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; });
  drawRows(); saveRows(); $('sipBox').style.display = 'none'; $('err1').style.display = 'none';
};
$('saveCsv').onclick = function () {
  download('holdindex-transactions.csv', 'date,type,fund,amount,to_fund\n' + rows.map(function (r) { return [r.date, r.type.toUpperCase(), r.fund, r.amount, r.toFund || ''].join(','); }).join('\n') + '\n');
};
$('file').onchange = function (ev) {
  var f = ev.target.files[0]; if (!f) return;
  var rd = new FileReader();
  rd.onload = function () {
    try {
      var map = { sip: 'sip', buy: 'buy', purchase: 'buy', sell: 'sell', sale: 'sell', redemption: 'sell', switch: 'switch' };
      rows = HoldIndex.parseCSV(rd.result).map(function (r) {
        return { date: HoldIndex.iso(HoldIndex.parseDate(r.date)), type: map[String(r.type).trim().toLowerCase()] || 'buy', fund: r.fund, amount: String(r.amount).replace(/[, ₹]/g, ''), toFund: r.toFund || '' };
      });
      drawRows(); saveRows(); $('err1').style.display = 'none';
    } catch (e) { fail('err1', e.message); }
    ev.target.value = '';
  };
  rd.readAsText(f);
};

// ---------- prices ----------
function getJson(url, tries) {
  return fetch(url).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); }).catch(function (e) {
    // the price service sometimes refuses the plain address for one fund; the same address with a fresh query string goes through
    if (tries > 0) return new Promise(function (ok) { setTimeout(ok, 400); }).then(function () { return getJson(url.split('?')[0] + '?r=' + Date.now() + tries, tries - 1); });
    throw e;
  });
}
function fetchNav(code) {
  if (navCache[code]) return Promise.resolve(navCache[code]);
  return getJson('https://api.mfapi.in/mf/' + encodeURIComponent(code), 2).then(function (j) {
    if (!j || !j.data || !j.data.length) throw new Error('empty');
    return (navCache[code] = { name: (j.meta && j.meta.scheme_name) || code, series: j.data.map(function (x) { return [x.date, parseFloat(x.nav)]; }) });
  }).catch(function () { throw new Error(T[L()].noNav + code + T[L()].netErr); });
}
function fail(id, msg) { var e = $(id); e.textContent = msg; e.style.display = 'block'; }
function busy(id, on) { $(id).style.display = on ? 'block' : 'none'; }
function rules() { return { fallPct: +$('rFall').value || 10, buybackDays: +$('rBack').value || 365, sipGapDays: +$('rGap').value || 75, strongRunPct: +$('rRun').value || 25, exitLoadPct: $('rLoad').value === '' ? 1 : +$('rLoad').value }; }

// ---------- my decisions: run ----------
$('sampleBtn').onclick = function () {
  $('err1').style.display = 'none';
  try { var S = HoldIndexSample; show(HoldIndex.analyse(S.txns, S.navs, S.asOf, rules()), null, true, { txns: S.txns, navs: S.navs, asOf: S.asOf }); } catch (e) { fail('err1', e.message); }
};
$('runBtn').onclick = function () {
  var t = T[L()]; $('err1').style.display = 'none';
  if (!rows.length) { fail('err1', t.noRows); return; }
  for (var i = 0; i < rows.length; i++) if (!rows[i].date || !rows[i].fund || !(+rows[i].amount > 0) || (rows[i].type === 'switch' && !rows[i].toFund)) { fail('err1', t.badRow.replace('{n}', i + 1)); return; }
  var codes = {}; rows.forEach(function (r) { codes[r.fund] = 1; if (r.toFund) codes[r.toFund] = 1; });
  busy('load1', true);
  Promise.all(Object.keys(codes).map(function (c) { return fetchNav(c).then(function (x) { return [c, x]; }); })).then(function (all) {
    var navs = {}, names = {}, latest = 0;
    all.forEach(function (p) { navs[p[0]] = p[1].series; names[p[0]] = p[1].name; p[1].series.forEach(function (s) { var d = HoldIndex.parseDate(s[0]); if (d > latest) latest = d; }); });
    show(HoldIndex.analyse(rows, navs, latest, rules()), names, false, { txns: rows.map(function (r) { return { date: r.date, type: r.type, fund: r.fund, amount: r.amount, toFund: r.toFund }; }), navs: navs, asOf: latest });
  }).catch(function (e) { fail('err1', e.message); }).then(function () { busy('load1', false); });
};
function twinLog(result) {
  var key = rows.map(function (r) { return [r.date, r.type, r.fund, r.amount, r.toFund].join('|'); }).join(';'), h = 0;
  for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  var all = {}; try { all = JSON.parse(load('hi_twin') || '{}') || {}; } catch (e) {}
  var log = all[h] || [];
  if (!log.length || log[log.length - 1].asOf !== result.asOf) log.push({ asOf: result.asOf, you: Math.round(result.totals.value), twin: Math.round(result.totals.holdValue) });
  all = {}; all[h] = log.slice(-60); store('hi_twin', JSON.stringify(all));
  return log;
}
function show(result, names, isSample, ctx) { last = { result: result, names: names, isSample: isSample, twin: isSample ? null : twinLog(result), ctx: ctx || null, plan: null }; open = {}; render(); renderAct(); resetPlan(); $('report').scrollIntoView({ behavior: 'smooth' }); }

function spark(pts) {
  var W = 260, H = 54, lo = 0, hi = 0; pts.forEach(function (p) { if (p[1] < lo) lo = p[1]; if (p[1] > hi) hi = p[1]; }); if (hi === lo) hi = lo + 1;
  var x = function (i) { return 2 + i / Math.max(pts.length - 1, 1) * (W - 4); }, y = function (v) { return 3 + (1 - (v - lo) / (hi - lo)) * (H - 6); };
  var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p[1]).toFixed(1); }).join(' ');
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-width:340px;height:54px" role="img"><line x1="0" x2="' + W + '" y1="' + y(0).toFixed(1) + '" y2="' + y(0).toFixed(1) + '" stroke="#9aa69f" stroke-dasharray="3 3"/><path d="' + d + '" fill="none" stroke="' + (pts[pts.length - 1][1] < 0 ? '#b3261e' : '#0b7a4b') + '" stroke-width="2"/></svg>';
}
function pathBox(d, t) {
  var p = d.path, cell = function (lab, v) { return '<div><small>' + esc(lab) + '</small><b class="' + (v == null ? '' : cls(v)) + '">' + (v == null ? esc(t.tooSoon) : sgn(v)) + '</b></div>'; };
  var months = p.points.length - 1, ah = Math.round(p.aheadShare * months);
  return '<div class="path"><div class="g">' + cell(t.p3, p.m3) + cell(t.p1, p.y1) + cell(t.p3y, p.y3) + cell(t.pNow, p.points[p.points.length - 1][1]) +
    '<div><small>' + esc(t.pAhead) + '</small><b>' + ah + ' / ' + months + '</b></div>' +
    '<div><small>' + esc(t.pWorst) + '</small><b class="' + cls(p.worst) + '">' + sgn(p.worst) + '</b><small>' + dmy(p.worstDate) + '</small></div>' +
    '<div><small>' + esc(t.pBest) + '</small><b class="' + cls(p.best) + '">' + sgn(p.best) + '</b><small>' + dmy(p.bestDate) + '</small></div></div>' + spark(p.points) + '</div>';
}
function drawMoney() {
  if (!last) return; var r = last.result, t = T[L()], s = r.series;
  chart($('c1'), { x: s.map(function (p) { return p.t; }), fmtY: short,
    series: [{ y: s.map(function (p) { return p.hold; }), color: '#0b7a4b' }, { y: s.map(function (p) { return p.actual; }), color: '#10243a' }],
    marks: r.decisions.filter(function (d) { return d.priced; }).map(function (d) { return d.t; }),
    tip: function (i) { var p = s[i]; return '<b>' + dmy(p.date) + '</b><br>' + esc(t.hold) + ': ' + inr(p.hold) + '<br>' + esc(t.actual) + ': ' + inr(p.actual) + '<br>' + esc(t.gap) + ': ' + sgn(p.actual - p.hold); } });
}
function render() {
  var r = last.result, t = T[L()];
  $('report').style.display = 'block';
  $('repTitle').textContent = (last.isSample ? t.sampleTitle : t.yourTitle) + dmy(r.asOf);
  var hi = r.holdIndex, n = r.totals.pricedDecisions, dial = $('dial');
  $('hi').textContent = hi.toFixed(0);
  $('hibar').style.width = Math.max(0, Math.min(100, hi)) + '%';
  dial.className = 'dial' + (n === 0 || hi >= 99.5 ? '' : hi >= 50 ? ' mid' : ' bad');
  $('hicap').textContent = n === 0 ? t.capNone : hi >= 99.5 ? t.capGood : hi >= 50 ? t.capMid : t.capBad;
  var x = r.totals.xirr, hx = r.totals.holdXirr, pc = function (v) { return v == null ? '–' : (v * 100).toFixed(2) + '%'; };
  var k = [[t.kBill, sgn(r.bill), cls(r.bill)], [t.kValue, inr(r.totals.value), ''],
    [t.kHold, inr(r.totals.holdValue), '', r.totals.extraPaidIn > 0 ? inr(r.totals.extraPaidIn) + ' ' + t.kExtra : ''],
    [t.kX, pc(x), ''], [t.kHX, pc(hx), ''], [t.kPaid, inr(r.totals.paidIn), ''], [t.kOut, inr(r.totals.takenOut), ''], [t.kN, String(n), ''],
    [t.kFr, inr(r.totals.taxPaid + r.totals.loadPaid), '', t.frSplit.replace('{a}', inr(r.totals.taxPaid)).replace('{b}', inr(r.totals.loadPaid))]];
  $('kpis').innerHTML = k.map(function (a) { return '<div class="kpi"><small>' + esc(a[0]) + '</small><b class="' + a[2] + '">' + a[1] + '</b>' + (a[3] ? '<small>' + esc(a[3]) + '</small>' : '') + '</div>'; }).join('');
  var f = $('freq');
  if (r.totals.frequentSwitching) { f.style.display = 'block'; f.textContent = t.freq.replace('{n}', r.totals.movesPerYear.toFixed(1)); } else f.style.display = 'none';
  var ws = [];
  (r.warnings || []).forEach(function (w) { if (w.code === 'oversold') ws.push(t.wOver.replace('{f}', (last.names && last.names[w.fund]) || w.fund)); });
  if (last.names) Object.keys(last.names).forEach(function (c) { if (/idcw|dividend|payout|bonus/i.test(last.names[c])) ws.push(t.wIdcw.replace('{f}', last.names[c])); });
  var wEl = $('warn'); if (ws.length) { wEl.style.display = 'block'; wEl.innerHTML = ws.map(esc).join('<br><br>'); } else wEl.style.display = 'none';
  drawMoney();
  $('ledger').innerHTML = r.decisions.length ? r.decisions.map(function (d, i) {
    var c = /fall/.test(d.label) ? 'lab fall' : (d.priced ? 'lab' : 'lab info'), sub = nm(d.fund);
    if (d.kind === 'switch') sub += '<br>' + esc(t.sw) + ' ' + nm(d.toFund);
    if (d.kind === 'roundtrip') sub += '<br>' + esc(t.back) + ' ' + dmy(d.backOnDate) + ' · ' + d.daysOut + ' ' + esc(t.daysOut);
    if (d.kind === 'sip_stop') sub += '<br>' + d.instalments + ' ' + esc(t.inst) + (d.resumed ? '' : '<br>' + esc(t.notResumed));
    if (d.tax != null && d.tax + d.load > 0.5) sub += '<br>' + inr(d.tax + d.load) + ' ' + esc(t.fr);
    var diff = d.priced ? '<span class="' + cls(d.diff) + '">' + sgn(d.diff) + '</span>' :
      (d.kind === 'withdrawal' ? '<span class="sub">' + esc(t.outBill) + '</span>' : '<span class="sub">' + esc(t.flagOnly) + ' ' + d.runPct.toFixed(1) + '% ' + esc(t.overYear) + '</span>');
    var rk = d.date + '|' + d.kind + '|' + d.fund, rsel = d.priced || d.kind === 'withdrawal' ? '<div class="noprint" style="margin-top:6px"><select data-reason="' + esc(rk) + '" style="min-height:36px;padding:4px 8px;font-size:13px">' + t.reasons.map(function (x, q) { return '<option value="' + q + '"' + ((reasons[rk] || 0) == q ? ' selected' : '') + '>' + esc(q ? x : t.reasonPick) + '</option>'; }).join('') + '</select></div>' : '';
    var tog = d.path ? '<div class="noprint" style="margin-top:6px"><button class="btn alt sm" data-path="' + i + '">' + esc(open[i] ? t.hidePath : t.showPath) + '</button></div>' : '';
    return '<tr><td>' + dmy(d.date) + '</td><td><span class="' + c + '">' + esc(t.labels[d.label]) + '</span><div class="sub">' + sub + '</div>' + rsel + tog + '</td><td class="n">' + inr(d.amount) + '</td><td class="n">' + inr(d.leftAlone) + '</td><td class="n">' + inr(d.have) + '</td><td class="n" style="white-space:normal">' + diff + '</td></tr>' +
      (d.path && open[i] ? '<tr><td colspan="6" style="padding-top:0">' + pathBox(d, t) + '</td></tr>' : '');
  }).join('') : '<tr><td colspan="6">' + esc(t.none) + '</td></tr>';
  var tbl = function (id, arr, lab) { $(id).innerHTML = arr.length ? arr.map(function (h) { return '<tr><td>' + lab(h) + '</td><td class="n">' + h.count + '</td><td class="n ' + cls(h.diff) + '">' + sgn(h.diff) + '</td></tr>'; }).join('') : '<tr><td colspan="3">' + esc(t.none) + '</td></tr>'; };
  tbl('habits', r.habits, function (h) { return esc(t.labels[h.label]); });
  tbl('byFund', r.byFund, function (h) { return nm(h.fund); });
  tbl('byYear', r.byYear, function (h) { return esc(h.year); });
  var br = {}; r.decisions.forEach(function (d) { if (!d.priced) return; var q = reasons[d.date + '|' + d.kind + '|' + d.fund] || 0, h = br[q] = br[q] || { q: q, count: 0, diff: 0 }; h.count++; h.diff += d.diff; });
  tbl('byReason', Object.keys(br).map(function (k) { return br[k]; }).sort(function (x, y) { return x.diff - y.diff; }), function (h) { return esc(h.q ? t.reasons[h.q] : t.noReason); });
  var tc = $('timeCard'), tk = [], dur = function (yrs) { var m = Math.round(yrs * 12), y = Math.floor(m / 12); return y ? t.yM.replace('{y}', y).replace('{m}', m % 12) : t.mOnly.replace('{m}', m); };
  if (r.bill < -0.5 && r.totals.typicalSip) tk.push([t.tSip, (-r.bill / r.totals.typicalSip).toFixed(1), t.tSipSub.replace('{a}', inr(r.totals.typicalSip))]);
  if (r.totals.holdValue > r.totals.value + 0.5 && r.totals.value > 0 && r.totals.holdXirr > 0) tk.push([t.tYears, dur(Math.log(r.totals.holdValue / r.totals.value) / Math.log(1 + r.totals.holdXirr)), t.tYearsSub.replace('{a}', (r.totals.holdXirr * 100).toFixed(1) + '%')]);
  tc.style.display = tk.length ? 'block' : 'none';
  $('timeKpis').innerHTML = tk.map(function (x) { return '<div class="kpi"><small>' + esc(x[0]) + '</small><b class="neg">' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></div>'; }).join('');
  var dc = $('donateCard');
  if (!last.isSample) {
    dc.style.display = 'block'; $('donateMsg').style.display = 'none'; $('donateOk').checked = false; $('donateBtn').disabled = false;
    var p = last.payload = HoldIndex.cohortPayload(r), pr = function (v) { return (v > 0 ? '+' : '') + v.toFixed(1) + '%'; };
    var dr = [[t.dHI, p.holdIndex.toFixed(1)], [t.dBill, pr(p.billPct)], [t.dYears, p.years.toFixed(1)], [t.dStart, String(p.startYear)], [t.dPriced, String(p.priced)], [t.dMoves, p.movesPerYear.toFixed(1)]];
    Object.keys(p.habits).forEach(function (k) { dr.push([t.dHabit.replace('{a}', t.labels[k]), p.habits[k].n + ' · ' + pr(p.habits[k].pct)]); });
    $('donateRows').innerHTML = dr.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td class="n">' + esc(x[1]) + '</td></tr>'; }).join('');
  } else dc.style.display = 'none';
  var tw = $('twinCard');
  if (!last.isSample && last.twin && last.twin.length) {
    tw.style.display = 'block';
    $('twinRows').innerHTML = last.twin.map(function (x) { return '<tr><td>' + dmy(x.asOf) + '</td><td class="n">' + inr(x.you) + '</td><td class="n">' + inr(x.twin) + '</td><td class="n ' + cls(x.you - x.twin) + '">' + sgn(x.you - x.twin) + '</td></tr>'; }).join('');
  } else tw.style.display = 'none';
}
$('ledger').addEventListener('change', function (e) { var k = e.target.getAttribute('data-reason'); if (k == null) return; reasons[k] = +e.target.value; store('hi_reasons', JSON.stringify(reasons)); render(); });
$('twinClear').onclick = function () { store('hi_twin', '{}'); if (last) { last.twin = null; render(); } };
$('ledger').addEventListener('click', function (e) { var i = e.target.getAttribute('data-path'); if (i != null) { open[i] = !open[i]; render(); } });
$('csvBtn').onclick = function () {
  if (!last) return; var t = T.en, N = function (f) { return (last.names && last.names[f]) || f; }, R = function (v) { return v == null ? '' : Math.round(v); };
  var out = [['date', 'decision', 'fund', 'to_fund', 'amount', 'if_left_alone', 'what_you_have', 'difference', 'in_bill', 'after_3_months', 'after_1_year', 'after_3_years', 'months_ahead', 'months_total']];
  last.result.decisions.forEach(function (d) { var p = d.path || {}, m = p.points ? p.points.length - 1 : '';
    out.push([d.date, t.labels[d.label], N(d.fund), d.toFund ? N(d.toFund) : '', R(d.amount), R(d.leftAlone), R(d.have), R(d.diff), d.priced ? 'yes' : 'no', R(p.m3), R(p.y1), R(p.y3), p.points ? Math.round(p.aheadShare * m) : '', m]); });
  download('holdindex-ledger.csv', out.map(csvLine).join('\n') + '\n');
};
$('printBtn').onclick = $('print2').onclick = function () { window.print(); };

// ---------- crash test ----------
function crashOpts(sw) { return { fallPct: +$('cFall').value, lump: +$('cLump').value || 100000, sip: +$('cSip').value || 10000, switchSeries: sw ? sw.series : null }; }
function runCrash(series, name, sw, others) {
  var c = HoldIndex.crashTest(series, crashOpts(sw));
  var cmp = [{ name: name, c: c, odds: HoldIndex.holdingOdds(series) }].concat((others || []).map(function (o) { return { name: o.name, c: HoldIndex.crashTest(o.series, crashOpts(null)), odds: HoldIndex.holdingOdds(o.series) }; }));
  lastCrash = { c: c, name: name, s: HoldIndex.prepNavs({ f: series }).f, swName: sw ? sw.name : null, odds: cmp[0].odds, cmp: cmp.length > 1 ? cmp : null };
  renderCrash(); $('crashRep').scrollIntoView({ behavior: 'smooth' });
}
$('crashSample').onclick = function () { $('err2').style.display = 'none'; var S = HoldIndexSample; runCrash(S.navs[S.fundA], null, { name: S.fundB, series: S.navs[S.fundB] }, null); };
$('crashBtn').onclick = function () {
  var code = $('cFund').value.trim(), sw = $('cSwitch').value.trim(), more = $('cCompare').value.split(/[,\s]+/).filter(function (x) { return x && x !== code; }); $('err2').style.display = 'none';
  if (!code) { fail('err2', T[L()].pickFund); return; }
  if (more.length > 3) { fail('err2', T[L()].tooMany); return; }
  busy('load2', true);
  Promise.all([fetchNav(code), sw ? fetchNav(sw) : Promise.resolve(null)].concat(more.map(fetchNav))).then(function (r) { runCrash(r[0].series, r[0].name, r[1], r.slice(2)); })
    .catch(function (e) { fail('err2', e.message); }).then(function () { busy('load2', false); });
};
function drawCrash() {
  if (!lastCrash) return; var s = lastCrash.s, c = lastCrash.c, step = Math.max(1, Math.floor(s.length / 900)), xs = [], ys = [];
  for (var i = 0; i < s.length; i += step) { xs.push(s[i][0]); ys.push(s[i][1]); }
  if (xs[xs.length - 1] !== s[s.length - 1][0]) { xs.push(s[s.length - 1][0]); ys.push(s[s.length - 1][1]); }
  var end = s[s.length - 1][0];
  chart($('c2'), { x: xs, zero: false, fmtY: function (v) { return v >= 100 ? v.toFixed(0) : v.toFixed(1); }, series: [{ y: ys, color: '#10243a', width: 1.6 }],
    bands: c.episodes.map(function (e) { return [HoldIndex.parseDate(e.panicDate), e.recoveryDate ? HoldIndex.parseDate(e.recoveryDate) : end]; }),
    tip: function (i) { return '<b>' + dmyT(xs[i]) + '</b><br>NAV ' + ys[i].toFixed(2); } });
}
function renderCrash() {
  var c = lastCrash.c, t = T[L()], p = c.settings.fallPct;
  $('crashRep').style.display = 'block';
  $('crashTitle').textContent = t.cTitle + (lastCrash.name || t.cSample);
  var k = [[t.cFalls.replace('{p}', p), String(c.summary.falls), '', t.cFrom.replace('{a}', dmy(c.from)).replace('{b}', dmy(c.asOf))]];
  c.summary.sell.forEach(function (a) { if (a.n) k.push([t.cSell.replace('{m}', a.months), a.index.toFixed(0), a.index < 99.5 ? 'neg' : 'pos', t.cLost.replace('{a}', a.lost).replace('{b}', a.n)]); });
  if (c.summary.sip) k.push([t.cSip, c.summary.sip.index.toFixed(0), c.summary.sip.index < 99.5 ? 'neg' : 'pos', sgn(c.summary.sip.diff)]);
  if (c.summary.switched) k.push([t.cSw, c.summary.switched.index.toFixed(0), c.summary.switched.index < 99.5 ? 'neg' : 'pos', (lastCrash.swName || '') + ' · ' + t.cLost.replace('{a}', c.summary.switched.lost).replace('{b}', c.summary.switched.n)]);
  $('crashKpis').innerHTML = k.map(function (a) { return '<div class="kpi"><small>' + esc(a[0]) + '</small><b class="' + a[2] + '">' + a[1] + '</b><small>' + esc(a[3] || '') + '</small></div>'; }).join('');
  var w = $('crashWarn'), ws = [];
  if (!c.episodes.length) ws.push(t.cNone.replace('{p}', p));
  if (lastCrash.name && /idcw|dividend|payout|bonus/i.test(lastCrash.name)) ws.push(t.wIdcw.replace('{f}', lastCrash.name));
  if (ws.length) { w.style.display = 'block'; w.innerHTML = ws.map(esc).join('<br><br>'); } else w.style.display = 'none';
  drawCrash();
  var cell = function (x) { return !x || x.diff == null ? '<td class="n sub">' + esc(t.tooSoon) + '</td>' : '<td class="n"><span class="' + cls(x.diff) + '">' + sgn(x.diff) + '</span><div class="sub">' + esc(t.idx) + ' ' + x.index.toFixed(0) + '</div></td>'; };
  $('crashRows').innerHTML = c.episodes.map(function (e) {
    return '<tr><td>' + dmy(e.panicDate) + '<div class="sub">' + esc(t.deeper.replace('{p}', e.furtherFallPct.toFixed(0))) + '</div></td><td class="n">−' + e.depthPct.toFixed(1) + '%<div class="sub">' + dmy(e.troughDate) + '</div></td><td>' +
      (e.recoveryDate ? dmy(e.recoveryDate) + '<div class="sub">' + e.daysToRecover + ' ' + esc(t.days) + '</div>' : '<span class="sub">' + esc(t.notYet) + '</span>') + '</td>' + cell(e.sell[0]) + cell(e.sell[1]) + cell(e.sip) + (lastCrash.swName ? cell(e.switched) : '') + '</tr>';
  }).join('');
  $('swHead').style.display = lastCrash.swName ? '' : 'none';
  var pc = function (v) { return (v * 100).toFixed(1) + '%'; };
  $('oddsRows').innerHTML = lastCrash.odds.map(function (o) {
    var lab = o.years === 1 ? t.yr : t.yrs.replace('{n}', o.years);
    return o.n ? '<tr><td>' + esc(lab) + '</td><td class="n">' + o.n + '</td><td class="n ' + (o.lossShare > 0 ? 'neg' : 'pos') + '">' + (o.lossShare * 100).toFixed(0) + '%</td><td class="n ' + cls(o.worst) + '">' + pc(o.worst) + '</td><td class="n">' + pc(o.median) + '</td><td class="n">' + pc(o.best) + '</td></tr>' : '<tr><td>' + esc(lab) + '</td><td class="n sub" colspan="5">' + esc(t.noRec) + '</td></tr>';
  }).join('');
  var cc = $('cmpCard');
  if (lastCrash.cmp) {
    cc.style.display = 'block';
    var ix = function (x) { return x && x.n ? '<span class="' + (x.index < 99.5 ? 'neg' : 'pos') + '">' + x.index.toFixed(0) + '</span>' : '–'; };
    $('cmpRows').innerHTML = lastCrash.cmp.map(function (f) { var o5 = f.odds.filter(function (o) { return o.years === 5; })[0];
      return '<tr><td>' + esc(f.name || t.cSample) + '<div class="sub">' + dmy(f.c.from) + ' – ' + dmy(f.c.asOf) + '</div></td><td class="n">' + f.c.summary.falls + '</td><td class="n">' + ix(f.c.summary.sell[0]) + '</td><td class="n">' + ix(f.c.summary.sell[1]) + '</td><td class="n">' + ix(f.c.summary.sip) + '</td><td class="n">' + (o5 && o5.n ? (o5.lossShare * 100).toFixed(0) + '%' : '–') + '</td></tr>'; }).join('');
  } else cc.style.display = 'none';
}
$('crashCsv').onclick = function () {
  if (!lastCrash) return; var R = function (v) { return v == null ? '' : Math.round(v); };
  var out = [['fund', 'peak_date', 'fall_crossed_line', 'deepest_date', 'depth_pct', 'back_at_peak', 'days_to_recover', 'sold_back_6m_diff', 'sold_back_12m_diff', 'sip_stopped_12m_diff']];
  lastCrash.c.episodes.forEach(function (e) { out.push([lastCrash.name || 'Sample (invented)', e.peakDate, e.panicDate, e.troughDate, e.depthPct.toFixed(1), e.recoveryDate || '', e.daysToRecover == null ? '' : e.daysToRecover, R(e.sell[0] && e.sell[0].diff), R(e.sell[1] && e.sell[1].diff), R(e.sip && e.sip.diff)]); });
  download('holdindex-crash-test.csv', out.map(csvLine).join('\n') + '\n');
};

// ---------- more fund tests ----------
mountSearch('q3', 'q3Btn', 'q3Out', function (c) { $('mFund').value = c; });
function runMore(f, ref) {
  var sip = +$('mSip').value || 10000;
  lastMore = { name: f.name, refName: ref.name, mir: HoldIndex.mirror(f.series), sc: HoldIndex.scare(f.series), tac: HoldIndex.tactics(f.series, { sip: sip, cashRatePct: $('mCash').value === '' ? 6 : +$('mCash').value }), la: HoldIndex.sinceLaunch(f.series, ref.series, { sip: sip }) };
  renderMore(); $('moreRep').scrollIntoView({ behavior: 'smooth' });
}
$('moreSample').onclick = function () { $('err3').style.display = 'none'; var S = HoldIndexSample; try { runMore({ name: S.fundA, series: S.navs[S.fundA] }, { name: S.fundB, series: S.navs[S.fundB] }); } catch (e) { fail('err3', e.message); } };
$('moreBtn').onclick = function () {
  var code = $('mFund').value.trim(), ref = $('mRef').value.trim() || '101525'; $('err3').style.display = 'none';
  if (!code) { fail('err3', T[L()].pickFund); return; }
  busy('load3', true);
  Promise.all([fetchNav(code), fetchNav(ref)]).then(function (r) { runMore(r[0], r[1]); }).catch(function (e) { fail('err3', e.message); }).then(function () { busy('load3', false); });
};
function renderMore() {
  var m = lastMore, t = T[L()], pc = function (v) { return (v * 100).toFixed(1) + '%'; }, ix = function (v) { return '<span class="' + (v < 99.5 ? 'neg' : 'pos') + '">' + v.toFixed(0) + '</span>'; };
  $('moreRep').style.display = 'block';
  $('mirLead').textContent = (m.mir.drawdownNow < 2 ? t.mirPeak : t.mirAt).replace('{a}', m.mir.drawdownNow.toFixed(1)).replace('{b}', m.mir.band).replace('{c}', m.mir.days).replace('{d}', m.mir.months) + ' (' + m.name + ')';
  $('mirSell').innerHTML = m.mir.sell.map(function (x) { return x.n ? '<tr><td>' + esc(t.mo.replace('{n}', x.months)) + '</td><td class="n">' + x.n + '</td><td class="n">' + (x.aheadShare * 100).toFixed(0) + '%</td><td class="n">' + ix(x.median) + '</td><td class="n">' + ix(x.worst) + '</td><td class="n">' + ix(x.best) + '</td></tr>' : '<tr><td>' + esc(t.mo.replace('{n}', x.months)) + '</td><td class="n sub" colspan="5">' + esc(t.noRec) + '</td></tr>'; }).join('');
  $('mirHeld').innerHTML = m.mir.held.map(function (x) { var lab = x.years === 1 ? t.yr : t.yrs.replace('{n}', x.years); return x.n ? '<tr><td>' + esc(lab) + '</td><td class="n">' + x.n + '</td><td class="n ' + (x.lossShare > 0 ? 'neg' : 'pos') + '">' + (x.lossShare * 100).toFixed(0) + '%</td><td class="n">' + pc(x.median) + '</td><td class="n ' + cls(x.worst) + '">' + pc(x.worst) + '</td><td class="n">' + pc(x.best) + '</td></tr>' : '<tr><td>' + esc(lab) + '</td><td class="n sub" colspan="5">' + esc(t.noRec) + '</td></tr>'; }).join('');
  var sc = function (x) { return x.diff == null ? '<td class="n sub">' + esc(t.tooSoon) + '</td>' : '<td class="n"><span class="' + cls(x.diff) + '">' + sgn(x.diff) + '</span><div class="sub">' + esc(t.idx) + ' ' + x.index.toFixed(0) + '</div></td>'; };
  $('scareRows').innerHTML = m.sc.events.map(function (e) { return e.inRecord ? '<tr><td>' + dmy(e.date) + '<div class="sub">' + esc(e.label) + '</div></td><td class="n ' + cls(e.dayMovePct) + '">' + (e.dayMovePct > 0 ? '+' : '−') + Math.abs(e.dayMovePct).toFixed(1) + '%</td><td class="n">' + inr(e.held) + '<div class="sub">' + (e.sinceThenPct >= 0 ? '+' : '−') + Math.abs(e.sinceThenPct).toFixed(0) + '%</div></td>' + sc(e.sell[0]) + sc(e.sell[1]) + '</tr>' : '<tr><td>' + dmy(e.date) + '<div class="sub">' + esc(e.label) + '</div></td><td class="n sub" colspan="4">' + esc(t.notIn) + '</td></tr>'; }).join('');
  $('tacLead').textContent = t.tacLead.replace('{a}', inr(m.tac.settings.sip)).replace('{b}', dmy(m.tac.from)).replace('{c}', dmy(m.tac.asOf)).replace('{d}', inr(m.tac.paidIn)).replace('{e}', inr(m.tac.hold));
  $('tacRows').innerHTML = m.tac.rules.map(function (x) { return '<tr><td>' + esc(t.rules4[x.rule]) + '</td><td class="n">' + x.moves + '</td><td class="n">' + inr(x.value) + '</td><td class="n ' + cls(x.diff) + '">' + sgn(x.diff) + '</td><td class="n">' + ix(x.index) + '</td></tr>'; }).join('');
  $('launchLead').textContent = t.launchLead.replace('{a}', m.name).replace('{b}', m.refName).replace('{c}', dmy(m.la.from)).replace('{d}', dmy(m.la.asOf)) + (m.la.fundStartsFirst ? ' ' + t.refStart : '');
  $('launchKpis').innerHTML = [[t.lRet, pc(m.la.fundCagr) + ' / ' + pc(m.la.refCagr), ''], [t.lLump, m.la.lump.index.toFixed(0), m.la.lump.index < 99.5 ? 'neg' : 'pos', sgn(m.la.lump.diff)], [t.lSip, m.la.sip.index.toFixed(0), m.la.sip.index < 99.5 ? 'neg' : 'pos', sgn(m.la.sip.diff)]].map(function (x) { return '<div class="kpi"><small>' + esc(x[0]) + '</small><b class="' + x[2] + '">' + x[1] + '</b><small>' + esc(x[3] || '') + '</small></div>'; }).join('');
  $('launchRows').innerHTML = m.la.checkpoints.map(function (x) { return '<tr><td>' + x.years + '</td><td class="n">' + (x.index == null ? '<span class="sub">' + esc(t.tooSoon) + '</span>' : ix(x.index)) + '</td></tr>'; }).join('');
}

// ---------- crash flight simulator ----------
var sim = null, SURPRISE = ['101525', '122639', '120503'], STEP = 14 * 86400000;
function simBegin(f) {
  var t = T[L()], s = HoldIndex.prepNavs({ f: f.series }).f, eps = [], pcts = [20, 15, 10], end = s[s.length - 1][0];
  for (var i = 0; i < pcts.length && !eps.length; i++) eps = HoldIndex.crashTest(f.series, { fallPct: pcts[i] }).episodes.filter(function (e) { return HoldIndex.addMonths(HoldIndex.parseDate(e.panicDate), 12) <= end && HoldIndex.addMonths(HoldIndex.parseDate(e.peakDate), -2) >= s[0][0]; });
  if (!eps.length) { fail('err4', t.noFall); return; }
  var e = eps[Math.floor(Math.random() * eps.length)], t0 = HoldIndex.addMonths(HoldIndex.parseDate(e.peakDate), -2), pan = HoldIndex.parseDate(e.panicDate);
  var t1 = Math.max(HoldIndex.addMonths(pan, 12), e.recoveryDate ? HoldIndex.addMonths(HoldIndex.parseDate(e.recoveryDate), 2) : 0);
  t1 = Math.min(t1, HoldIndex.addMonths(t0, 30), end);
  sim = { f: f, s: s, t0: t0, t1: t1, cur: t0, acts: [], inMkt: true, sipOn: true, done: false, base: HoldIndex.navOn(s, t0) };
  $('simReveal').style.display = 'none'; $('simGame').style.display = 'block'; $('err4').style.display = 'none';
  simDraw(); $('simGame').scrollIntoView({ behavior: 'smooth' });
}
function simNow() { return HoldIndex.simScore(sim.f.series, sim.t0, sim.cur, sim.acts); }
function drawSim() {
  if (!sim || sim.done) return; var xs = [], ys = [];
  sim.s.forEach(function (p) { if (p[0] >= sim.t0 && p[0] <= sim.cur) { xs.push(p[0]); ys.push(100 * p[1] / sim.base); } });
  if (xs.length < 2) { xs = [sim.t0, sim.t0 + 1]; ys = [100, 100]; }
  chart($('c3'), { x: xs, zero: false, noDates: true, fmtY: function (v) { return v.toFixed(0); }, series: [{ y: ys, color: '#10243a', width: 2 }],
    tip: function (i) { return '<b>' + T[L()].wk + ' ' + Math.round((xs[i] - sim.t0) / (7 * 86400000)) + '</b><br>' + ys[i].toFixed(1); } });
}
function simDraw() {
  var t = T[L()], r = simNow(), pk = 0, nav = HoldIndex.navOn(sim.s, sim.cur);
  sim.s.forEach(function (p) { if (p[0] >= sim.t0 && p[0] <= sim.cur && p[1] > pk) pk = p[1]; });
  $('simWeek').textContent = t.hidden + ' · ' + t.week.replace('{n}', Math.round((sim.cur - sim.t0) / (7 * 86400000))).replace('{m}', Math.round((sim.t1 - sim.t0) / (7 * 86400000)));
  var down = (1 - nav / Math.max(pk, nav)) * 100;
  $('simKpis').innerHTML = [[t.sVal, inr(r.you), ''], [t.sPaid, inr(r.paidIn), ''], [t.sDown, down.toFixed(1) + '%', down >= 10 ? 'neg' : '']].map(function (x) { return '<div class="kpi"><small>' + esc(x[0]) + '</small><b class="' + x[2] + '">' + x[1] + '</b></div>'; }).join('');
  $('simSell').textContent = sim.inMkt ? t.sellAll : t.buyBack; $('simSip').textContent = sim.sipOn ? t.stopSip : t.startSip;
  drawSim();
}
function simMove(steps) { sim.cur = Math.min(sim.cur + steps * STEP, sim.t1); if (sim.cur >= sim.t1) simFinish(); else simDraw(); }
function simAct(type) { sim.acts.push({ t: sim.cur, type: type }); if (type === 'sell') sim.inMkt = false; if (type === 'buy') sim.inMkt = true; if (type === 'stop') sim.sipOn = false; if (type === 'start') sim.sipOn = true; simDraw(); }
function simFinish() {
  var t = T[L()], r = HoldIndex.simScore(sim.f.series, sim.t0, sim.cur, sim.acts); sim.done = true;
  $('simGame').style.display = 'none'; $('simReveal').style.display = 'block';
  $('simRevTitle').textContent = t.revTitle.replace('{a}', sim.f.name).replace('{b}', dmyT(sim.t0)).replace('{c}', dmyT(sim.cur));
  $('simHi').textContent = r.index.toFixed(0);
  $('simDial').className = 'dial' + (r.index >= 99.5 ? '' : r.index >= 90 ? ' mid' : ' bad');
  $('simCap').textContent = Math.abs(r.diff) < 1 ? t.sHeld : r.diff < 0 ? t.sLost.replace('{a}', inr(-r.diff)) : t.sWon.replace('{a}', inr(r.diff));
  $('simRevKpis').innerHTML = [[t.rYou, inr(r.you), ''], [t.rHold, inr(r.hold), ''], [t.rDeep, '−' + r.deepestPct.toFixed(1) + '%', ''], [t.rPanic, r.firstExit ? r.firstExit.drawdownPct.toFixed(1) + '%' : '—', '', r.firstExit ? t.rPanicAt.replace('{a}', r.firstExit.drawdownPct.toFixed(1)) : t.rPanicNone]].map(function (x) { return '<div class="kpi"><small>' + esc(x[0]) + '</small><b>' + x[1] + '</b><small>' + esc(x[3] || '') + '</small></div>'; }).join('');
  $('simMoves').innerHTML = sim.acts.length ? sim.acts.map(function (a) { var pk = 0, nav = HoldIndex.navOn(sim.s, a.t); sim.s.forEach(function (p) { if (p[0] >= sim.t0 && p[0] <= a.t && p[1] > pk) pk = p[1]; }); return '<tr><td>' + dmyT(a.t) + '</td><td>' + esc(t.mv[a.type]) + '</td><td class="n">' + ((1 - nav / Math.max(pk, nav)) * 100).toFixed(1) + '%</td></tr>'; }).join('') : '<tr><td colspan="3">' + esc(t.noMoves) + '</td></tr>';
  $('simReveal').scrollIntoView({ behavior: 'smooth' });
}
$('simHold2').onclick = function () { simMove(1); }; $('simHold8').onclick = function () { simMove(4); };
$('simSell').onclick = function () { simAct(sim.inMkt ? 'sell' : 'buy'); }; $('simSip').onclick = function () { simAct(sim.sipOn ? 'stop' : 'start'); };
$('simEnd').onclick = function () { simFinish(); };
$('simSample').onclick = function () { var S = HoldIndexSample; simBegin({ name: S.fundA, series: S.navs[S.fundA] }); };
$('simStart').onclick = function () {
  var code = $('sFund').value.trim() || SURPRISE[Math.floor(Math.random() * SURPRISE.length)]; $('err4').style.display = 'none';
  busy('load4', true);
  fetchNav(code).then(simBegin).catch(function (e) { fail('err4', e.message); }).then(function () { busy('load4', false); });
};

// ---------- India's Hold Index and every category's investor gap ----------
var cohortLoaded = false, gapLoaded = false;
function apiPost(body) {
  return fetch('/api/cohort', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then(function (r) { return r.json().then(function (j) { j._status = r.status; return j; }); });
}
$('donateBtn').onclick = function () {
  var t = T[L()], m = $('donateMsg'); m.style.display = 'block';
  if (!$('donateOk').checked) { m.textContent = t.dNeed; return; }
  $('donateBtn').disabled = true;
  apiPost({ consent: true, payload: last.payload }).then(function (j) {
    if (j.configured === false) { m.textContent = t.dOff; $('donateBtn').disabled = false; return; }
    if (!j.ok) { m.textContent = t.dErr + (j.error || ''); $('donateBtn').disabled = false; return; }
    m.innerHTML = esc(t.dDone) + '<br><b style="font-family:JetBrains Mono,monospace;font-size:16px;user-select:all">' + esc(j.removalCode) + '</b>';
    cohortLoaded = false;
  }).catch(function () { m.textContent = t.dErr; $('donateBtn').disabled = false; });
};
$('rmBtn').onclick = function () {
  var t = T[L()], code = $('rmCode').value.trim().toLowerCase(), m = $('rmMsg');
  if (!/^[0-9a-f]{24}$/.test(code)) { m.textContent = t.rmBad; return; }
  apiPost({ action: 'delete', code: code }).then(function (j) { m.textContent = j.removed ? t.rmDone : t.rmNone; if (j.removed) { cohortLoaded = false; loadCohort(); } }).catch(function () { m.textContent = t.cErr; });
};
function loadCohort() {
  if (cohortLoaded) return; cohortLoaded = true;
  var t = T[L()], box = $('cohortBox');
  fetch('/api/cohort').then(function (r) { return r.json(); }).then(function (c) {
    if (!c.configured) { box.innerHTML = '<p class="note">' + esc(t.cOff) + '</p>'; return; }
    if (!c.enough) { box.innerHTML = '<p class="note">' + esc(t.cFew.replace('{n}', c.n)) + '</p>'; return; }
    var pc = function (v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%'; };
    var h = '<div class="kpis"><div class="kpi"><small>' + esc(t.cHead.replace('{n}', c.n)) + '</small><b class="' + (c.medianHoldIndex < 99.5 ? 'neg' : 'pos') + '">' + c.medianHoldIndex.toFixed(0) + '</b><small>' + esc(t.cIQR.replace('{a}', c.q1.toFixed(0)).replace('{b}', c.q3.toFixed(0))) + '</small></div>' +
      '<div class="kpi"><small>' + esc(t.cBill) + '</small><b class="' + cls(c.medianBillPct) + '">' + pc(c.medianBillPct) + '</b><small>' + esc(t.cBillSub) + '</small></div>' +
      '<div class="kpi"><small>' + esc(t.cHeld) + '</small><b>' + (100 * c.simplyHeld / c.n).toFixed(0) + '%</b><small>' + esc(t.cHeldSub) + '</small></div></div>';
    var mx = Math.max.apply(null, c.bins.map(function (b) { return b.n; })) || 1;
    h += '<h3 class="s">' + esc(t.cBins) + '</h3>' + c.bins.map(function (b, i) { return '<div style="display:flex;align-items:center;gap:10px;margin:4px 0;font-size:14px"><span style="width:92px;color:var(--mute)">' + esc(t.cBinLab[i]) + '</span><span style="flex:1;background:#eef1ec;border-radius:4px;height:16px"><i style="display:block;height:16px;border-radius:4px;background:' + (i === 5 ? '#0b7a4b' : i < 5 ? '#b3261e' : '#1d5fa8') + ';width:' + (100 * b.n / mx) + '%"></i></span><b style="width:32px;text-align:right;font-family:JetBrains Mono,monospace">' + b.n + '</b></div>'; }).join('');
    h += '<div class="tw" style="margin-top:12px"><table style="min-width:420px"><thead><tr><th>' + esc(t.cHabitH) + '</th><th class="n">' + esc(t.cDonH) + '</th><th class="n">' + esc(t.cMedH) + '</th></tr></thead><tbody>' + c.byHabit.map(function (x) { return '<tr><td>' + esc(t.labels[x.label]) + '</td><td class="n">' + x.donors + '</td><td class="n">' + (x.withheld ? '<span class="sub">' + esc(t.cWith) + '</span>' : '<span class="' + cls(x.medianPct) + '">' + pc(x.medianPct) + '</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '<div class="tw" style="margin-top:12px"><table style="min-width:360px"><thead><tr><th>' + esc(t.cYearH) + '</th><th class="n">' + esc(t.cDonH) + '</th><th class="n">' + esc(t.dHI) + '</th></tr></thead><tbody>' + c.byStartYear.map(function (x) { return '<tr><td>' + x.year + '</td><td class="n">' + x.donors + '</td><td class="n">' + (x.withheld ? '<span class="sub">' + esc(t.cWith) + '</span>' : x.median.toFixed(0)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    box.innerHTML = h;
  }).catch(function () { cohortLoaded = false; box.innerHTML = '<p class="note">' + esc(t.cErr) + '</p>'; });
}
function loadGap() {
  if (gapLoaded) return; gapLoaded = true;
  var t = T[L()], box = $('gapBox');
  fetch('data/categories.json?v=' + Date.now()).then(function (r) { if (!r.ok) throw new Error('none'); return r.json(); }).then(function (d) {
    var res = HoldIndex.investorGap(d), pc = function (v) { return v == null ? '–' : (v * 100).toFixed(1) + '%'; }, gp = function (v) { return v == null ? '–' : '<span class="' + (v < -0.0005 ? 'neg' : v > 0.0005 ? 'pos' : '') + '">' + (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v * 100).toFixed(1) + '%</span>'; };
    var ok = res.filter(function (x) { return x.enough; }), rest = res.filter(function (x) { return !x.enough; });
    var h = '<div class="tw"><table class="wide"><thead><tr><th>' + esc(t.gCat) + '</th><th class="n">' + esc(t.gWin) + '</th><th class="n">' + esc(t.gCatR) + '</th><th class="n">' + esc(t.gInvR) + '</th><th class="n">' + esc(t.gGap) + '</th><th class="n">' + esc(t.gRecent) + '</th></tr></thead><tbody>' +
      ok.map(function (x) { var f = x.full; return '<tr><td>' + esc(x.category) + '<div class="sub">' + esc(f.from) + ' to ' + esc(f.to) + (x.breaks.length && f.from !== d.months[0] ? ' · ' + esc(t.gBreak.replace('{a}', x.breaks[x.breaks.length - 1])) : '') + '</div></td><td class="n">' + f.months + '</td><td class="n">' + pc(f.categoryReturn) + '</td><td class="n">' + pc(f.investorReturn) + '</td><td class="n">' + gp(f.gap) + '</td><td class="n">' + (x.recent ? gp(x.recent.gap) : '–') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (rest.length) h += '<p class="note"><b>' + esc(t.gOut) + ':</b> ' + rest.map(function (x) { return esc(x.category) + ' (' + esc(x.excluded || t.gShort) + ')'; }).join('; ') + '</p>';
    h += '<p class="note" style="margin-bottom:0">' + esc(t.gSrc.replace('{a}', d.months[0]).replace('{b}', d.months[d.months.length - 1]).replace('{c}', d.updated)) + '</p>';
    box.innerHTML = h;
  }).catch(function () { gapLoaded = false; box.innerHTML = '<p class="note">' + esc(t.gNone) + '</p>'; });
}

// ---------- result card (image) ----------
function card(lines, big, bigCls, file) {
  var c = document.createElement('canvas'); c.width = 1080; c.height = 1080; var g = c.getContext('2d');
  g.fillStyle = '#10243a'; g.fillRect(0, 0, 1080, 1080);
  g.textAlign = 'left'; g.font = '800 64px Inter Tight, Arial, sans-serif'; g.fillStyle = '#fff'; g.fillText('Hold', 80, 140); var w = g.measureText('Hold').width; g.fillStyle = '#5fe0a0'; g.fillText('Index', 80 + w, 140);
  g.fillStyle = '#9db2c6'; g.font = '500 30px Inter Tight, Arial, sans-serif'; wrap(g, lines.head, 80, 215, 920, 40);
  g.textAlign = 'center'; g.fillStyle = bigCls === 'bad' ? '#ff8f86' : bigCls === 'mid' ? '#ffd27a' : '#5fe0a0'; g.font = '700 300px JetBrains Mono, monospace'; g.fillText(big, 540, 590);
  g.fillStyle = '#fff'; g.font = '600 36px Inter Tight, Arial, sans-serif'; g.fillText(lines.sub, 540, 665);
  g.textAlign = 'left'; g.font = '500 34px Inter Tight, Arial, sans-serif'; var y = 770;
  lines.rows.forEach(function (r) { g.fillStyle = '#9db2c6'; g.fillText(r[0], 80, y); g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = '700 34px JetBrains Mono, monospace'; g.fillText(r[1], 1000, y); g.textAlign = 'left'; g.font = '500 34px Inter Tight, Arial, sans-serif'; y += 58; });
  g.fillStyle = '#9db2c6'; g.font = '500 24px Inter Tight, Arial, sans-serif'; wrap(g, T[L()].cardTag + ' · MIT License · ' + location.host, 80, 1000, 920, 32);
  var a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = file; document.body.appendChild(a); a.click(); a.remove();
}
function wrap(g, text, x, y, maxW, lh) { var words = String(text).split(' '), line = ''; words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; }); if (line) g.fillText(line, x, y); }
$('shareBtn').onclick = function () {
  if (!last) return; var r = last.result, t = T[L()], hi = r.holdIndex;
  card({ head: (last.isSample ? t.sampleTitle : t.yourTitle) + dmy(r.asOf), sub: t.cardSub, rows: [[t.cardBill, sgn(r.bill)], [t.kN, String(r.totals.pricedDecisions)], [t.kX + ' / ' + t.hold.toLowerCase(), (r.totals.xirr == null ? '–' : (r.totals.xirr * 100).toFixed(1) + '%') + ' / ' + (r.totals.holdXirr == null ? '–' : (r.totals.holdXirr * 100).toFixed(1) + '%')]] },
    hi.toFixed(0), r.totals.pricedDecisions === 0 || hi >= 99.5 ? '' : hi >= 50 ? 'mid' : 'bad', 'holdindex-result.png');
};
$('share2').onclick = function () {
  if (!lastCrash) return; var c = lastCrash.c, t = T[L()], s12 = c.summary.sell[1] && c.summary.sell[1].n ? c.summary.sell[1] : c.summary.sell[0];
  if (!s12 || !s12.n) return;
  var rows = c.summary.sell.filter(function (a) { return a.n; }).map(function (a) { return [t.cardSell.replace('{m}', a.months), a.index.toFixed(0)]; });
  if (c.summary.sip) rows.push([t.cardSip, c.summary.sip.index.toFixed(0)]);
  card({ head: (lastCrash.name || t.cSample) + ' · ' + t.cFalls.replace('{p}', c.settings.fallPct) + ': ' + c.summary.falls, sub: 'Hold Index · ' + t.cardSell.replace('{m}', s12.months).toLowerCase(), rows: rows }, s12.index.toFixed(0), s12.index >= 99.5 ? '' : s12.index >= 50 ? 'mid' : 'bad', 'holdindex-crash-test.png');
};


// =====================================================================
// BATCH 2: acting today, commission ledger, decision labs, lock-in, gap through time, links and embeds
// =====================================================================
var lastLab = null, lastRb = null, lastGt = null, gapData = null;
var pc1 = function (v) { return v == null ? '–' : (v < 0 ? '−' : '') + Math.abs(v * 100).toFixed(1) + '%'; };
var pp = function (v, d) { return v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d == null ? 1 : d) + '%'; };
var ixs = function (v) { return '<span class="' + (v < 99.5 ? 'neg' : v > 100.5 ? 'pos' : '') + '">' + v.toFixed(0) + '</span>'; };
function kpis(id, list) { $(id).innerHTML = list.map(function (x) { return '<div class="kpi"><small>' + esc(x[0]) + '</small><b class="' + (x[2] || '') + '">' + x[1] + '</b><small>' + esc(x[3] || '') + '</small></div>'; }).join(''); }

// ---------- the cost of acting today ----------
function renderAct() {
  var card = $('actCard'); if (!last || !last.ctx) { card.style.display = 'none'; return; }
  var r; try { r = HoldIndex.exitToday(last.ctx.txns, last.ctx.navs, last.ctx.asOf, { exitLoadPct: rules().exitLoadPct }); } catch (e) { card.style.display = 'none'; return; }
  if (!r.funds.length) { card.style.display = 'none'; return; }
  card.style.display = 'block';
  var tt = r.total;
  kpis('actKpis', [['Held today', inr(tt.value)], ['Tax if everything were sold today (estimate)', inr(tt.tax), tt.tax > 0.5 ? 'neg' : ''], ['Exit load if sold today', inr(tt.load), tt.load > 0.5 ? 'neg' : ''], ['Cost of acting today, share of value', (tt.value ? 100 * tt.cost / tt.value : 0).toFixed(2) + '%']]);
  var h = function (x) { return x.extraPct == null ? '–' : x.extraPct <= 0.005 ? '<span class="pos">none</span>' : '<span class="neg">+' + x.extraPct.toFixed(2) + '%</span>'; };
  $('actRows').innerHTML = r.funds.map(function (f) { return '<tr><td>' + nm(f.fund) + '<div class="sub">assumed to keep earning ' + pc1(f.growthUsed) + ' a year</div></td><td class="n">' + inr(f.value) + '</td><td class="n">' + inr(f.tax) + '</td><td class="n">' + inr(f.load) + '</td><td class="n">' + f.costPct.toFixed(2) + '%</td><td class="n">' + f.hurdles.map(h).join(' / ') + '</td></tr>'; }).join('');
  $('actNote').textContent = 'Rates used: ' + (r.rates.st * 100).toFixed(1) + '% on short-term gains, ' + (r.rates.lt * 100).toFixed(1) + '% on long-term gains above ' + inr(r.rates.exempt) + ' a year, valued on ' + dmy(r.asOf) + '. Each fund\'s row assumes it is the only fund sold this year; the total applies the yearly exemption once. Estimates only, before cess; debt funds are taxed differently.';
}

// ---------- finding a fund's Direct twin ----------
function coreName(n) { return String(n).split(/\s+-\s+/)[0].replace(/\b(regular|direct|plan|growth|option|idcw|dividend|payout|reinvestment)\b/gi, ' ').replace(/[^a-z0-9& ]/gi, ' ').replace(/\s+/g, ' ').trim(); }
function toks(n) { return coreName(n).toLowerCase().split(' ').filter(function (w) { return w && w !== 'fund' && w !== 'the' && w !== 'of'; }); }
function optionOf(n) { return /idcw|dividend|payout|bonus/i.test(n) ? 'idcw' : 'growth'; }
function findTwin(name) {
  if (/direct/i.test(name)) return Promise.resolve(null);
  var q = coreName(name); if (q.length < 3) return Promise.resolve(null);
  return fetch('https://api.mfapi.in/mf/search?q=' + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (j) {
    var a = toks(name), opt = optionOf(name), best = null, bs = 0;
    (j || []).forEach(function (x) {
      if (!/direct/i.test(x.schemeName) || optionOf(x.schemeName) !== opt) return;
      var b = toks(x.schemeName), inter = a.filter(function (w) { return b.indexOf(w) >= 0; }).length, sc = inter / (a.length + b.length - inter || 1);
      if (sc > bs) { bs = sc; best = x; }
    });
    return bs >= 0.6 ? { code: String(best.schemeCode), name: best.schemeName } : null;
  }).catch(function () { return null; });
}

// ---------- the commission ledger ----------
function resetPlan() {
  var card = $('planCard'); card.style.display = last && last.ctx ? 'block' : 'none';
  $('planPick').style.display = 'none'; $('planOut').style.display = 'none'; $('errPlan').style.display = 'none';
}
$('planFind').onclick = function () {
  if (!last || !last.ctx) return; $('errPlan').style.display = 'none';
  if (last.isSample) { fail('errPlan', 'The sample funds are invented, so they have no Direct twin. Price your own history to use this.'); return; }
  var funds = Object.keys(last.ctx.navs); busy('loadPlan', true);
  Promise.all(funds.map(function (f) { return findTwin((last.names && last.names[f]) || f).then(function (t) { return [f, t]; }); })).then(function (all) {
    $('planPickRows').innerHTML = all.map(function (p) { var f = p[0], t = p[1], direct = /direct/i.test((last.names && last.names[f]) || ''); return '<tr><td>' + nm(f) + '</td><td><input class="fundbox" data-twin="' + esc(f) + '" value="' + esc(t ? t.code : '') + '" placeholder="' + (direct ? 'already a Direct plan' : 'not found: type a code') + '" style="width:130px"> <span class="sub">' + esc(t ? t.name : '') + '</span></td></tr>'; }).join('');
    $('planPick').style.display = 'block';
  }).then(function () { busy('loadPlan', false); });
};
$('planRun').onclick = function () {
  if (!last || !last.ctx) return; $('errPlan').style.display = 'none';
  var pairs = Array.prototype.map.call(document.querySelectorAll('[data-twin]'), function (i) { return [i.getAttribute('data-twin'), i.value.trim()]; }).filter(function (p) { return p[1]; });
  if (!pairs.length) { fail('errPlan', 'Enter at least one twin scheme code.'); return; }
  busy('loadPlan', true);
  Promise.all(pairs.map(function (p) { return fetchNav(p[1]).then(function (x) { return [p[0], x]; }); })).then(function (all) {
    var tw = {}, tnames = {}; all.forEach(function (p) { tw[p[0]] = p[1].series; tnames[p[0]] = p[1].name; });
    var r = HoldIndex.twinReplay(last.ctx.txns, last.ctx.navs, tw, last.ctx.asOf);
    kpis('planKpis', [['Your funds today', inr(r.actual)], ['Same decisions in the twin plans', inr(r.twin)], ['What the plan choice cost', sgn(-r.diff), r.diff > 0.5 ? 'neg' : 'pos'], ['Yearly return: yours / twin', pc1(r.actualXirr) + ' / ' + pc1(r.twinXirr), '', r.yearlyGap == null ? '' : 'a gap of ' + (r.yearlyGap * 100).toFixed(2) + ' points a year']]);
    $('planRows').innerHTML = r.perFund.map(function (x) { return '<tr><td>' + nm(x.fund) + (x.hasTwin ? '<div class="sub">twin: ' + esc(tnames[x.fund]) + '</div>' : '<div class="sub">no twin</div>') + '</td><td class="n">' + inr(x.actual) + '</td><td class="n">' + inr(x.twin) + '</td><td class="n ' + cls(-x.diff) + '">' + sgn(-x.diff) + '</td></tr>'; }).join('');
    $('planOut').style.display = 'block';
  }).catch(function (e) { fail('errPlan', e.message); }).then(function () { busy('loadPlan', false); });
};

// ---------- decision labs (one fund) ----------
mountSearch('q5', 'q5Btn', 'q5Out', function (c) { $('lFund').value = c; $('lTwin').value = ''; });
function runLabs(f, twin, isSample) {
  var hor = +$('lHor').value || 3, liq = $('lLiq').value === '' ? 6.5 : +$('lLiq').value, fd = $('lFd').value === '' ? 7 : +$('lFd').value;
  lastLab = { name: f.name, isSample: isSample, stp: HoldIndex.stpLab(f.series, { liquidPct: liq, horizonMonths: 12 * hor }), sd: HoldIndex.sipDates(f.series), fd: HoldIndex.fdLine(f.series, { fdPct: fd }), rd: twin ? { twinName: twin.name, r: HoldIndex.sinceLaunch(f.series, twin.series) } : null, hor: hor, liq: liq };
  renderLabs(); $('labRep').scrollIntoView({ behavior: 'smooth' });
}
function renderLabs() {
  var m = lastLab; $('labRep').style.display = 'block';
  $('stpLead').textContent = m.name + ': ₹1,00,000 on the first day of every month from ' + (m.stp.from ? dmy(m.stp.from) : '–') + ' to ' + (m.stp.lastStart ? dmy(m.stp.lastStart) : '–') + ', put in at once or moved across from a liquid fund earning ' + m.liq + '% a year, each valued ' + m.hor + ' year' + (m.hor > 1 ? 's' : '') + ' later.';
  $('stpRows').innerHTML = m.stp.results.map(function (x) { var a = x.all, f = x.afterFall; return a.n ? '<tr><td>' + x.months + ' months</td><td class="n">' + a.n + '</td><td class="n">' + (a.lumpAheadShare * 100).toFixed(0) + '%</td><td class="n ' + cls(a.median) + '">' + pp(a.median) + '</td><td class="n">' + pp(a.worst, 0) + ' / ' + pp(a.best, 0) + '</td><td class="n">' + (f.n ? (f.lumpAheadShare * 100).toFixed(0) + '% <span class="sub">of ' + f.n + '</span>' : '–') + '</td></tr>' : '<tr><td>' + x.months + ' months</td><td class="n sub" colspan="5">record too short</td></tr>'; }).join('');
  var sd = m.sd;
  $('sdLead').textContent = 'A ₹10,000 monthly SIP in ' + m.name + ' from ' + dmy(sd.from) + ' to ' + dmy(sd.asOf) + ', placed on each day of the month from 1 to 28.';
  kpis('sdKpis', [['Best day over the whole record', String(sd.bestDay)], ['Worst day', String(sd.worstDay)], ['Gap between them, whole record', sd.fullSpreadPct.toFixed(2) + '%', '', 'of the final value'], ['Middle gap between best and worst day in a 5-year window', sd.medianSpreadPct == null ? '–' : sd.medianSpreadPct.toFixed(2) + '%', '', sd.windows + ' windows tested']]);
  drawSd();
  var fd = m.fd;
  $('fdLead').textContent = fd.yearsToTarget ? m.name + ': held for ' + fd.yearsToTarget + ' year' + (fd.yearsToTarget > 1 ? 's' : '') + ' or more, at least 95% of past start dates beat a ' + fd.fdPct + '% fixed deposit.' : m.name + ': no holding period in this record beat a ' + fd.fdPct + '% fixed deposit from at least 95% of start dates.';
  $('fdRows').innerHTML = fd.rows.map(function (x) { var lab = x.years === 1 ? '1 year' : x.years + ' years'; return x.n ? '<tr><td>' + lab + '</td><td class="n">' + x.n + '</td><td class="n ' + (x.beatShare < 0.95 ? 'neg' : 'pos') + '">' + (x.beatShare * 100).toFixed(0) + '%</td><td class="n ' + cls(x.medianExcess) + '">' + pp(x.medianExcess * 100) + '</td><td class="n ' + cls(x.worst) + '">' + pc1(x.worst) + '</td></tr>' : '<tr><td>' + lab + '</td><td class="n sub" colspan="4">record too short</td></tr>'; }).join('');
  if (m.rd) {
    var r = m.rd.r;
    $('rdLead').textContent = m.name + ' against ' + m.rd.twinName + ', from ' + dmy(r.from) + ' to ' + dmy(r.asOf) + '.';
    kpis('rdKpis', [['Yearly return: this plan / twin', pc1(r.fundCagr) + ' / ' + pc1(r.refCagr), '', 'a gap of ' + ((r.refCagr - r.fundCagr) * 100).toFixed(2) + ' points a year'], ['₹1,00,000 lump sum: this plan / twin', short(r.lump.fund) + ' / ' + short(r.lump.ref), r.lump.diff < -0.5 ? 'neg' : '', 'cost ' + sgn(r.lump.diff)], ['₹10,000 monthly SIP: this plan / twin', short(r.sip.fund) + ' / ' + short(r.sip.ref), r.sip.diff < -0.5 ? 'neg' : '', 'cost ' + sgn(r.sip.diff)]]);
  } else { $('rdLead').textContent = m.isSample ? 'The sample fund is invented, so it has no Direct twin.' : /direct/i.test(m.name) ? 'This is already a Direct plan. Pick its Regular plan to see what the commission costs.' : 'No Direct twin was found for this fund. Type its scheme code in the “Direct twin” box and run again.'; $('rdKpis').innerHTML = ''; }
}
function drawSd() {
  if (!lastLab || !$('pane-labs').classList.contains('on')) return; var d = lastLab.sd.days;
  chart($('c5'), { x: d.map(function (x) { return x.day; }), noDates: true, zero: false, xTicks: [1, 5, 10, 15, 20, 25, 28].map(function (v) { return [v, String(v)]; }), series: [{ y: d.map(function (x) { return x.value; }), color: '#10243a' }], fmtY: function (v) { return v >= 1e5 ? '₹' + (v / 1e5).toFixed(2) + ' L' : '₹' + Math.round(v / 1e3) + 'K'; }, tip: function (i) { return 'Day ' + d[i].day + ': <b>' + inr(d[i].value) + '</b><br>yearly return ' + pc1(d[i].xirr) + '<br>best in ' + d[i].bestWindows + ' windows'; } });
}
$('labSample').onclick = function () { $('err5').style.display = 'none'; var S = HoldIndexSample; try { runLabs({ name: S.fundA, series: S.navs[S.fundA] }, null, true); } catch (e) { fail('err5', e.message); } };
$('labBtn').onclick = function () {
  var code = $('lFund').value.trim(), tw = $('lTwin').value.trim(); $('err5').style.display = 'none';
  if (!code) { fail('err5', T[L()].pickFund); return; }
  busy('load5', true);
  fetchNav(code).then(function (f) {
    var twin = tw ? fetchNav(tw) : findTwin(f.name).then(function (t) { if (!t) return null; $('lTwin').value = t.code; return fetchNav(t.code); });
    return twin.then(function (t) { runLabs(f, t, false); });
  }).catch(function (e) { fail('err5', e.message); }).then(function () { busy('load5', false); });
};

// ---------- rebalance lab ----------
function runRb(e, d) {
  var r = HoldIndex.rebalanceLab(e.series, d.series, { equityPct: +$('rbW').value || 60, bandPct: +$('rbBand').value || 5 });
  lastRb = r; $('rbOut').style.display = 'block';
  $('rbLead').textContent = '₹1,00,000 split ' + r.settings.equityPct + ':' + (100 - r.settings.equityPct) + ' between ' + e.name + ' and ' + d.name + ', from ' + dmy(r.from) + ' to ' + dmy(r.asOf) + '.';
  var lab = { held: 'Simply held', yearly: 'Rebalanced every year', band: 'Rebalanced at a ' + r.settings.bandPct + '-point band' };
  $('rbRows').innerHTML = [r.held, r.yearly, r.band].map(function (x) { return '<tr><td>' + lab[x.mode] + '</td><td class="n">' + x.rebalances + '</td><td class="n">' + inr(x.value) + '</td><td class="n">' + pc1(x.cagr) + '</td><td class="n neg">−' + x.worstFallPct.toFixed(1) + '%</td><td class="n">' + x.endEquityPct.toFixed(0) + '%</td><td class="n">' + ixs(x.index) + '</td></tr>'; }).join('');
  drawRb();
}
function drawRb() {
  if (!lastRb || !$('pane-labs').classList.contains('on')) return; var r = lastRb, xs = r.held.series.map(function (p) { return p[0]; }), at = function (ser) { return xs.map(function (t, i) { return ser[Math.min(i, ser.length - 1)][1]; }); };
  var a = at(r.held.series), b = at(r.yearly.series), c = at(r.band.series);
  chart($('c6'), { x: xs, series: [{ y: a, color: '#10243a' }, { y: b, color: '#0b7a4b' }, { y: c, color: '#b8860b' }], fmtY: short, tip: function (i) { return dmyT(xs[i]) + '<br>Held <b>' + inr(a[i]) + '</b><br>Yearly <b>' + inr(b[i]) + '</b><br>Band <b>' + inr(c[i]) + '</b>'; } });
}
$('rbSample').onclick = function () { $('err6').style.display = 'none'; var S = HoldIndexSample; try { runRb({ name: S.fundA, series: S.navs[S.fundA] }, { name: S.fundB, series: S.navs[S.fundB] }); } catch (e) { fail('err6', e.message); } };
$('rbBtn').onclick = function () {
  var a = $('rbEq').value.trim(), b = $('rbDebt').value.trim(); $('err6').style.display = 'none';
  if (!a || !b) { fail('err6', 'Enter both scheme codes.'); return; }
  busy('load6', true);
  Promise.all([fetchNav(a), fetchNav(b)]).then(function (r) { runRb(r[0], r[1]); }).catch(function (e) { fail('err6', e.message); }).then(function () { busy('load6', false); });
};

// ---------- winner-chase lab ----------
function runCh(list) {
  var r = HoldIndex.chaseLab(list); $('chOut').style.display = 'block';
  $('chLead').textContent = '₹1,00,000 from ' + dmy(r.from) + ' to ' + dmy(r.asOf) + ' (' + r.years.toFixed(1) + ' years), across ' + list.length + ' funds.';
  var w = r.chaseWinner, l = r.chaseLoser, n = r.held.length;
  kpis('chKpis', [['Chasing last year\'s winner', inr(w.value), '', pc1(w.cagr) + ' a year · ' + w.switches + ' switches'], ['Its place among simply holding each fund', w.rank + ' of ' + (n + 1)], ['Against holding all equally: index', ixs(w.index)], ['Chasing last year\'s loser instead', inr(l.value), '', pc1(l.cagr) + ' a year · index ' + l.index.toFixed(0)]]);
  $('chHeld').innerHTML = r.held.map(function (h) { return '<tr><td>' + esc(h.name) + '</td><td class="n">' + inr(h.value) + '</td><td class="n">' + pc1(h.cagr) + '</td></tr>'; }).join('') + '<tr><td><b>All held in equal parts</b></td><td class="n"><b>' + inr(r.equalHeld) + '</b></td><td class="n"></td></tr>';
  $('chPicks').innerHTML = w.picks.map(function (p) { return '<tr><td>' + dmy(p.date) + '</td><td>' + esc(p.fund) + '</td><td class="n">' + pp(p.trailingPct) + '</td><td class="n ' + cls(p.periodPct) + '">' + pp(p.periodPct) + '</td></tr>'; }).join('');
}
$('chSample').onclick = function () { $('err7').style.display = 'none'; var S = HoldIndexSample; try { runCh([{ name: S.fundA, series: S.navs[S.fundA] }, { name: S.fundB, series: S.navs[S.fundB] }]); } catch (e) { fail('err7', e.message); } };
$('chBtn').onclick = function () {
  var codes = $('chList').value.split(/[,\s]+/).filter(Boolean); $('err7').style.display = 'none';
  if (codes.length < 2 || codes.length > 6) { fail('err7', 'Enter two to six scheme codes.'); return; }
  busy('load7', true);
  Promise.all(codes.map(fetchNav)).then(function (r) { runCh(r); }).catch(function (e) { fail('err7', e.message); }).then(function () { busy('load7', false); });
};

// ---------- the lock-in experiment and the gap through time ----------
var lockLoaded = false;
function loadLock() {
  if (lockLoaded) return; lockLoaded = true;
  fetch('data/categories.json?v=' + Date.now()).then(function (r) { if (!r.ok) throw new Error('none'); return r.json(); }).then(function (d) {
    gapData = d;
    var L = HoldIndex.lockInStudy(d), g = function (v) { return v == null ? '–' : '<span class="' + (v < -0.0005 ? 'neg' : v > 0.0005 ? 'pos' : '') + '">' + (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v * 100).toFixed(1) + '%</span>'; };
    var h = '<div class="kpis"><div class="kpi"><small>ELSS investor gap, a year</small><b>' + g(L.locked.gap) + '</b><small>' + esc(L.locked.from + ' to ' + L.locked.to) + '</small></div><div class="kpi"><small>Middle gap of ' + L.peersTotal + ' open equity categories</small><b>' + g(L.peerMedianGap) + '</b></div><div class="kpi"><small>What the lock-in was worth, a year</small><b>' + g(L.lockInAdvantage) + '</b><small>ELSS gap minus the middle open gap</small></div><div class="kpi"><small>Open categories with a worse gap than ELSS</small><b>' + L.peersBelow + ' of ' + L.peersTotal + '</b></div></div>';
    h += '<div class="tw" style="margin-top:12px"><table class="wide"><thead><tr><th>Category</th><th class="n">Investor gap, a year</th><th class="n">Last 3 years</th></tr></thead><tbody><tr><td><b>ELSS (locked for 3 years)</b></td><td class="n"><b>' + g(L.locked.gap) + '</b></td><td class="n">' + g(L.locked.recentGap) + '</td></tr>' + L.peers.map(function (p) { return '<tr><td>' + esc(p.category) + '</td><td class="n">' + g(p.gap) + '</td><td class="n">' + g(p.recentGap) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '<p class="note" style="margin-bottom:0">From SEBI\'s monthly figures. ELSS money also arrives mostly in January to March for tax reasons, so the calendar shapes its timing as well as the lock-in. This describes what happened; it is not advice to choose any category.</p>';
    $('lockBox').innerHTML = h;
    var names = Object.keys(d.categories).filter(function (n) { return !HoldIndex.GAP_EXCLUDED[n]; }).sort();
    $('gtCat').innerHTML = names.map(function (n) { return '<option' + (n === 'Mid Cap' ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('');
    runGt();
  }).catch(function () { lockLoaded = false; $('lockBox').innerHTML = '<p class="note">' + esc(T[L()].gNone) + '</p>'; });
}
function runGt() {
  if (!gapData) return; lastGt = HoldIndex.gapTimeline(gapData, $('gtCat').value); var p = lastGt.points;
  if (!p.length) { $('gtNote').textContent = 'Too few unbroken months for this category.'; return; }
  var worst = p.reduce(function (a, b) { return b.gap != null && (a == null || b.gap < a.gap) ? b : a; }, null), now = p[p.length - 1];
  $('gtNote').textContent = 'Latest 12 months to ' + now.month + ': funds ' + pc1(now.categoryReturn) + ', investors ' + pc1(now.investorReturn) + ', gap ' + pp(now.gap * 100) + '. Widest gap: ' + pp(worst.gap * 100) + ' in the 12 months to ' + worst.month + '.';
  drawGt();
}
function drawGt() {
  if (!lastGt || !lastGt.points.length || !$('pane-india').classList.contains('on')) return; var p = lastGt.points.filter(function (x) { return x.gap != null; });
  var xs = p.map(function (x) { var a = x.month.split('-'); return Date.UTC(+a[0], +a[1] - 1, 15); });
  chart($('c7'), { x: xs, series: [{ y: p.map(function (x) { return x.gap * 100; }), color: '#b3261e' }], fmtY: function (v) { return v.toFixed(1) + '%'; }, tip: function (i) { return '12 months to ' + p[i].month + '<br>gap <b>' + pp(p[i].gap * 100) + '</b><br>funds ' + pc1(p[i].categoryReturn) + ' · investors ' + pc1(p[i].investorReturn); } });
}
$('gtCat').onchange = runGt;

// ---------- links to any test, and an embeddable crash test ----------
function setHash(pane, params) { var q = params ? '?' + Object.keys(params).filter(function (k) { return params[k] !== '' && params[k] != null; }).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&') : ''; try { history.replaceState(null, '', '#' + pane + q); } catch (e) {} }
function copyLink(msgId, pane, params) {
  setHash(pane, params); var url = location.href, m = $(msgId);
  m.innerHTML = 'Link to this test: <a href="' + esc(url) + '">' + esc(url) + '</a>'; m.style.display = 'block';
  try { navigator.clipboard.writeText(url).then(function () { m.innerHTML = 'Copied: <a href="' + esc(url) + '">' + esc(url) + '</a>'; }); } catch (e) {}
}
$('crashLink').onclick = function () { if (!$('cFund').value.trim()) { fail('err2', T[L()].pickFund); return; } copyLink('linkMsg2', 'crash', { fund: $('cFund').value.trim(), fall: $('cFall').value, sw: $('cSwitch').value.trim(), cmp: $('cCompare').value.replace(/\s+/g, '') }); };
$('moreLink').onclick = function () { if (!$('mFund').value.trim()) { fail('err3', T[L()].pickFund); return; } copyLink('linkMsg3', 'more', { fund: $('mFund').value.trim(), ref: $('mRef').value.trim() }); };
$('labLink').onclick = function () { if (!$('lFund').value.trim()) { fail('err5', T[L()].pickFund); return; } copyLink('linkMsg5', 'labs', { fund: $('lFund').value.trim(), twin: $('lTwin').value.trim(), fd: $('lFd').value, liq: $('lLiq').value, hor: $('lHor').value }); };
$('crashEmbed').onclick = function () {
  var code = $('cFund').value.trim(); if (!code) { fail('err2', T[L()].pickFund); return; }
  var src = location.origin + location.pathname.replace(/[^\/]*$/, '') + 'embed.html?fund=' + encodeURIComponent(code) + '&fall=' + encodeURIComponent($('cFall').value);
  $('embedCode').value = '<iframe src="' + src + '" width="100%" height="380" style="border:0;max-width:640px" loading="lazy" title="HoldIndex crash test"></iframe>';
  $('embedBox').style.display = 'block'; $('embedCode').select();
};
function openFromHash() {
  var h = location.hash.replace(/^#/, ''); if (!h) return;
  var pane = h.split('?')[0], q = {}; (h.split('?')[1] || '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[p[0]] = decodeURIComponent(p[1] || ''); });
  var tab = document.querySelector('.tab[data-pane="' + pane + '"]'); if (!tab) return; tab.click();
  if (pane === 'crash' && q.fund) { $('cFund').value = q.fund; if (q.fall) $('cFall').value = q.fall; if (q.sw) $('cSwitch').value = q.sw; if (q.cmp) $('cCompare').value = q.cmp.replace(/,/g, ', '); $('crashBtn').click(); }
  if (pane === 'more' && q.fund) { $('mFund').value = q.fund; if (q.ref) $('mRef').value = q.ref; $('moreBtn').click(); }
  if (pane === 'labs' && q.fund) { $('lFund').value = q.fund; if (q.twin) $('lTwin').value = q.twin; if (q.fd) $('lFd').value = q.fd; if (q.liq) $('lLiq').value = q.liq; if (q.hor) $('lHor').value = q.hor; $('labBtn').click(); }
}

// ---------- start ----------
try { rows = JSON.parse(load('hi_rows') || '[]') || []; } catch (e) { rows = []; }
if (!rows.length) rows = [{ date: '', type: 'sip', fund: '', amount: '', toFund: '' }];
var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { drawMoney(); drawCrash(); drawSim(); drawSd(); drawRb(); drawGt(); }, 150); });
drawRows();
openFromHash();
})();
