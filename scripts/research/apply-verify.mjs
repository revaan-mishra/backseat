// Apply research/verify/*.json patches to existing guides. Usage: node scripts/research/apply-verify.mjs [--dry]
import fs from 'node:fs';
import crypto from 'node:crypto';
import { rd, wr, computeVerification } from './lib.mjs';
const dry = process.argv.includes('--dry');
const ALLOWED = { prep: 's', steps: 'a', finish: 's', retry: 's', spoiler: 's', anchor: 's', clock: 's', party: 'p', hook: 's', certainty: 's' };
const PARTIES = new Set(['Either', 'Solo', 'Jason', 'Lucia', 'Duo', 'Open']);
const order = rd('content/order.json'), known = new Set([...order.routes, ...order.references]);
const applied = fs.existsSync('research/applied.json') ? rd('research/applied.json') : { new: {}, verify: {} };
const rows = [];
for (const f of fs.readdirSync('research/verify').filter(f => f.endsWith('.json')).sort()) {
  const raw = fs.readFileSync('research/verify/' + f, 'utf8'), hash = crypto.createHash('sha1').update(raw).digest('hex');
  let p; try { p = JSON.parse(raw); } catch { rows.push([f, 'REJECTED', 'invalid JSON']); continue; }
  if (applied.verify[p.id] === hash) continue;
  const problems = [];
  if (!known.has(p.id)) { rows.push([f, 'REJECTED', 'unknown guide ' + p.id]); continue; }
  const path = `content/guides/${p.id}.json`, e = rd(path), g = e.guide, before = { steps: g.steps.length };
  for (const [k, v] of Object.entries(p.set || {})) {
    const t = ALLOWED[k];
    if (!t) { problems.push('field not allowed: ' + k); continue; }
    if (t === 's' && typeof v !== 'string') problems.push('bad ' + k);
    if (t === 'a' && !(Array.isArray(v) && v.length >= 1 && v.length <= 12 && v.every(s => typeof s === 'string' && s.length > 4 && s.length < 700))) problems.push('bad ' + k);
    if (t === 'p' && !PARTIES.has(v)) problems.push('bad party');
  }
  const rec = { sources: [...new Set([...g.sources, ...(p.addSources || [])])], evidence: p.evidence, verification: p.verification };
  const ver = computeVerification(rec, problems);
  if (!Array.isArray(p.changes) || !p.changes.every(c => typeof c === 'string')) problems.push('changes must be an array of sentences');
  const fatal = problems.filter(x => !x.startsWith('claims to have read a blocked'));
  if (fatal.length) { rows.push([p.id, 'REJECTED', fatal.join('; ')]); continue; }
  if (!dry) {
    Object.assign(g, p.set || {});
    g.sources = rec.sources; // includes pages read or tried
    g.verification = ver;
    wr(path, e); applied.verify[p.id] = hash;
  }
  rows.push([p.id, ver.status, `${Object.keys(p.set || {}).join(',') || 'no text changes'} | steps ${before.steps}->${(p.set?.steps || g.steps).length} | ${(p.changes || []).length} change(s), ${ver.conflicts.length} conflict(s)${problems.length ? ' | warn: ' + problems.join('; ') : ''}`]);
}
if (!dry) wr('research/applied.json', applied);
console.table(rows.map(([a, b, c]) => ({ guide: a, result: b, detail: c })));
console.log(dry ? '(dry run)' : 'applied');
