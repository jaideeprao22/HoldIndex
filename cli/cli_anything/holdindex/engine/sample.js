/*!
 * HoldIndex sample data. Every price and every transaction here is INVENTED.
 * It shows how the engine works and says nothing about any real fund.
 * Copyright (c) 2026 Dr. Jaideep Rao M. — MIT License
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HoldIndexSample = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DAY = 86400000;
  function d(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }

  // daily prices, joined between anchor points at a steady compound rate, with a small fixed ripple
  function series(anchors, ripple) {
    var out = [];
    for (var i = 0; i < anchors.length - 1; i++) {
      var t0 = d(anchors[i][0]), t1 = d(anchors[i + 1][0]), v0 = anchors[i][1], v1 = anchors[i + 1][1];
      var n = Math.round((t1 - t0) / DAY);
      for (var k = 0; k < n; k++) {
        var t = t0 + k * DAY, base = v0 * Math.pow(v1 / v0, k / n);
        var w = 1 + ripple * Math.sin((t / DAY) / 9) * Math.sin(Math.PI * k / n);
        out.push([t, Math.round(base * w * 10000) / 10000]);
      }
    }
    var lastA = anchors[anchors.length - 1];
    out.push([d(lastA[0]), lastA[1]]);
    return out;
  }

  var A = 'Sample Equity Fund (invented)';
  var B = 'Sample Steady Fund (invented)';
  var navs = {};
  navs[A] = series([
    ['2018-01-01', 46], ['2019-01-01', 50], ['2020-02-19', 58], ['2020-03-23', 37.7], ['2020-11-10', 58],
    ['2021-09-15', 82], ['2022-06-20', 74], ['2023-02-10', 85], ['2023-08-10', 94], ['2026-11-30', 150]
  ], 0.012);
  navs[B] = series([
    ['2018-01-01', 18.7], ['2019-01-01', 20], ['2020-02-19', 21.6], ['2020-03-23', 20.3], ['2020-09-01', 22.2], ['2026-11-30', 33.6]
  ], 0.002);

  var txns = [];
  function sip(from, to) {
    var y = +from.slice(0, 4), m = +from.slice(5, 7), ey = +to.slice(0, 4), em = +to.slice(5, 7);
    while (y < ey || (y === ey && m <= em)) {
      txns.push({ date: y + '-' + (m < 10 ? '0' : '') + m + '-05', type: 'SIP', fund: A, amount: 10000 });
      m++; if (m > 12) { m = 1; y++; }
    }
  }
  sip('2019-02', '2020-03');                       // SIP runs, then stops for ten months
  txns.push({ date: '2020-03-25', type: 'SWITCH', fund: A, amount: 80000, toFund: B }); // two days after the low
  sip('2021-02', '2026-11');                       // SIP restarts
  txns.push({ date: '2021-09-15', type: 'BUY', fund: A, amount: 100000 });  // lump sum after a strong year
  txns.push({ date: '2022-06-20', type: 'SELL', fund: A, amount: 150000 }); // money taken out
  txns.push({ date: '2023-02-10', type: 'SELL', fund: A, amount: 50000 });  // sold ...
  txns.push({ date: '2023-08-10', type: 'BUY', fund: A, amount: 50000 });   // ... and came back

  return { navs: navs, txns: txns, asOf: '2026-11-30', fundA: A, fundB: B };
});
