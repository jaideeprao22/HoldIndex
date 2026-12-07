/*!
 * Rebuilds data/categories.json from SEBI's monthly "Status of Mutual Fund Industry" pages.
 * Run by the "Update category data" GitHub workflow every month. Needs Node 18 or later.
 * Copyright (c) 2026 Dr. Jaideep Rao M. — MIT License
 */
'use strict';
const fs = require('fs');
const path = require('path');
const P = require('./sebi-parse.js');
const BASE = 'https://www.sebi.gov.in/statistics/mutual-fund/objective/';
const START_FY = 2020; // April 2020

async function getPage(fy, i) {
  for (const name of P.pageNames(fy, i)) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const r = await fetch(BASE + name, { headers: { 'User-Agent': 'Mozilla/5.0 (HoldIndex open data updater; github.com/jaideeprao22/HoldIndex)' } });
        if (r.status === 404) break;
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const html = await r.text();
        if (/Scheme Category/i.test(html)) return { name, html };
        break;
      } catch (e) {
        if (attempt === 2) throw new Error(name + ': ' + e.message);
        await new Promise(ok => setTimeout(ok, 2000 * (attempt + 1)));
      }
    }
  }
  return null;
}

(async () => {
  const now = new Date(), pages = [];
  let missingRun = 0;
  for (let fy = START_FY; ; fy++) {
    for (let i = 0; i < 12; i++) {
      const y = i < 9 ? fy : fy + 1, m = (i + 3) % 12;
      if (new Date(Date.UTC(y, m, 1)) > now) break;
      const page = await getPage(fy, i);
      if (page) { pages.push({ fy, i, summary: P.summarise(page.html), source: page.name }); missingRun = 0; }
      else { pages.push({ fy, i, summary: {}, source: null }); missingRun++; }
    }
    if (new Date(Date.UTC(fy + 1, 3, 1)) > now) break;
  }
  while (pages.length && !pages[pages.length - 1].source) pages.pop(); // months not published yet
  const found = pages.filter(p => p.source).length;
  if (found < 24) throw new Error('Only ' + found + ' monthly pages found; refusing to overwrite the data file.');
  const series = P.buildSeries(pages);
  const out = {
    source: 'Securities and Exchange Board of India, "Status of Mutual Fund Industry in India", monthly statistics pages',
    sourceUrl: BASE,
    note: 'Open-ended schemes only. Rs crore. flow is the month\'s own net inflow (SEBI reports it cumulatively from April). Categories are merged across SEBI\'s renamings.',
    updated: now.toISOString().slice(0, 10),
    missingMonths: series.months.filter((m, k) => !pages[k].source),
    months: series.months,
    categories: series.categories
  };
  const file = path.join(__dirname, '..', 'data', 'categories.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out) + '\n');
  console.log('Wrote ' + out.months.length + ' months (' + out.months[0] + ' to ' + out.months[out.months.length - 1] + '), ' + Object.keys(out.categories).length + ' categories; missing: ' + (out.missingMonths.join(', ') || 'none'));
})().catch(e => { console.error(e.message); process.exit(1); });
