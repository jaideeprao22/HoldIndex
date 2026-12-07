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
    maxUnresumedMonths: 12, // a SIP that never restarted is priced for at most this many missed instalments
    exitLoadPct: 1,         // exit load charged on units sold within exitLoadDays of purchase (varies by fund)
    exitLoadDays: 365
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

    // A decision is two sets of "legs": what leaving it alone would hold, and what the investor holds instead.
    // A leg is { fund | null (cash), t, amount }. Its value on day T is amount / nav(t) * nav(T), or the cash amount.
    function legsValue(legs, T, fundOnly) {
      var v = 0;
      for (var i = 0; i < legs.length; i++) {
        var g = legs[i];
        if (g.t > T) continue;
        if (g.fund) v += g.amount / nav(g.fund, g.t) * nav(g.fund, T);
        else if (!fundOnly) v += g.amount;
      }
      return v;
    }
    function push(d) {
      if (d.left) { d.leftAlone = legsValue(d.left, asOf); d.have = legsValue(d.haveLegs, asOf); d.inFund = legsValue(d.haveLegs, asOf, true); }
      if (d.priced) d.diff = d.have - d.leftAlone;
      decisions.push(d);
    }

    // 2. switches
    live.filter(function (x) { return x.type === 'switch'; }).forEach(function (x) {
      push({ t: x.t, seq: x.seq, kind: 'switch', label: afterFall(x.fund, x.t) ? 'switch_fall' : 'switch', fund: x.fund, toFund: x.toFund, amount: x.amount, priced: true,
        left: [{ fund: x.fund, t: x.t, amount: x.amount }], haveLegs: [{ fund: x.toFund, t: x.t, amount: x.amount }] });
    });

    // 3. sales: matched to later lump-sum purchases (round trips), remainder is money taken out
    var buys = live.filter(function (x) { return x.type === 'buy'; }).map(function (x) { return { x: x, remaining: x.amount }; });
    live.filter(function (x) { return x.type === 'sell'; }).forEach(function (x) {
      var need = x.amount, matched = 0, lastBuy = null, parts = [];
      for (var i = 0; i < buys.length && need > 0.005; i++) {
        var b = buys[i];
        if (b.remaining <= 0.005 || b.x.t <= x.t || b.x.t > x.t + o.buybackDays * DAY) continue;
        var part = Math.min(need, b.remaining);
        b.remaining -= part; need -= part; matched += part; lastBuy = b.x;
        parts.push({ fund: b.x.fund, t: b.x.t, amount: part });
      }
      if (matched > 0.5) {
        var hl = [{ fund: null, t: x.t, amount: matched }];           // cash while out of the market
        parts.forEach(function (q) { hl.push({ fund: null, t: q.t, amount: -q.amount }); hl.push(q); });
        push({ t: x.t, seq: x.seq, share: matched / x.amount, kind: 'roundtrip', label: afterFall(x.fund, x.t) ? 'roundtrip_fall' : 'roundtrip', fund: x.fund, toFund: lastBuy.fund, backOn: lastBuy.t,
          daysOut: Math.round((lastBuy.t - x.t) / DAY), amount: matched, priced: true, left: [{ fund: x.fund, t: x.t, amount: matched }], haveLegs: hl });
      }
      if (need > 0.5) {
        push({ t: x.t, seq: x.seq, share: need / x.amount, kind: 'withdrawal', label: 'withdrawal', fund: x.fund, amount: need, priced: false, diff: null,
          left: [{ fund: x.fund, t: x.t, amount: need }], haveLegs: [{ fund: null, t: x.t, amount: need }] });
      }
    });

    // 4. lump sums after a strong run (flag only) — purchases that were not a buy-back
    buys.forEach(function (b) {
      if (b.remaining < b.x.amount - 0.5) return;
      var pct = strongRun(b.x.fund, b.x.t);
      if (pct != null) push({ t: b.x.t, kind: 'strong_run', label: 'strong_run', fund: b.x.fund, amount: b.x.amount,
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
        push({ t: dues[0], kind: 'sip_stop', label: afterFall(f, dues[0]) ? 'sip_stop_fall' : 'sip_stop', fund: f,
          amount: dues.length * from.amount, instalments: dues.length, resumed: resumed, priced: true,
          left: dues.map(function (d) { return { fund: f, t: d, amount: from.amount }; }),
          haveLegs: dues.map(function (d) { return { fund: null, t: d, amount: from.amount }; }) });
      }
      for (var i = 0; i < s.length - 1; i++) {
        if (s[i + 1].t - s[i].t > o.sipGapDays * DAY) price(s[i], s[i + 1].t - 20 * DAY, 0, true);
      }
      var last = s[s.length - 1];
      if (asOf - last.t > o.sipGapDays * DAY) price(last, asOf, o.maxUnresumedMonths, false);
    });

    // 5b. tax and exit load paid at each sale or switch (estimate, equity-fund rules, first-in first-out, before cess)
    var fr = {}, taxPaid = 0, loadPaid = 0;
    (function () {
      var lots = {}, usedEx = {};
      function add(f, t, u, c) { (lots[f] = lots[f] || []).push({ t: t, u: u, c: c }); }
      live.forEach(function (x) {
        var n = nav(x.fund, x.t);
        if (x.type === 'buy' || x.type === 'sip') { add(x.fund, x.t, x.amount / n, n); return; }
        var need = x.amount / n, st = 0, lt = 0, loadBase = 0, q = lots[x.fund] || [];
        while (need > 1e-9 && q.length) {
          var lot = q[0], u = Math.min(need, lot.u), g = (n - lot.c) * u;
          if (x.t - lot.t > 365 * DAY) lt += g; else st += g;
          if (x.t - lot.t <= o.exitLoadDays * DAY) loadBase += u * n;
          lot.u -= u; need -= u; if (lot.u <= 1e-9) q.shift();
        }
        var rule = taxRule(x.t), fy = fyOf(x.t), ex = Math.max(rule.exempt - (usedEx[fy] || 0), 0);
        var ltTaxable = Math.max(lt - ex, 0);
        usedEx[fy] = (usedEx[fy] || 0) + Math.min(Math.max(lt, 0), ex);
        var tax = rule.st * Math.max(st, 0) + rule.lt * ltTaxable, load = o.exitLoadPct / 100 * loadBase;
        fr[x.seq] = { tax: tax, load: load, stGain: st, ltGain: lt };
        taxPaid += tax; loadPaid += load;
        if (x.type === 'switch') add(x.toFund, x.t, x.amount / nav(x.toFund, x.t), nav(x.toFund, x.t));
      });
    })();
    decisions.forEach(function (d) {
      var f = d.seq != null && fr[d.seq]; if (!f) return;
      var k = d.share == null ? 1 : d.share;
      d.tax = f.tax * k; d.load = f.load * k;
    });

    decisions.sort(function (a, b) { return a.t - b.t; });

    // 6. the path of every decision through time: was it ahead or behind, and when?
    function diffAt(d, T) { return legsValue(d.haveLegs, T) - legsValue(d.left, T); }
    decisions.forEach(function (d) {
      if (!d.left) return;
      var pts = [], ahead = 0, worst = 0, best = 0, worstT = d.t, bestT = d.t;
      for (var k = 0; ; k++) {
        var T = Math.min(addMonths(d.t, k), asOf), v = diffAt(d, T);
        pts.push([T, v]);
        if (v > 0.5) ahead++;
        if (v < worst) { worst = v; worstT = T; }
        if (v > best) { best = v; bestT = T; }
        if (T >= asOf) break;
      }
      function cp(m) { var T = addMonths(d.t, m); return T <= asOf ? diffAt(d, T) : null; }
      d.path = { points: pts, m3: cp(3), y1: cp(12), y3: cp(36), aheadShare: pts.length > 1 ? ahead / (pts.length - 1) : 0,
        worst: worst, worstDate: iso(worstT), best: best, bestDate: iso(bestT) };
    });

    // 7. portfolio through time: what happened against what leaving every priced decision alone would hold
    var first = live.length ? live[0].t : asOf;
    var series = [];
    (function () {
      var ev = [];
      live.forEach(function (x) {
        var u = x.amount / nav(x.fund, x.t);
        if (x.type === 'buy' || x.type === 'sip') ev.push([x.t, x.fund, u]);
        else if (x.type === 'sell') ev.push([x.t, x.fund, -u]);
        else { ev.push([x.t, x.fund, -u]); ev.push([x.t, x.toFund, x.amount / nav(x.toFund, x.t)]); }
      });
      var un = {}, p = 0, pricedD = decisions.filter(function (d) { return d.priced; });
      for (var k = 0; ; k++) {
        var T = Math.min(addMonths(first, k), asOf);
        while (p < ev.length && ev[p][0] <= T) { un[ev[p][1]] = (un[ev[p][1]] || 0) + ev[p][2]; p++; }
        var act = 0; Object.keys(un).forEach(function (f) { act += un[f] * nav(f, T); });
        var hold = act;
        pricedD.forEach(function (d) { hold += legsValue(d.left, T) - legsValue(d.haveLegs, T, true); });
        series.push({ date: iso(T), t: T, actual: act, hold: hold });
        if (T >= asOf) break;
      }
    })();

    // 8. totals
    var bill = 0, sumLeft = 0, sumHave = 0, extraPaidIn = 0, holdValue = value, moves = 0;
    var habits = {}, byFund = {}, byYear = {};
    decisions.forEach(function (d) {
      if (d.kind === 'switch' || d.kind === 'roundtrip') moves++;
      if (!d.priced) return;
      bill += d.diff; sumLeft += d.leftAlone; sumHave += d.have;
      holdValue += d.leftAlone - d.inFund;
      if (d.kind === 'sip_stop') extraPaidIn += d.amount;
      var h = habits[d.label] = habits[d.label] || { label: d.label, count: 0, diff: 0 };
      h.count++; h.diff += d.diff;
      var bf = byFund[d.fund] = byFund[d.fund] || { fund: d.fund, count: 0, diff: 0 }; bf.count++; bf.diff += d.diff;
      var y = iso(d.t).slice(0, 4), by = byYear[y] = byYear[y] || { year: y, count: 0, diff: 0 }; by.count++; by.diff += d.diff;
    });
    var years = Math.max((asOf - first) / (365.25 * DAY), 1 / 12);
    var perYear = moves / years;
    var holdFlows = flows.slice(0, -1);
    decisions.forEach(function (d) { if (d.kind === 'sip_stop') d.left.forEach(function (g) { holdFlows.push([g.t, -g.amount]); }); });
    holdFlows.push([asOf, holdValue]); holdFlows.sort(function (a, b) { return a[0] - b[0]; });
    function vals(o2) { return Object.keys(o2).map(function (k) { return o2[k]; }); }

    return {
      asOf: iso(asOf),
      settings: o,
      holdIndex: sumLeft > 0 ? 100 * sumHave / sumLeft : 100,
      bill: bill,
      totals: {
        paidIn: paidIn, takenOut: takenOut, value: value, xirr: xirr(flows),
        holdValue: holdValue, holdXirr: xirr(holdFlows), extraPaidIn: extraPaidIn,
        taxPaid: taxPaid, loadPaid: loadPaid,
        typicalSip: (function () { var v = live.filter(function (x) { return x.type === 'sip'; }).map(function (x) { return x.amount; }).sort(function (p, q) { return p - q; }); return v.length ? v[v.length >> 1] : null; })(),
        pricedDecisions: decisions.filter(function (d) { return d.priced; }).length,
        movesPerYear: perYear, frequentSwitching: perYear > o.freqPerYear, years: years
      },
      holdings: holdings,
      warnings: warnings,
      series: series,
      habits: vals(habits).sort(function (a, b) { return a.diff - b.diff; }),
      byFund: vals(byFund).sort(function (a, b) { return a.diff - b.diff; }),
      byYear: vals(byYear).sort(function (a, b) { return a.year < b.year ? -1 : 1; }),
      decisions: decisions.map(function (d) { var c = {}; Object.keys(d).forEach(function (k) { if (k !== 'left' && k !== 'haveLegs') c[k] = d[k]; }); c.date = iso(d.t); if (d.backOn) c.backOnDate = iso(d.backOn); return c; })
    };
  }


  // ---------- every category's investor gap (idea 9) ----------
  // From a category's month-end assets and monthly net inflows (Rs crore), as SEBI publishes them:
  //   the category's own return each month  r = (assets now - inflow this month) / assets last month - 1
  //   the investors' return                  the yearly IRR of: assets at the start paid in, every month's net inflow paid in, assets at the end taken out
  // The gap is the investors' yearly return less the category's. Negative means money tended to arrive before weaker months.
  // A month whose implied return falls outside +/-35% is treated as a reclassification of schemes (not market movement), and the
  // series restarts after it.
  function irrMonthly(flows) { // flows[t], t in months; negative = paid in
    function npv(r) { var v = 0; for (var t = 0; t < flows.length; t++) v += flows[t] / Math.pow(1 + r, t); return v; }
    var lo = -0.5, hi = 0.5, flo = npv(lo), fhi = npv(hi);
    if (flo * fhi > 0) return null;
    for (var k = 0; k < 200; k++) { var mid = (lo + hi) / 2, fm = npv(mid); if (flo * fm <= 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; } if (hi - lo < 1e-12) break; }
    return (lo + hi) / 2;
  }
  function gapWindow(months, aum, flow, a, b) { // month indices a (start, assets only) .. b
    var g = 1, cf = [-aum[a]], inflow = 0;
    for (var m = a + 1; m <= b; m++) { g *= (aum[m] - flow[m]) / aum[m - 1]; cf.push(-flow[m]); inflow += flow[m]; }
    cf[cf.length - 1] += aum[b];
    var n = b - a, twr = Math.pow(g, 12 / n) - 1, im = irrMonthly(cf), irr = im == null ? null : Math.pow(1 + im, 12) - 1;
    return { from: months[a], to: months[b], months: n, categoryReturn: twr, investorReturn: irr, gap: irr == null ? null : irr - twr, netInflow: inflow, assetsStart: aum[a], assetsEnd: aum[b] };
  }
  // Categories left out, with the reason shown on the site
  var GAP_EXCLUDED = {
    'Arbitrage': 'SEBI\'s own figures for this category give an implied return of about 0% a year from 2020 to 2026, which cannot be squared with an arbitrage strategy, so its inflow figures look inconsistent with its assets.'
  };
  function investorGap(dataset, options) {
    var c = { maxMonthly: 0.35, minMonths: 24, recentMonths: 36 };
    if (options) Object.keys(options).forEach(function (k) { if (options[k] != null) c[k] = options[k]; });
    var months = dataset.months, out = [];
    Object.keys(dataset.categories).forEach(function (name) {
      if (GAP_EXCLUDED[name]) { out.push({ category: name, enough: false, excluded: GAP_EXCLUDED[name] }); return; }
      var aum = dataset.categories[name].aum, flow = dataset.categories[name].flow, runs = [], start = null, breaks = [];
      // unbroken runs of usable months; a missing month or an implausible jump (a reclassification or a misprint) ends a run
      for (var m = 0; m < months.length; m++) {
        var ok = aum[m] != null && aum[m] > 0;
        if (ok && start != null) {
          var bad = flow[m] == null;
          if (!bad) { var r = (aum[m] - flow[m]) / aum[m - 1] - 1; if (r > c.maxMonthly || r < -c.maxMonthly) { bad = true; breaks.push(months[m]); } }
          if (bad) { runs.push([start, m - 1]); start = m; }
        } else if (ok) start = m;
        else if (start != null) { runs.push([start, m - 1]); start = null; }
      }
      if (start != null) runs.push([start, months.length - 1]);
      runs.sort(function (x, y) { return (y[1] - y[0]) - (x[1] - x[0]) || y[1] - x[1]; }); // longest, then latest
      var best = runs[0];
      if (!best || best[1] - best[0] < c.minMonths) { out.push({ category: name, enough: false, breaks: breaks }); return; }
      var full = gapWindow(months, aum, flow, best[0], best[1]);
      var recent = best[1] - best[0] > c.recentMonths ? gapWindow(months, aum, flow, best[1] - c.recentMonths, best[1]) : null;
      out.push({ category: name, enough: true, full: full, recent: recent, breaks: breaks });
    });
    return out.sort(function (x, y) { return (x.enough && x.full.gap != null ? x.full.gap : 1) - (y.enough && y.full.gap != null ? y.full.gap : 1); });
  }

  // ---------- India's Hold Index: anonymised donations (idea 10) ----------
  // What a donor's browser sends: ratios and counts only. No rupee amounts, no fund names, no dates finer than the starting year.
  function r1(v) { return Math.round(v * 10) / 10; }
  function cohortPayload(result) {
    var t = result.totals, paid = t.paidIn || 0, habits = {};
    result.habits.forEach(function (h) { habits[h.label] = { n: h.count, pct: paid > 0 ? r1(100 * h.diff / paid) : 0 }; });
    return {
      v: 1, holdIndex: r1(result.holdIndex), billPct: paid > 0 ? r1(100 * result.bill / paid) : 0, years: r1(t.years),
      startYear: +result.series[0].date.slice(0, 4), priced: t.pricedDecisions, movesPerYear: r1(t.movesPerYear), habits: habits
    };
  }
  var HABIT_KEYS = ['switch', 'switch_fall', 'roundtrip', 'roundtrip_fall', 'sip_stop', 'sip_stop_fall'];
  function checkPayload(p) { // returns an error message, or null when the payload is acceptable
    if (!p || p.v !== 1) return 'Unknown format.';
    var nums = { holdIndex: [0, 1000], billPct: [-1000, 1000], years: [0.08, 60], startYear: [1990, 2100], priced: [0, 5000], movesPerYear: [0, 500] };
    for (var k in nums) { var v = p[k]; if (typeof v !== 'number' || !isFinite(v) || v < nums[k][0] || v > nums[k][1]) return 'Field ' + k + ' is out of range.'; }
    if (!p.habits || typeof p.habits !== 'object') return 'Habits missing.';
    var keys = Object.keys(p.habits);
    if (keys.length > HABIT_KEYS.length) return 'Too many habits.';
    for (var i = 0; i < keys.length; i++) {
      var h = p.habits[keys[i]];
      if (HABIT_KEYS.indexOf(keys[i]) < 0 || !h || typeof h.n !== 'number' || h.n < 1 || h.n > 5000 || typeof h.pct !== 'number' || !isFinite(h.pct) || Math.abs(h.pct) > 1000) return 'Habit ' + keys[i] + ' is not valid.';
    }
    return null;
  }
  function median(a) { if (!a.length) return null; a = a.slice().sort(function (x, y) { return x - y; }); var m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
  function quantile(a, q) { if (!a.length) return null; a = a.slice().sort(function (x, y) { return x - y; }); var i = (a.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); }
  // Aggregates for the public page. Any group with fewer than minGroup donors is withheld.
  function cohortStats(rows, options) {
    var c = { minGroup: 5 }; if (options) Object.keys(options).forEach(function (k) { if (options[k] != null) c[k] = options[k]; });
    var hi = rows.map(function (r) { return r.holdIndex; }), bill = rows.map(function (r) { return r.billPct; });
    var bins = [[0, 50], [50, 70], [70, 80], [80, 90], [90, 99.5], [99.5, 100.5], [100.5, 1e9]].map(function (b) { return { from: b[0], to: b[1], n: rows.filter(function (r) { return r.holdIndex >= b[0] && r.holdIndex < b[1]; }).length }; });
    var byHabit = HABIT_KEYS.map(function (k) {
      var g = rows.filter(function (r) { return r.habits && r.habits[k]; });
      return g.length >= c.minGroup ? { label: k, donors: g.length, share: g.length / rows.length, medianPct: median(g.map(function (r) { return r.habits[k].pct; })) } : { label: k, donors: g.length, withheld: true };
    });
    var years = {}; rows.forEach(function (r) { (years[r.startYear] = years[r.startYear] || []).push(r.holdIndex); });
    return {
      n: rows.length, enough: rows.length >= c.minGroup,
      medianHoldIndex: rows.length >= c.minGroup ? median(hi) : null, q1: rows.length >= c.minGroup ? quantile(hi, 0.25) : null, q3: rows.length >= c.minGroup ? quantile(hi, 0.75) : null,
      medianBillPct: rows.length >= c.minGroup ? median(bill) : null, simplyHeld: rows.filter(function (r) { return r.priced === 0; }).length,
      bins: rows.length >= c.minGroup ? bins : null, byHabit: byHabit,
      byStartYear: Object.keys(years).sort().map(function (y) { return years[y].length >= c.minGroup ? { year: +y, donors: years[y].length, median: median(years[y]) } : { year: +y, donors: years[y].length, withheld: true }; })
    };
  }

  // ---------- tax rules for equity-oriented funds (rates before cess) ----------
  // From 23 July 2024: 20% short-term, 12.5% long-term above Rs 1.25 lakh a year. Before that: 15% and 10% above Rs 1 lakh.
  var T2024 = Date.UTC(2024, 6, 23);
  function fyOf(t) { var d = new Date(t); return d.getUTCMonth() >= 3 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; }
  function taxRule(t) { return t >= T2024 ? { st: 0.20, lt: 0.125, exempt: fyOf(t) >= 2024 ? 125000 : 100000 } : { st: 0.15, lt: 0.10, exempt: fyOf(t) >= 2024 ? 125000 : 100000 }; }

  // ---------- holding odds: how every past holding period of N years in ONE fund ended ----------
  function holdingOdds(rawSeries, yearsList) {
    var s = prepNavs({ f: rawSeries }).f, end = s[s.length - 1][0], starts = [];
    var d = new Date(s[0][0]), t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
    starts.push(s[0][0]);
    for (; t <= end; t = addMonths(t, 1)) starts.push(t);
    return (yearsList || [1, 3, 5, 7, 10]).map(function (y) {
      var r = [];
      starts.forEach(function (a) { var b = addMonths(a, 12 * y); if (b <= end) r.push(Math.pow(navOn(s, b) / navOn(s, a), 1 / y) - 1); });
      if (!r.length) return { years: y, n: 0 };
      r.sort(function (p, q) { return p - q; });
      var lost = r.filter(function (v) { return v < 0; }).length, mid = r.length >> 1;
      return { years: y, n: r.length, lossShare: lost / r.length, worst: r[0], median: r.length % 2 ? r[mid] : (r[mid - 1] + r[mid]) / 2, best: r[r.length - 1] };
    });
  }

  // ---------- crash test: what reacting to each fall in ONE fund's real history cost ----------
  // For every fall of fallPct or more from a peak, prices two reactions against simply holding:
  //   (a) selling a lump sum on the day the fall crossed the line and coming back after N months
  //   (b) stopping a monthly SIP for sipMonths months
  function crashTest(rawSeries, options) {
    var c = { fallPct: 15, waitMonths: [6, 12], sipMonths: 12, lump: 100000, sip: 10000 };
    if (options) Object.keys(options).forEach(function (k) { if (options[k] != null) c[k] = options[k]; });
    var s = prepNavs({ f: rawSeries }).f;
    if (!s.length) throw new Error('No price history.');
    var asOf = c.asOf != null ? parseDate(c.asOf) : s[s.length - 1][0];
    var sw = c.switchSeries ? prepNavs({ f: c.switchSeries }).f : null;
    var end = navOn(s, asOf), eps = [], peak = s[0][1], peakT = s[0][0], cur = null;
    for (var i = 1; i < s.length && s[i][0] <= asOf; i++) {
      var t = s[i][0], n = s[i][1];
      if (!cur) {
        if (n > peak) { peak = n; peakT = t; }
        else if (n <= peak * (1 - c.fallPct / 100)) cur = { peakT: peakT, peak: peak, panicT: t, panic: n, troughT: t, trough: n };
      } else {
        if (n < cur.trough) { cur.trough = n; cur.troughT = t; }
        if (n >= cur.peak) { cur.recT = t; eps.push(cur); cur = null; peak = n; peakT = t; }
      }
    }
    if (cur) eps.push(cur);
    var tot = { sell: {}, sipLeft: 0, sipHave: 0, sipN: 0, swLeft: 0, swHave: 0, swN: 0, swLost: 0 };
    var out = eps.map(function (e) {
      var left = c.lump / e.panic * end;
      var sell = c.waitMonths.map(function (m) {
        var rt = addMonths(e.panicT, m);
        if (rt > asOf) return { months: m, reentryDate: null };
        var have = c.lump / navOn(s, rt) * end;
        var a = tot.sell[m] = tot.sell[m] || { left: 0, have: 0, n: 0, lost: 0 };
        a.left += left; a.have += have; a.n++; if (have < left) a.lost++;
        return { months: m, reentryDate: iso(rt), reentryNav: navOn(s, rt), left: left, have: have, diff: have - left, index: 100 * have / left };
      });
      var sl = 0, sn = 0;
      for (var k = 1; k <= c.sipMonths; k++) { var due = addMonths(e.panicT, k); if (due > asOf) break; sl += c.sip / navOn(s, due) * end; sn++; }
      var sip = sn ? { instalments: sn, left: sl, have: sn * c.sip, diff: sn * c.sip - sl, index: 100 * sn * c.sip / sl } : null;
      if (sip) { tot.sipLeft += sl; tot.sipHave += sip.have; tot.sipN++; }
      var swi = null;
      if (sw && sw.length && sw[0][0] <= e.panicT) {
        var sh = c.lump / navOn(sw, e.panicT) * navOn(sw, asOf);
        swi = { left: left, have: sh, diff: sh - left, index: 100 * sh / left };
        tot.swLeft += left; tot.swHave += sh; tot.swN++; if (sh < left) tot.swLost++;
      }
      return { peakDate: iso(e.peakT), peakNav: e.peak, panicDate: iso(e.panicT), panicNav: e.panic, troughDate: iso(e.troughT), troughNav: e.trough,
        depthPct: (1 - e.trough / e.peak) * 100, recoveryDate: e.recT ? iso(e.recT) : null, daysToRecover: e.recT ? Math.round((e.recT - e.peakT) / DAY) : null,
        furtherFallPct: (1 - e.trough / e.panic) * 100, sell: sell, sip: sip, switched: swi };
    });
    return {
      asOf: iso(asOf), from: iso(s[0][0]), settings: (function () { var k = {}; Object.keys(c).forEach(function (q) { if (q !== 'switchSeries') k[q] = c[q]; }); return k; })(), episodes: out,
      summary: {
        falls: out.length,
        sell: c.waitMonths.map(function (m) { var a = tot.sell[m]; return a ? { months: m, n: a.n, lost: a.lost, index: 100 * a.have / a.left, diff: a.have - a.left } : { months: m, n: 0 }; }),
        sip: tot.sipN ? { n: tot.sipN, index: 100 * tot.sipHave / tot.sipLeft, diff: tot.sipHave - tot.sipLeft } : null,
        switched: tot.swN ? { n: tot.swN, lost: tot.swLost, index: 100 * tot.swHave / tot.swLeft, diff: tot.swHave - tot.swLeft } : null
      }
    };
  }


  // ---------- before-you-act mirror: every past day ONE fund stood where it stands today ----------
  function mirror(rawSeries, options) {
    var c = { bandPts: 2, waits: [3, 6, 12], forward: [1, 3] };
    if (options) Object.keys(options).forEach(function (k) { if (options[k] != null) c[k] = options[k]; });
    var s = prepNavs({ f: rawSeries }).f, n = s.length, end = s[n - 1][0], peak = 0, dd = new Array(n);
    for (var i = 0; i < n; i++) { if (s[i][1] > peak) peak = s[i][1]; dd[i] = (1 - s[i][1] / peak) * 100; }
    var now = c.drawdownPct != null ? c.drawdownPct : dd[n - 1], idx = [], months = {};
    for (i = 0; i < n - 1; i++) if (Math.abs(dd[i] - now) <= c.bandPts) { idx.push(i); months[iso(s[i][0]).slice(0, 7)] = 1; }
    function stats(r) {
      if (!r.length) return { n: 0 };
      r.sort(function (a, b) { return a - b; }); var m = r.length >> 1;
      return { n: r.length, median: r.length % 2 ? r[m] : (r[m - 1] + r[m]) / 2, worst: r[0], best: r[r.length - 1] };
    }
    return {
      asOf: iso(end), drawdownNow: now, band: c.bandPts, days: idx.length, months: Object.keys(months).length,
      // sold on that day and bought back N months later: units held afterwards, as a share of the units sold
      sell: c.waits.map(function (m) {
        var r = [], ahead = 0;
        idx.forEach(function (k) { var t = addMonths(s[k][0], m); if (t <= end) { var v = 100 * s[k][1] / navOn(s, t); r.push(v); if (v > 100) ahead++; } });
        var o = stats(r); o.months = m; o.aheadShare = r.length ? ahead / r.length : null; return o;
      }),
      // simply held from that day for N years: yearly return
      held: c.forward.map(function (y) {
        var r = [], lost = 0;
        idx.forEach(function (k) { var t = addMonths(s[k][0], 12 * y); if (t <= end) { var v = Math.pow(navOn(s, t) / s[k][1], 1 / y) - 1; r.push(v); if (v < 0) lost++; } });
        var o = stats(r); o.years = y; o.lossShare = r.length ? lost / r.length : null; return o;
      })
    };
  }

  // ---------- tactic lab: popular rules against a plain monthly SIP that is simply held ----------
  function tactics(rawSeries, options) {
    var c = { sip: 10000, cashRatePct: 6, profitPct: 20, stopPct: 10, dipPct: 10, highPct: 2, waitMonths: 6 };
    if (options) Object.keys(options).forEach(function (k) { if (options[k] != null) c[k] = options[k]; });
    var s = prepNavs({ f: rawSeries }).f, n = s.length, endNav = s[n - 1][1];
    var due = {}, k, t; for (k = 0; (t = addMonths(s[0][0], k)) <= s[n - 1][0]; k++) due[k] = t;
    var nDue = k, daily = Math.pow(1 + c.cashRatePct / 100, 1 / 365);
    function run(rule) {
      var units = 0, cash = 0, cost = 0, ath = 0, peak = 0, back = null, moves = 0, d = 0, last = s[0][0];
      function buy(a, nav) { if (a > 0) { units += a / nav; cost += a; } }
      for (var i = 0; i < n; i++) {
        var T = s[i][0], nav = s[i][1];
        cash *= Math.pow(daily, (T - last) / DAY); last = T;
        if (nav > ath) ath = nav;
        if (units > 0 && nav > peak) peak = nav;
        if (back != null && T >= back) { buy(cash, nav); cash = 0; back = null; peak = nav; }
        var sipDue = false; while (d < nDue && due[d] <= T) { d++; sipDue = true; }
        if (sipDue) {
          if (rule === 'hold' || rule === 'profit') buy(c.sip, nav);
          else if (rule === 'stop') { if (back != null) cash += c.sip; else { buy(c.sip, nav); if (nav > peak) peak = nav; } }
          else if (rule === 'dip') { cash += c.sip; }
          else if (rule === 'high') { if (nav >= ath * (1 - c.highPct / 100)) { cash += c.sip; moves++; } else { buy(c.sip + cash, nav); cash = 0; } }
        }
        if (rule === 'dip' && cash > 0 && nav <= ath * (1 - c.dipPct / 100)) { buy(cash, nav); cash = 0; moves++; }
        if (rule === 'profit' && units > 0 && units * nav >= cost * (1 + c.profitPct / 100)) { cash += units * nav; units = 0; cost = 0; moves++; if (back == null) back = addMonths(T, c.waitMonths); }
        if (rule === 'stop' && units > 0 && back == null && nav <= peak * (1 - c.stopPct / 100)) { cash += units * nav; units = 0; cost = 0; moves++; back = addMonths(T, c.waitMonths); }
      }
      return { value: units * endNav + cash, cash: cash, moves: moves };
    }
    var hold = run('hold');
    return {
      from: iso(s[0][0]), asOf: iso(s[n - 1][0]), settings: c, paidIn: nDue * c.sip, hold: hold.value,
      rules: ['profit', 'stop', 'dip', 'high'].map(function (r) { var x = run(r); return { rule: r, value: x.value, diff: x.value - hold.value, index: 100 * x.value / hold.value, moves: x.moves, cashIdle: x.cash }; })
    };
  }

  // ---------- launch ledger: ONE fund against simply holding a reference fund since its first day ----------
  function sinceLaunch(rawSeries, rawRef, options) {
    var c = { sip: 10000, lump: 100000, checkpoints: [1, 3, 5, 10] };
    if (options) Object.keys(options).forEach(function (k) { if (options[k] != null) c[k] = options[k]; });
    var s = prepNavs({ f: rawSeries }).f, r = prepNavs({ f: rawRef }).f;
    var t0 = Math.max(s[0][0], r[0][0]), t1 = Math.min(s[s.length - 1][0], r[r.length - 1][0]);
    if (t1 <= t0) throw new Error('The two price records do not overlap.');
    var yrs = (t1 - t0) / (365.25 * DAY);
    function growth(x, a, b) { return navOn(x, b) / navOn(x, a); }
    function sipVal(x, b) { var v = 0; for (var k = 0, t; (t = addMonths(t0, k)) <= b; k++) v += c.sip / navOn(x, t) * navOn(x, b); return v; }
    var gf = growth(s, t0, t1), gr = growth(r, t0, t1), sf = sipVal(s, t1), sr = sipVal(r, t1);
    return {
      from: iso(t0), asOf: iso(t1), years: yrs, fundStartsFirst: s[0][0] < r[0][0],
      fundCagr: Math.pow(gf, 1 / yrs) - 1, refCagr: Math.pow(gr, 1 / yrs) - 1,
      lump: { fund: c.lump * gf, ref: c.lump * gr, diff: c.lump * (gf - gr), index: 100 * gf / gr },
      sip: { fund: sf, ref: sr, diff: sf - sr, index: 100 * sf / sr },
      checkpoints: c.checkpoints.map(function (y) { var b = addMonths(t0, 12 * y); return b <= t1 ? { years: y, index: 100 * growth(s, t0, b) / growth(r, t0, b) } : { years: y, index: null }; })
    };
  }

  // ---------- scare ledger: what selling on India's most frightening market days cost ----------
  // Dates are the trading days of the falls, as reported in the press.
  var SCARE_DAYS = [
    { date: '2008-01-21', label: 'Global financial crisis: Sensex falls 7.4% in a day' },
    { date: '2008-03-17', label: 'Global financial crisis: Sensex falls 6% in a day' },
    { date: '2015-08-24', label: 'China devalues the yuan: Sensex falls 5.9% in a day' },
    { date: '2016-11-09', label: 'Demonetisation: the day after the note ban' },
    { date: '2018-02-02', label: 'Budget brings back tax on long-term equity gains' },
    { date: '2020-03-12', label: 'COVID-19: Sensex falls 8.2% in a day' },
    { date: '2020-03-23', label: 'COVID-19 lockdown: the worst single day on record, down 13.15%' },
    { date: '2022-02-24', label: 'Russia invades Ukraine' },
    { date: '2024-06-04', label: 'General election result day' }
  ];
  function scare(rawSeries, options) {
    var c = { lump: 100000, waits: [6, 12] };
    if (options) Object.keys(options).forEach(function (k) { if (options[k] != null) c[k] = options[k]; });
    var s = prepNavs({ f: rawSeries }).f, end = s[s.length - 1][0], endNav = s[s.length - 1][1];
    return {
      asOf: iso(end), from: iso(s[0][0]), settings: c,
      events: (c.events || SCARE_DAYS).map(function (e) {
        var t = parseDate(e.date);
        if (t <= s[0][0] || t > end) return { date: e.date, label: e.label, inRecord: false };
        var nav = navOn(s, t), prev = navOn(s, t - DAY), held = c.lump / nav * endNav;
        return { date: e.date, label: e.label, inRecord: true, dayMovePct: (nav / prev - 1) * 100, held: held, sinceThenPct: (endNav / nav - 1) * 100,
          sell: c.waits.map(function (m) { var b = addMonths(t, m); if (b > end) return { months: m, diff: null }; var have = c.lump / navOn(s, b) * endNav; return { months: m, have: have, diff: have - held, index: 100 * have / held }; }) };
      })
    };
  }

  // ---------- flight simulator scoring: one stretch of ONE fund's real record, replayed with the player's moves ----------
  // actions: [{ t, type: 'sell' | 'buy' | 'stop' | 'start' }]. Starts with a lump sum invested and a monthly SIP running.
  function simScore(rawSeries, startIn, endIn, actions, options) {
    var c = { lump: 100000, sip: 10000 };
    if (options) Object.keys(options).forEach(function (k) { if (options[k] != null) c[k] = options[k]; });
    var s = prepNavs({ f: rawSeries }).f, t0 = parseDate(startIn), t1 = parseDate(endIn);
    var acts = (actions || []).map(function (a) { return { t: parseDate(a.t), type: a.type }; }).sort(function (a, b) { return a.t - b.t; });
    var pts = [t0]; for (var k = 1, t; (t = addMonths(t0, k)) <= t1; k++) pts.push(t);
    acts.forEach(function (a) { pts.push(a.t); }); pts.push(t1); pts.sort(function (a, b) { return a - b; });
    var units = c.lump / navOn(s, t0), hUnits = units, cash = 0, sipOn = true, inMkt = true, ai = 0, peak = 0, firstExit = null, paid = c.lump;
    var dueSet = {}; for (k = 1; (t = addMonths(t0, k)) <= t1; k++) dueSet[t] = 1;
    var seen = {};
    pts.forEach(function (T) {
      var nav = navOn(s, T);
      for (var i = 0; i < s.length && s[i][0] <= T; i++) if (s[i][0] >= t0 && s[i][1] > peak) peak = s[i][1];
      while (ai < acts.length && acts[ai].t <= T) {
        var a = acts[ai++];
        if ((a.type === 'sell' && inMkt) || (a.type === 'stop' && sipOn)) { if (firstExit == null) firstExit = { type: a.type, date: iso(T), drawdownPct: (1 - nav / Math.max(peak, nav)) * 100 }; }
        if (a.type === 'sell' && inMkt) { cash += units * nav; units = 0; inMkt = false; }
        else if (a.type === 'buy' && !inMkt) { units += cash / nav; cash = 0; inMkt = true; }
        else if (a.type === 'stop') sipOn = false;
        else if (a.type === 'start') sipOn = true;
      }
      if (dueSet[T] && !seen[T]) {
        seen[T] = 1; hUnits += c.sip / nav; paid += c.sip;
        if (sipOn && inMkt) units += c.sip / nav; else cash += c.sip; // an instalment held back, or paid while out of the market, stays as cash
      }
    });
    var endNav = navOn(s, t1), you = units * endNav + cash, hold = hUnits * endNav, lo = Infinity, pk = 0;
    s.forEach(function (p) { if (p[0] < t0 || p[0] > t1) return; if (p[1] > pk) pk = p[1]; if (p[1] / pk < lo) lo = p[1] / pk; });
    return { from: iso(t0), to: iso(t1), paidIn: paid, you: you, hold: hold, diff: you - hold, index: 100 * you / hold, firstExit: firstExit, deepestPct: (1 - lo) * 100 };
  }

  return { analyse: analyse, crashTest: crashTest, holdingOdds: holdingOdds, investorGap: investorGap, irrMonthly: irrMonthly, GAP_EXCLUDED: GAP_EXCLUDED, cohortPayload: cohortPayload, checkPayload: checkPayload, cohortStats: cohortStats, mirror: mirror, tactics: tactics, sinceLaunch: sinceLaunch, scare: scare, simScore: simScore, SCARE_DAYS: SCARE_DAYS, parseCSV: parseCSV, parseDate: parseDate, iso: iso, addMonths: addMonths, xirr: xirr, navOn: navOn, prepNavs: prepNavs, DEFAULTS: DEFAULTS, version: '0.5.0' };
});
