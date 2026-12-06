/*!
 * HoldIndex engine
 * Prices every mutual fund investor decision against simply holding.
 * Copyright (c) 2026 Dr. Jaideep Rao M. — MIT License
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HoldIndex = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DAY = 86400000;
  var MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

  var DEFAULTS = {
    fallPct: 10,            // NAV below its 1-year high by at least this much => "after a fall"
    strongRunPct: 25,       // fund up at least this much over the previous year => "after a strong run"
    buybackDays: 365,       // a lump-sum purchase within this many days of a sale => "sold and came back"
    sipGapDays: 75,         // gap between SIP instalments longer than this => "SIP stopped"
    freqPerYear: 2,         // switches + round trips per year above this => frequent-switching flag
    maxUnresumedMonths: 12  // a SIP that never restarted is priced for at most this many missed instalments
  };

  // ---------- dates ----------
  function parseDate(s) {
    if (typeof s === 'number') return s;
    if (s instanceof Date) return Date.UTC(s.getFullYear(), s.getMonth(), s.getDate());
    s = String(s).trim();
    var m;
    if ((m = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/.exec(s))) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
    if ((m = /^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/.exec(s))) return Date.UTC(+m[3], +m[2] - 1, +m[1]);
    if ((m = /^(\d{1,2})[-\/ ]([A-Za-z]{3})[A-Za-z]*[-\/ ](\d{4})$/.exec(s))) {
      var mo = MONTHS[m[2].toLowerCase()];
      if (mo !== undefined) return Date.UTC(+m[3], mo, +m[1]);
    }
    throw new Error('Date not understood: "' + s + '". Use YYYY-MM-DD or DD-MM-YYYY.');
  }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function addMonths(t, k) {
    var d = new Date(t), day = d.getUTCDate();
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + k;
    var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return Date.UTC(y, m, Math.min(day, last));
  }

  // ---------- NAV series ----------
  // navs: { fundKey: [[dateOrMs, nav], ...] }  (any order)
  function prepNavs(navs) {
    var out = {};
    Object.keys(navs).forEach(function (k) {
      var arr = navs[k].map(function (r) { return [parseDate(r[0]), +r[1]]; })
        .filter(function (r) { return isFinite(r[1]) && r[1] > 0; })
        .sort(function (a, b) { return a[0] - b[0]; });
      out[k] = arr;
    });
    return out;
  }
  // last NAV on or before t; if t is before the series starts, the first NAV
  function navOn(series, t) {
    if (!series || !series.length) return null;
    var lo = 0, hi = series.length - 1;
    if (t < series[0][0]) return series[0][1];
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (series[mid][0] <= t) lo = mid; else hi = mid - 1;
    }
    return series[lo][1];
  }
  function maxNavBetween(series, t0, t1) {
    var mx = 0;
    for (var i = 0; i < series.length; i++) {
      if (series[i][0] < t0) continue;
      if (series[i][0] > t1) break;
      if (series[i][1] > mx) mx = series[i][1];
    }
    return mx || navOn(series, t1);
  }

  // ---------- XIRR ----------
  function xirr(flows) { // flows: [[t, amount]]  negative = money paid in
    if (!flows.length) return null;
    var t0 = flows[0][0], pos = false, neg = false;
    flows.forEach(function (f) { if (f[1] > 0) pos = true; if (f[1] < 0) neg = true; });
    if (!pos || !neg) return null;
    function npv(r) {
      var s = 0;
      for (var i = 0; i < flows.length; i++) s += flows[i][1] / Math.pow(1 + r, (flows[i][0] - t0) / (365 * DAY));
      return s;
    }
    var lo = -0.99, hi = 10, flo = npv(lo), fhi = npv(hi);
    if (flo * fhi > 0) return null;
    for (var i = 0; i < 200; i++) {
      var mid = (lo + hi) / 2, fm = npv(mid);
      if (flo * fm <= 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
      if (hi - lo < 1e-9) break;
    }
    return (lo + hi) / 2;
  }

  // ---------- transactions ----------
  var TYPE_MAP = {
    sip: 'sip', 'systematic investment': 'sip', 'sip purchase': 'sip',
    buy: 'buy', purchase: 'buy', lumpsum: 'buy', 'lump sum': 'buy', 'lump-sum': 'buy', 'additional purchase': 'buy',
    sell: 'sell', sale: 'sell', redemption: 'sell', redeem: 'sell', withdrawal: 'sell',
    switch: 'switch', 'switch out': 'switch'
  };
  function normaliseTxns(txns) {
    return txns.map(function (x, i) {
      var type = TYPE_MAP[String(x.type || '').trim().toLowerCase()];
      if (!type) throw new Error('Row ' + (i + 1) + ': type "' + x.type + '" not understood. Use SIP, BUY, SELL or SWITCH.');
      var amount = +String(x.amount).replace(/[, ₹]/g, '');
      if (!isFinite(amount) || amount <= 0) throw new Error('Row ' + (i + 1) + ': amount must be a positive number.');
      var fund = String(x.fund || '').trim();
      if (!fund) throw new Error('Row ' + (i + 1) + ': fund is missing.');
      var toFund = String(x.toFund || x.to_fund || '').trim();
      if (type === 'switch' && !toFund) throw new Error('Row ' + (i + 1) + ': a SWITCH needs a to_fund.');
      return { t: parseDate(x.date), type: type, fund: fund, amount: amount, toFund: toFund || null, seq: i };
    }).sort(function (a, b) { return a.t - b.t || a.seq - b.seq; });
  }

  function parseCSV(text) {
    var lines = String(text).replace(/^﻿/, '').split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (lines.length < 2) throw new Error('The file has no transaction rows.');
    function split(line) {
      var out = [], cur = '', q = false;
      for (var i = 0; i < line.length; i++) {
        var c = line[i];
        if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
        else if (c === '"') q = true;
        else if (c === ',') { out.push(cur); cur = ''; }
        else cur += c;
      }
      out.push(cur);
      return out.map(function (s) { return s.trim(); });
    }
    var head = split(lines[0]).map(function (h) { return h.toLowerCase().replace(/[^a-z]/g, ''); });
    function col(names) { for (var i = 0; i < names.length; i++) { var k = head.indexOf(names[i]); if (k >= 0) return k; } return -1; }
    var cd = col(['date']), ct = col(['type']), cf = col(['fund', 'schemecode', 'scheme']), ca = col(['amount']), cto = col(['tofund', 'toschemecode', 'toscheme']);
    if (cd < 0 || ct < 0 || cf < 0 || ca < 0) throw new Error('The first row must have the columns: date, type, fund, amount, to_fund.');
    return lines.slice(1).map(function (l) {
      var c = split(l);
      return { date: c[cd], type: c[ct], fund: c[cf], amount: c[ca], toFund: cto >= 0 ? c[cto] : '' };
    });
  }

  // ---------- the engine ----------
  function analyse(rawTxns, rawNavs, asOfIn, options) {
    var o = {}; Object.keys(DEFAULTS).forEach(function (k) { o[k] = (options && options[k] != null) ? options[k] : DEFAULTS[k]; });
    var txns = normaliseTxns(rawTxns);
    if (!txns.length) throw new Error('No transactions to analyse.');
    var navs = prepNavs(rawNavs);
    var asOf = parseDate(asOfIn);

    var missing = {};
    txns.forEach(function (x) {
      if (!navs[x.fund] || !navs[x.fund].length) missing[x.fund] = 1;
      if (x.toFund && (!navs[x.toFund] || !navs[x.toFund].length)) missing[x.toFund] = 1;
    });
    if (Object.keys(missing).length) throw new Error('NAV history missing for: ' + Object.keys(missing).join(', '));

    function nav(f, t) { return navOn(navs[f], t); }
    function today(f) { return nav(f, asOf); }
    function afterFall(f, t) {
      var mx = maxNavBetween(navs[f], t - 365 * DAY, t), n = nav(f, t);
      return mx > 0 && (mx - n) / mx * 100 >= o.fallPct;
    }
    function strongRun(f, t) {
      var s = navs[f];
      if (s[0][0] > t - 360 * DAY) return null; // under a year of history before the purchase
      var prev = nav(f, t - 365 * DAY), n = nav(f, t);
      var pct = (n / prev - 1) * 100;
      return pct >= o.strongRunPct ? pct : null;
    }

    // 1. replay the portfolio as it actually happened
    var units = {}, paidIn = 0, takenOut = 0, flows = [];
    txns.forEach(function (x) {
      if (x.t > asOf) return;
      var u = x.amount / nav(x.fund, x.t);
      if (x.type === 'buy' || x.type === 'sip') { units[x.fund] = (units[x.fund] || 0) + u; paidIn += x.amount; flows.push([x.t, -x.amount]); }
      else if (x.type === 'sell') { units[x.fund] = (units[x.fund] || 0) - u; takenOut += x.amount; flows.push([x.t, x.amount]); }
      else { units[x.fund] = (units[x.fund] || 0) - u; units[x.toFund] = (units[x.toFund] || 0) + x.amount / nav(x.toFund, x.t); }
    });
    var value = 0, holdings = [], warnings = [];
    Object.keys(units).forEach(function (f) {
      var v = units[f] * today(f);
      if (v < -1) warnings.push({ code: 'oversold', fund: f }); // more sold than the file shows bought: history is incomplete
      if (Math.abs(v) > 0.5) holdings.push({ fund: f, units: units[f], value: v });
      value += v;
    });
    flows.push([asOf, value]);
    flows.sort(function (a, b) { return a[0] - b[0]; });

    var live = txns.filter(function (x) { return x.t <= asOf; });
    var decisions = [];

    // 2. switches
    live.filter(function (x) { return x.type === 'switch'; }).forEach(function (x) {
      var left = x.amount / nav(x.fund, x.t) * today(x.fund);
      var have = x.amount / nav(x.toFund, x.t) * today(x.toFund);
      decisions.push({ t: x.t, kind: 'switch', label: afterFall(x.fund, x.t) ? 'switch_fall' : 'switch', fund: x.fund, toFund: x.toFund,
        amount: x.amount, leftAlone: left, have: have, inFund: have, diff: have - left, priced: true });
    });

    // 3. sales: matched to later lump-sum purchases (round trips), remainder is money taken out
    var buys = live.filter(function (x) { return x.type === 'buy'; }).map(function (x) { return { x: x, remaining: x.amount }; });
    live.filter(function (x) { return x.type === 'sell'; }).forEach(function (x) {
      var need = x.amount, matched = 0, have = 0, lastBuy = null;
      for (var i = 0; i < buys.length && need > 0.005; i++) {
        var b = buys[i];
        if (b.remaining <= 0.005 || b.x.t <= x.t || b.x.t > x.t + o.buybackDays * DAY) continue;
        var part = Math.min(need, b.remaining);
        b.remaining -= part; need -= part; matched += part; lastBuy = b.x;
        have += part / nav(b.x.fund, b.x.t) * today(b.x.fund);
      }
      var perRupeeLeft = today(x.fund) / nav(x.fund, x.t);
      if (matched > 0.5) {
        var left = matched * perRupeeLeft;
        decisions.push({ t: x.t, kind: 'roundtrip', label: afterFall(x.fund, x.t) ? 'roundtrip_fall' : 'roundtrip', fund: x.fund,
          toFund: lastBuy.fund, backOn: lastBuy.t, amount: matched, leftAlone: left, have: have, inFund: have, diff: have - left, priced: true });
      }
      if (need > 0.5) {
        decisions.push({ t: x.t, kind: 'withdrawal', label: 'withdrawal', fund: x.fund, amount: need,
          leftAlone: need * perRupeeLeft, have: need, inFund: 0, diff: null, priced: false });
      }
    });

    // 4. lump sums after a strong run (flag only) — purchases that were not a buy-back
    buys.forEach(function (b) {
      if (b.remaining < b.x.amount - 0.5) return;
      var pct = strongRun(b.x.fund, b.x.t);
      if (pct != null) decisions.push({ t: b.x.t, kind: 'strong_run', label: 'strong_run', fund: b.x.fund, amount: b.x.amount,
        runPct: pct, leftAlone: null, have: null, inFund: 0, diff: null, priced: false });
    });

    // 5. stopped SIPs
    var sipByFund = {};
    live.filter(function (x) { return x.type === 'sip'; }).forEach(function (x) { (sipByFund[x.fund] = sipByFund[x.fund] || []).push(x); });
    Object.keys(sipByFund).forEach(function (f) {
      var s = sipByFund[f];
      function price(from, until, cap, resumed) {
        var dues = [];
        for (var k = 1; ; k++) {
          var due = addMonths(from.t, k);
          if (due >= until || (cap && dues.length >= cap)) break;
          dues.push(due);
        }
        if (!dues.length) return;
        var left = 0;
        dues.forEach(function (d) { left += from.amount / nav(f, d) * today(f); });
        var cash = dues.length * from.amount;
        decisions.push({ t: dues[0], kind: 'sip_stop', label: afterFall(f, dues[0]) ? 'sip_stop_fall' : 'sip_stop', fund: f,
          amount: cash, instalments: dues.length, resumed: resumed, leftAlone: left, have: cash, inFund: 0, diff: cash - left, priced: true });
      }
      for (var i = 0; i < s.length - 1; i++) {
        if (s[i + 1].t - s[i].t > o.sipGapDays * DAY) price(s[i], s[i + 1].t - 20 * DAY, 0, true);
      }
      var last = s[s.length - 1];
      if (asOf - last.t > o.sipGapDays * DAY) price(last, asOf, o.maxUnresumedMonths, false);
    });

    decisions.sort(function (a, b) { return a.t - b.t; });

    // 6. totals
    var bill = 0, sumLeft = 0, sumHave = 0, extraPaidIn = 0, holdValue = value, moves = 0;
    var habits = {};
    decisions.forEach(function (d) {
      if (d.kind === 'switch' || d.kind === 'roundtrip') moves++;
      if (!d.priced) return;
      bill += d.diff; sumLeft += d.leftAlone; sumHave += d.have;
      holdValue += d.leftAlone - d.inFund;
      if (d.kind === 'sip_stop') extraPaidIn += d.amount;
      var h = habits[d.label] = habits[d.label] || { label: d.label, count: 0, diff: 0 };
      h.count++; h.diff += d.diff;
    });
    var first = live.length ? live[0].t : asOf;
    var years = Math.max((asOf - first) / (365.25 * DAY), 1 / 12);
    var perYear = moves / years;

    return {
      asOf: iso(asOf),
      settings: o,
      holdIndex: sumLeft > 0 ? 100 * sumHave / sumLeft : 100,
      bill: bill,
      totals: {
        paidIn: paidIn, takenOut: takenOut, value: value, xirr: xirr(flows),
        holdValue: holdValue, extraPaidIn: extraPaidIn,
        pricedDecisions: decisions.filter(function (d) { return d.priced; }).length,
        movesPerYear: perYear, frequentSwitching: perYear > o.freqPerYear
      },
      holdings: holdings,
      warnings: warnings,
      habits: Object.keys(habits).map(function (k) { return habits[k]; }).sort(function (a, b) { return a.diff - b.diff; }),
      decisions: decisions.map(function (d) { var c = {}; Object.keys(d).forEach(function (k) { c[k] = d[k]; }); c.date = iso(d.t); if (d.backOn) c.backOnDate = iso(d.backOn); return c; })
    };
  }

  return { analyse: analyse, parseCSV: parseCSV, parseDate: parseDate, iso: iso, addMonths: addMonths, xirr: xirr, navOn: navOn, prepNavs: prepNavs, DEFAULTS: DEFAULTS, version: '0.1.1' };
});
