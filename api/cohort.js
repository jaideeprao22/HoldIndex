/*!
 * India's Hold Index: stores anonymised donations and serves the national figures.
 * Donations carry ratios and counts only (see checkPayload in engine.js). Nothing that identifies a person is stored:
 * no name, email, IP address, rupee amount, fund name or date finer than a year.
 * Storage: a Postbase project, reached only from this server function. Set POSTBASE_SERVICE_KEY in Vercel.
 * Copyright (c) 2026 Dr. Jaideep Rao M. — MIT License
 */
'use strict';
const crypto = require('crypto');
const H = require('../engine.js');

const BASE = (process.env.POSTBASE_URL || 'https://db.clinoble.com').replace(/\/$/, '');
const KEY = process.env.POSTBASE_SERVICE_KEY || '';
let ready = false;

async function sql(query, params) {
  const r = await fetch(BASE + '/api/db/sql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
    body: JSON.stringify({ query, params: params || [] })
  });
  const text = await r.text();
  let j = null; try { j = JSON.parse(text); } catch (e) {}
  if (!r.ok) throw new Error('Database ' + r.status + ': ' + (j && (j.error || j.message) || text).toString().slice(0, 200));
  const rows = j && (Array.isArray(j) ? j : j.rows || (j.data && (Array.isArray(j.data) ? j.data : j.data.rows)) || j.result || []);
  return Array.isArray(rows) ? rows : [];
}
async function setup() {
  if (ready) return;
  await sql(`create table if not exists hi_cohort (
    id bigserial primary key,
    created_at date not null default current_date,
    hold_index real not null,
    bill_pct real not null,
    years real not null,
    start_year int not null,
    priced int not null,
    moves_per_year real not null,
    habits jsonb not null,
    fingerprint text not null unique,
    delete_hash text not null)`);
  ready = true;
}
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
function send(res, code, body, cache) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.end(JSON.stringify(body));
}
async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 20000) throw new Error('Too large.'); chunks.push(c); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

module.exports = async (req, res) => {
  if (!KEY) return send(res, 200, { configured: false });
  try {
    await setup();
    if (req.method === 'GET') {
      const rows = (await sql('select hold_index, bill_pct, years, start_year, priced, habits from hi_cohort order by id desc limit 50000')).map(r => ({
        holdIndex: +(r.hold_index ?? r.holdIndex), billPct: +(r.bill_pct ?? r.billPct), years: +r.years, startYear: +(r.start_year ?? r.startYear),
        priced: +r.priced, habits: typeof r.habits === 'string' ? JSON.parse(r.habits) : (r.habits || {})
      }));
      return send(res, 200, Object.assign({ configured: true }, H.cohortStats(rows)), 'public, s-maxage=300, stale-while-revalidate=600');
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'Use GET or POST.' });
    const body = await readBody(req);
    if (body.action === 'delete') {
      const code = String(body.code || '').trim().toLowerCase();
      if (!/^[0-9a-f]{24}$/.test(code)) return send(res, 400, { error: 'That removal code is not valid.' });
      const gone = await sql('delete from hi_cohort where delete_hash = $1 returning id', [sha(code)]);
      return send(res, 200, { removed: gone.length });
    }
    if (body.consent !== true) return send(res, 400, { error: 'Consent is required.' });
    const p = body.payload, problem = H.checkPayload(p);
    if (problem) return send(res, 400, { error: problem });
    const fingerprint = sha(JSON.stringify([p.holdIndex, p.billPct, p.years, p.startYear, p.priced, p.movesPerYear, p.habits]));
    const code = crypto.randomBytes(12).toString('hex');
    const ins = await sql(`insert into hi_cohort (hold_index, bill_pct, years, start_year, priced, moves_per_year, habits, fingerprint, delete_hash)
      values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9) on conflict (fingerprint) do nothing returning id`,
      [p.holdIndex, p.billPct, p.years, p.startYear, p.priced, p.movesPerYear, JSON.stringify(p.habits), fingerprint, sha(code)]);
    if (!ins.length) return send(res, 409, { error: 'This exact result has already been donated.' });
    return send(res, 200, { ok: true, removalCode: code });
  } catch (e) {
    return send(res, 500, { error: 'The cohort store could not be reached.', detail: String(e.message).slice(0, 200) });
  }
};
