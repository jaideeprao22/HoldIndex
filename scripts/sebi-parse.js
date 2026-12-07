/*!
 * Reads SEBI's monthly "Status of Mutual Fund Industry" pages into category rows.
 * Copyright (c) 2026 Dr. Jaideep Rao M. — MIT License
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SebiParse = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function text(s) {
    return s.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&#39;|&rsquo;|&#8217;/gi, "'")
      .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
  }
  function num(s) { s = (s || '').replace(/,/g, '').trim(); if (s === '' || s === '-') return null; var v = parseFloat(s); return isFinite(v) ? v : null; }
  function norm(s) {
    return s.toLowerCase().replace(/\*/g, '').replace(/\(.*?\)/g, '').replace(/\bfunds?\b/g, '').replace(/[^a-z0-9 &/-]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  // Every table row as an array of cell texts, from the largest table on the page
  function tableRows(html) {
    var tables = html.split(/<table[\s>]/i).slice(1).map(function (t) { return t.split(/<\/table>/i)[0]; });
    if (!tables.length) return [];
    tables.sort(function (a, b) { return (b.match(/<tr/gi) || []).length - (a.match(/<tr/gi) || []).length; });
    return tables[0].split(/<tr(?=[\s>])/i).slice(1).map(function (tr) {
      tr = tr.split(/<\/tr>/i)[0];
      var cells = [], re = /<t[dh](?:\s[^>]*)?>([\s\S]*?)<\/t[dh]>/gi, m;
      while ((m = re.exec(tr))) cells.push(text(m[1]));
      return cells;
    });
  }
  // Open-ended scheme rows: [section, name, netInflowSinceApril, aum] (Rs crore)
  function parsePage(html) {
    var block = '', sec = '', out = [];
    tableRows(html).forEach(function (c) {
      var sr = c[0] || '', name = c[1] || '';
      if (/^[A-C]$/.test(sr)) { block = name; sec = ''; return; }
      if (/^(I|II|III|IV|V|VI|VII|VIII|Vl|Vll|Vlll)$/.test(sr)) { sec = name; return; }
      if (c.length < 8 || !name || /total|scheme category/i.test(name) || /^\(\d+\)$/.test(sr)) return;
      if (!/open/i.test(block)) return;
      out.push([norm(sec), norm(name), num(c[6]), num(c[7])]);
    });
    return out;
  }
  // One stable name per category across SEBI's renamings and splits
  function canon(sec, name, state) {
    var debt = /debt|income/.test(sec), n = name;
    if (n === 'index') { state.group = 'index'; return 'Index Funds'; }
    if (n === 'exchange traded') { state.group = 'etf'; return null; }
    if (/^(equity|debt|hybrid)$/.test(n)) return state.group === 'index' ? 'Index Funds' : null;
    if (n === 'multi cap' || n === 'flexi cap') return 'Multi & Flexi Cap';
    if (n === 'large cap') return 'Large Cap';
    if (n === 'large & mid cap') return 'Large & Mid Cap';
    if (n === 'mid cap') return 'Mid Cap';
    if (n === 'small cap') return 'Small Cap';
    if (n === 'dividend yield') return 'Dividend Yield';
    if (/^value|^contra/.test(n)) return 'Value & Contra';
    if (n === 'focused') return 'Focused';
    if (/sectoral|thematic/.test(n)) return debt ? null : 'Sectoral & Thematic';
    if (/^elss/.test(n)) return 'ELSS (Tax Saver)';
    if (n === 'conservative hybrid') return 'Conservative Hybrid';
    if (/balanced hybrid|aggressive hybrid/.test(n)) return 'Balanced & Aggressive Hybrid';
    if (/dynamic asset|balanced advantage/.test(n)) return 'Balanced Advantage';
    if (n === 'multi asset allocation') return 'Multi Asset Allocation';
    if (n === 'arbitrage') return 'Arbitrage';
    if (n === 'equity savings') return 'Equity Savings';
    if (n === 'retirement') return 'Retirement';
    if (/^children/.test(n)) return "Children's";
    if (/^gold etf/.test(n)) return 'Gold ETFs';
    if (/etf/.test(n)) return 'Other ETFs';
    if (/overseas/.test(n)) return 'Funds of Funds Investing Overseas';
    if (n === 'liquid') return 'Liquid';
    if (n === 'overnight') return 'Overnight';
    if (n === 'corporate bond') return 'Corporate Bond';
    if (n === 'gilt') return 'Gilt';
    if (/^banking and psu/.test(n)) return 'Banking & PSU Debt';
    if (n === 'short duration' || n === 'short term') return 'Short Duration';
    if (n === 'dynamic bond' || n === 'dynamic term') return 'Dynamic Bond';
    return null;
  }
  // { category: [netInflowSinceApril, aum] } summed over the rows that map to it
  function summarise(html) {
    var st = { group: '' }, out = {};
    parsePage(html).forEach(function (r) {
      if (r[1] !== 'index' && r[1] !== 'exchange traded' && !/^(equity|debt|hybrid)$/.test(r[1])) st.group = '';
      var k = canon(r[0], r[1], st);
      if (!k || r[3] == null) return;
      var o = out[k] = out[k] || [0, 0];
      o[0] += r[2] || 0; o[1] += r[3];
    });
    return out;
  }
  var MONTHS = [['apr'], ['may'], ['jun', 'june'], ['jul', 'july'], ['aug'], ['sep', 'sept'], ['oct'], ['nov'], ['dec'], ['jan'], ['feb'], ['mar']];
  // Candidate page names for the month that ends a financial-year-to-date period (fy = year the FY starts, i = 0 for April)
  function pageNames(fy, i) { var y = i < 9 ? fy : fy + 1; return MONTHS[i].map(function (m) { return 'apr-' + m + '-' + y + '.html'; }); }
  // pages: [{ fy, i, summary }] in month order -> { months: ['2020-04', ...], categories: { name: { aum: [], flow: [] } } }
  // flow is the month's own net inflow: SEBI reports it cumulatively from April, so each month is the difference from the month before
  function buildSeries(pages) {
    var months = pages.map(function (p) { var y = p.i < 9 ? p.fy : p.fy + 1; var m = (p.i + 3) % 12 + 1; return y + '-' + (m < 10 ? '0' : '') + m; });
    var names = {}; pages.forEach(function (p) { Object.keys(p.summary).forEach(function (k) { names[k] = 1; }); });
    var cats = {};
    Object.keys(names).sort().forEach(function (k) {
      var aum = [], flow = [];
      pages.forEach(function (p, j) {
        var cur = p.summary[k], prev = j > 0 && pages[j - 1].fy === p.fy && p.i > 0 ? pages[j - 1].summary[k] : null;
        aum.push(cur ? Math.round(cur[1] * 100) / 100 : null);
        if (!cur) flow.push(null);
        else if (p.i === 0) flow.push(Math.round(cur[0] * 100) / 100);
        else flow.push(prev ? Math.round((cur[0] - prev[0]) * 100) / 100 : null);
      });
      cats[k] = { aum: aum, flow: flow };
    });
    return { months: months, categories: cats };
  }
  return { parsePage: parsePage, summarise: summarise, canon: canon, pageNames: pageNames, norm: norm, buildSeries: buildSeries };
});
