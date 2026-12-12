/*! HoldIndex CLI bridge. Copyright (c) 2026 Dr. Jaideep Rao M. — MIT License
 * Reads {"fn": name, "args": [...]} on stdin, runs the HoldIndex engine, writes the JSON result on stdout. */
'use strict';
const H = require('./engine.js');
const S = require('./sample.js');
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { input += c; });
process.stdin.on('end', () => {
  try {
    const req = JSON.parse(input || '{}');
    if (req.fn === '__sample') { process.stdout.write(JSON.stringify(S)); return; }
    if (req.fn === '__version') { process.stdout.write(JSON.stringify({ version: H.version })); return; }
    if (typeof H[req.fn] !== 'function') throw new Error('Unknown engine function: ' + req.fn);
    const out = H[req.fn].apply(null, req.args || []);
    process.stdout.write(JSON.stringify(out === undefined ? null : out));
  } catch (e) {
    process.stdout.write(JSON.stringify({ __error: String(e && e.message || e) }));
    process.exitCode = 2;
  }
});
