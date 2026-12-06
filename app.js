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
  cTitle: 'Crash test: ', cSample: 'Sample Equity Fund (invented prices)', cFrom: 'Price record from {a} to {b}', cFalls: 'Falls of {p}% or more', cSell: 'Sold and came back after {m} months: Hold Index', cLost: 'cost money in {a} of {b} falls', cSip: 'SIP stopped for 12 months: Hold Index', cNone: 'This fund has had no fall of {p}% or more in its record. Try a smaller percentage.', notYet: 'still below its old peak', days: 'days', deeper: 'fell a further {p}% after that day', ahead: 'came out ahead', idx: 'index' },
 te: { labels: { switch: 'ఫండ్ మార్చారు', switch_fall: 'పతనం తర్వాత అమ్మారు', roundtrip: 'అమ్మి తిరిగి కొన్నారు', roundtrip_fall: 'పతనం తర్వాత అమ్మారు', withdrawal: 'డబ్బు తీసుకున్నారు', sip_stop: 'SIP ఆపారు', sip_stop_fall: 'పతనం తర్వాత SIP ఆపారు', strong_run: 'బాగా పెరిగిన తర్వాత కొన్నారు' },
  types: { sip: 'SIP', buy: 'కొనుగోలు', sell: 'అమ్మకం', switch: 'స్విచ్' },
  sw: 'దీనికి స్విచ్:', back: 'తిరిగి కొన్న తేదీ', daysOut: 'రోజులు మార్కెట్ బయట', inst: 'వాయిదాలు తప్పాయి', notResumed: 'SIP తిరిగి మొదలు కాలేదు; మొదటి 12 నెలలకు ధర కట్టారు', outBill: 'బిల్లులో కలపలేదు', flagOnly: 'గుర్తు మాత్రమే: ఫండ్ పెరుగుదల', overYear: 'అంతకు ముందు సంవత్సరంలో',
  kBill: 'ప్రవర్తన బిల్లు', kValue: 'నేటి ఫండ్ విలువ', kHold: 'ధర కట్టిన ప్రతి నిర్ణయాన్ని అలాగే వదిలేస్తే విలువ', kPaid: 'పెట్టిన డబ్బు', kOut: 'తీసుకున్న డబ్బు', kX: 'మీ సొంత వార్షిక రాబడి', kHX: 'అలాగే ఉంచితే వార్షిక రాబడి', kExtra: 'SIP ద్వారా అదనంగా పెట్టి ఉండేవారు', kN: 'ధర కట్టిన నిర్ణయాలు',
  capGood: 'మీ నిర్ణయాలు హోల్డింగ్‌తో సమానం లేదా మెరుగు.', capMid: 'హోల్డింగ్ ఇచ్చే దానిలో కొంత భాగం మీ నిర్ణయాల వల్ల తగ్గింది.', capBad: 'హోల్డింగ్ ఇచ్చే దానిలో సగం కంటే తక్కువ మీ నిర్ణయాల వల్ల మిగిలింది.', capNone: 'ధర కట్టే నిర్ణయాలు లేవు. మీరు అలాగే ఉంచారు.',
  freq: 'తరచూ మార్పులు: సంవత్సరానికి {n} స్విచ్‌లు మరియు అమ్మి-కొనడాలు.', sampleTitle: 'నమూనా రిపోర్ట్ (కల్పిత ధరలు, కల్పిత పెట్టుబడిదారు), విలువ కట్టిన తేదీ ', yourTitle: 'మీ రిపోర్ట్, విలువ కట్టిన తేదీ ',
  wOver: 'ఈ చరిత్రలో కొన్నదానికంటే ఎక్కువ యూనిట్లు అమ్మినట్లు ఉంది: {f}. చరిత్ర అసంపూర్ణంగా ఉంది; సరైన ఫలితం కోసం ముందు కొనుగోళ్లు చేర్చండి.', wIdcw: 'పేఅవుట్ (IDCW / డివిడెండ్) ప్లాన్: {f}. ప్రతి పేఅవుట్‌కు దీని NAV తగ్గుతుంది, కాబట్టి హోల్డింగ్ విలువ తక్కువగా లెక్కించబడుతుంది. గ్రోత్ ప్లాన్‌లకు ధర సరిగ్గా ఉంటుంది.',
  qNone: 'ఫండ్ దొరకలేదు.', qErr: 'శోధన అందుబాటులో లేదు. ఇంటర్నెట్ సరిచూడండి.', noNav: 'ఈ స్కీమ్ కోడ్‌కు ధరల చరిత్ర లోడ్ కాలేదు: ', netErr: '. కోడ్ మరియు ఇంటర్నెట్ సరిచూడండి.', none: 'చూపడానికి నిర్ణయాలు లేవు.',
  noRows: 'ముందు కనీసం ఒక లావాదేవీ చేర్చండి.', badRow: 'వరుస {n} అసంపూర్ణం: తేదీ, ఫండ్, మొత్తం కావాలి.', pickFund: 'ముందు ఫండ్ స్కీమ్ కోడ్ ఇవ్వండి, లేదా సెర్చ్ వాడండి.',
  showPath: 'దీని మార్గం చూపు', hidePath: 'మార్గం దాచు', p3: '3 నెలల తర్వాత', p1: '1 సంవత్సరం తర్వాత', p3y: '3 సంవత్సరాల తర్వాత', pNow: 'నేడు', pAhead: 'ముందున్న నెలలు', pWorst: 'అత్యల్ప స్థాయి', pBest: 'అత్యధిక స్థాయి', tooSoon: 'ఇంకా సమయం కాలేదు',
  actual: 'నిజంగా', hold: 'అలాగే వదిలేస్తే', gap: 'తేడా',
  cTitle: 'క్రాష్ టెస్ట్: ', cSample: 'నమూనా ఈక్విటీ ఫండ్ (కల్పిత ధరలు)', cFrom: 'ధరల రికార్డు {a} నుంచి {b} వరకు', cFalls: '{p}% లేదా అంతకంటే ఎక్కువ పతనాలు', cSell: 'అమ్మి {m} నెలల తర్వాత తిరిగి వస్తే: హోల్డ్ ఇండెక్స్', cLost: '{b} పతనాల్లో {a} సార్లు డబ్బు తగ్గింది', cSip: 'SIP 12 నెలలు ఆపితే: హోల్డ్ ఇండెక్స్', cNone: 'ఈ ఫండ్ రికార్డులో {p}% లేదా అంతకంటే ఎక్కువ పతనం లేదు. చిన్న శాతం ప్రయత్నించండి.', notYet: 'ఇంకా పాత గరిష్ఠం కంటే కింద ఉంది', days: 'రోజులు', deeper: 'ఆ రోజు తర్వాత మరో {p}% పడింది', ahead: 'లాభంగా ముగిసింది', idx: 'ఇండెక్స్' }
};
var L = function () { return document.body.getAttribute('lang') || 'en'; };
var last = null, lastCrash = null, navCache = {}, focusBox = null, open = {};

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

// ---------- language ----------
function setLang(l) {
  document.body.setAttribute('lang', l); document.documentElement.setAttribute('lang', l);
  document.querySelectorAll('[data-en]').forEach(function (el) { var t = el.getAttribute('data-' + l); if (t !== null) el.textContent = t; });
  document.querySelectorAll('[data-en-ph]').forEach(function (el) { el.placeholder = el.getAttribute('data-' + l + '-ph') || el.placeholder; });
  store('lang', l);
  $('langBtn').textContent = (l === 'en') ? 'తెలుగు' : 'English';
  drawRows(); if (last) render(); if (lastCrash) renderCrash();
}
$('langBtn').onclick = function () { setLang(L() === 'en' ? 'te' : 'en'); };

// ---------- tabs ----------
document.querySelectorAll('.tab').forEach(function (b) {
  b.onclick = function () {
    document.querySelectorAll('.tab').forEach(function (x) { x.classList.toggle('on', x === b); });
    document.querySelectorAll('.pane').forEach(function (p) { p.classList.toggle('on', p.id === 'pane-' + b.getAttribute('data-pane')); });
    if (last) drawMoney(); if (lastCrash) drawCrash();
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
function fetchNav(code) {
  if (navCache[code]) return Promise.resolve(navCache[code]);
  return fetch('https://api.mfapi.in/mf/' + encodeURIComponent(code)).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); }).then(function (j) {
    if (!j || !j.data || !j.data.length) throw new Error('empty');
    return (navCache[code] = { name: (j.meta && j.meta.scheme_name) || code, series: j.data.map(function (x) { return [x.date, parseFloat(x.nav)]; }) });
  }).catch(function () { throw new Error(T[L()].noNav + code + T[L()].netErr); });
}
function fail(id, msg) { var e = $(id); e.textContent = msg; e.style.display = 'block'; }
function busy(id, on) { $(id).style.display = on ? 'block' : 'none'; }
function rules() { return { fallPct: +$('rFall').value || 10, buybackDays: +$('rBack').value || 365, sipGapDays: +$('rGap').value || 75, strongRunPct: +$('rRun').value || 25 }; }

// ---------- my decisions: run ----------
$('sampleBtn').onclick = function () {
  $('err1').style.display = 'none';
  try { var S = HoldIndexSample; show(HoldIndex.analyse(S.txns, S.navs, S.asOf, rules()), null, true); } catch (e) { fail('err1', e.message); }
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
    show(HoldIndex.analyse(rows, navs, latest, rules()), names, false);
  }).catch(function (e) { fail('err1', e.message); }).then(function () { busy('load1', false); });
};
function show(result, names, isSample) { last = { result: result, names: names, isSample: isSample }; open = {}; render(); $('report').scrollIntoView({ behavior: 'smooth' }); }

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
    [t.kX, pc(x), ''], [t.kHX, pc(hx), ''], [t.kPaid, inr(r.totals.paidIn), ''], [t.kOut, inr(r.totals.takenOut), ''], [t.kN, String(n), '']];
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
    var diff = d.priced ? '<span class="' + cls(d.diff) + '">' + sgn(d.diff) + '</span>' :
      (d.kind === 'withdrawal' ? '<span class="sub">' + esc(t.outBill) + '</span>' : '<span class="sub">' + esc(t.flagOnly) + ' ' + d.runPct.toFixed(1) + '% ' + esc(t.overYear) + '</span>');
    var tog = d.path ? '<div class="noprint" style="margin-top:6px"><button class="btn alt sm" data-path="' + i + '">' + esc(open[i] ? t.hidePath : t.showPath) + '</button></div>' : '';
    return '<tr><td>' + dmy(d.date) + '</td><td><span class="' + c + '">' + esc(t.labels[d.label]) + '</span><div class="sub">' + sub + '</div>' + tog + '</td><td class="n">' + inr(d.amount) + '</td><td class="n">' + inr(d.leftAlone) + '</td><td class="n">' + inr(d.have) + '</td><td class="n" style="white-space:normal">' + diff + '</td></tr>' +
      (d.path && open[i] ? '<tr><td colspan="6" style="padding-top:0">' + pathBox(d, t) + '</td></tr>' : '');
  }).join('') : '<tr><td colspan="6">' + esc(t.none) + '</td></tr>';
  var tbl = function (id, arr, lab) { $(id).innerHTML = arr.length ? arr.map(function (h) { return '<tr><td>' + lab(h) + '</td><td class="n">' + h.count + '</td><td class="n ' + cls(h.diff) + '">' + sgn(h.diff) + '</td></tr>'; }).join('') : '<tr><td colspan="3">' + esc(t.none) + '</td></tr>'; };
  tbl('habits', r.habits, function (h) { return esc(t.labels[h.label]); });
  tbl('byFund', r.byFund, function (h) { return nm(h.fund); });
  tbl('byYear', r.byYear, function (h) { return esc(h.year); });
}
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
function runCrash(series, name) {
  var c = HoldIndex.crashTest(series, { fallPct: +$('cFall').value, lump: +$('cLump').value || 100000, sip: +$('cSip').value || 10000 });
  lastCrash = { c: c, name: name, s: HoldIndex.prepNavs({ f: series }).f }; renderCrash(); $('crashRep').scrollIntoView({ behavior: 'smooth' });
}
$('crashSample').onclick = function () { $('err2').style.display = 'none'; runCrash(HoldIndexSample.navs[HoldIndexSample.fundA], null); };
$('crashBtn').onclick = function () {
  var code = $('cFund').value.trim(); $('err2').style.display = 'none';
  if (!code) { fail('err2', T[L()].pickFund); return; }
  busy('load2', true);
  fetchNav(code).then(function (x) { runCrash(x.series, x.name); }).catch(function (e) { fail('err2', e.message); }).then(function () { busy('load2', false); });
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
  $('crashKpis').innerHTML = k.map(function (a) { return '<div class="kpi"><small>' + esc(a[0]) + '</small><b class="' + a[2] + '">' + a[1] + '</b><small>' + esc(a[3] || '') + '</small></div>'; }).join('');
  var w = $('crashWarn'), ws = [];
  if (!c.episodes.length) ws.push(t.cNone.replace('{p}', p));
  if (lastCrash.name && /idcw|dividend|payout|bonus/i.test(lastCrash.name)) ws.push(t.wIdcw.replace('{f}', lastCrash.name));
  if (ws.length) { w.style.display = 'block'; w.innerHTML = ws.map(esc).join('<br><br>'); } else w.style.display = 'none';
  drawCrash();
  var cell = function (x) { return !x || x.diff == null ? '<td class="n sub">' + esc(t.tooSoon) + '</td>' : '<td class="n"><span class="' + cls(x.diff) + '">' + sgn(x.diff) + '</span><div class="sub">' + esc(t.idx) + ' ' + x.index.toFixed(0) + '</div></td>'; };
  $('crashRows').innerHTML = c.episodes.map(function (e) {
    return '<tr><td>' + dmy(e.panicDate) + '<div class="sub">' + esc(t.deeper.replace('{p}', e.furtherFallPct.toFixed(0))) + '</div></td><td class="n">−' + e.depthPct.toFixed(1) + '%<div class="sub">' + dmy(e.troughDate) + '</div></td><td>' +
      (e.recoveryDate ? dmy(e.recoveryDate) + '<div class="sub">' + e.daysToRecover + ' ' + esc(t.days) + '</div>' : '<span class="sub">' + esc(t.notYet) + '</span>') + '</td>' + cell(e.sell[0]) + cell(e.sell[1]) + cell(e.sip) + '</tr>';
  }).join('');
}
$('crashCsv').onclick = function () {
  if (!lastCrash) return; var R = function (v) { return v == null ? '' : Math.round(v); };
  var out = [['fund', 'peak_date', 'fall_crossed_line', 'deepest_date', 'depth_pct', 'back_at_peak', 'days_to_recover', 'sold_back_6m_diff', 'sold_back_12m_diff', 'sip_stopped_12m_diff']];
  lastCrash.c.episodes.forEach(function (e) { out.push([lastCrash.name || 'Sample (invented)', e.peakDate, e.panicDate, e.troughDate, e.depthPct.toFixed(1), e.recoveryDate || '', e.daysToRecover == null ? '' : e.daysToRecover, R(e.sell[0] && e.sell[0].diff), R(e.sell[1] && e.sell[1].diff), R(e.sip && e.sip.diff)]); });
  download('holdindex-crash-test.csv', out.map(csvLine).join('\n') + '\n');
};

// ---------- start ----------
try { rows = JSON.parse(load('hi_rows') || '[]') || []; } catch (e) { rows = []; }
if (!rows.length) rows = [{ date: '', type: 'sip', fund: '', amount: '', toFund: '' }];
var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { drawMoney(); drawCrash(); }, 150); });
setLang(load('lang') || 'en');
})();
