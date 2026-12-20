// Turn research/new/*.json records into content/guides/nNN.json. Usage: node scripts/research/apply-new.mjs [--dry]
import fs from 'node:fs';
import { rd, wr, norm, loadPlaces, computeVerification } from './lib.mjs';
const dry = process.argv.includes('--dry');
const regions = new Set(rd('content/regions.json').regions);
const THEMES = new Set(['Supernatural', 'Hidden places', 'Odd jobs', 'Cinema & cars', 'Slow living', 'Music']);
const TYPES = new Set(['Side mission', 'Easter egg', 'Mystery', 'Collectible', 'Activity', 'Encounter']);
const MODES = new Set(['Free roam', 'Side stories']), PARTIES = new Set(['Either', 'Solo', 'Jason', 'Lucia', 'Duo']);
const places = loadPlaces(), order = rd('content/order.json');
const applied = fs.existsSync('research/applied.json') ? rd('research/applied.json') : { new: {}, verify: {} };
const existing = new Map();
for (const id of [...order.routes, ...order.references]) existing.set(norm(rd(`content/guides/${id}.json`).guide.title), id);
for (const p of rd('content/pois.json')) existing.set(norm(p.title), p.id);

// find an existing map record for a place id that is not a GTADB landmark (Q-points come from other datasets)
let qIndex;
const qRecord = id => {
  if (!qIndex) {
    qIndex = new Map();
    for (const gid of [...order.routes, ...order.references]) for (const m of rd(`content/guides/${gid}.json`).maps || []) qIndex.set(m.id, m);
    for (const p of rd('content/pois.json')) for (const m of p.maps || []) qIndex.set(m.id, m);
  }
  return qIndex.get(id);
};
const lm = (id, label, kind) => ({ id, label, kind, provider: 'GTADB', url: 'https://map.gtadb.org', verification: kind === 'area' ? 'description-derived area' : 'community landmark', sourceKey: id, near: id });
let nextN = Math.max(0, ...[...order.routes, ...order.references].map(i => /^n(\d+)$/.exec(i)).filter(Boolean).map(m => +m[1])) + 1;

const rows = [];
for (const f of fs.readdirSync('research/new').filter(f => f.endsWith('.json')).sort()) {
  const rec = rd('research/new/' + f), problems = [], slug = rec.slug || f.replace(/\.json$/, '');
  if (applied.new[slug]) continue;
  const need = (k, ok) => { if (!ok(rec[k])) problems.push('bad or missing ' + k); };
  const str = x => typeof x === 'string' && x.trim().length > 2;
  ['title', 'hook', 'anchor', 'certainty'].forEach(k => need(k, str));
  need('theme', x => THEMES.has(x)); if (rec.group !== 'lead') need('type', x => TYPES.has(x)); need('mode', x => MODES.has(x)); need('party', x => PARTIES.has(x));
  need('region', x => regions.has(x)); need('minutes', x => Number.isInteger(x) && x >= 3 && x <= 120); need('clock', str); need('kind', str);
  need('steps', x => Array.isArray(x) && x.length >= 1 && x.length <= 12 && x.every(s => typeof s === 'string' && s.length > 8 && s.length < 600));
  need('sources', x => Array.isArray(x) && x.length >= 1);
  const dup = existing.get(norm(rec.title)); if (dup) problems.push('duplicate of existing ' + dup);
  const ver = computeVerification(rec, problems); // also folds read/unreadable pages into rec.sources
  const pins = [];
  for (const p of rec.pins || []) {
    if (!places.has(p.id)) { problems.push('unknown place id ' + p.id); continue; }
    const label = (p.label || places.get(p.id).name).slice(0, 120), kind = p.kind === 'area' ? 'area' : 'landmark';
    if (p.id.startsWith('L')) pins.push(lm(p.id, label, kind));
    else { const q = qRecord(p.id); if (q) pins.push({ ...q, label }); else problems.push('place ' + p.id + ' is not a GTADB landmark and has no known map record'); }
  }
  const fatal = problems.filter(p => !p.startsWith('claims to have read a blocked'));
  if (fatal.length) { rows.push([slug, 'REJECTED', fatal.join('; ')]); continue; }
  let group = rec.group === 'lead' ? 'lead' : 'guide', why = '';
  if (group === 'guide' && ver.status !== 'verified') { group = 'lead'; why = `downgraded (${ver.status})`; }
  if (group === 'guide' && pins.length === 0) { group = 'lead'; why = 'downgraded (no map pin)'; }
  const id = 'n' + String(nextN++).padStart(2, '0');
  const guide = { id, title: rec.title, theme: rec.theme, region: rec.region, minutes: rec.minutes, clock: rec.clock, party: rec.party, hook: rec.hook, anchor: rec.anchor,
    prep: rec.prep || '', steps: rec.steps, finish: rec.finish || '', retry: rec.retry || '', sources: [...new Set(rec.sources)], kind: group === 'lead' ? 'Reference lead' : rec.kind,
    certainty: rec.certainty, mode: rec.mode, followups: [], type: group === 'lead' ? 'Lead' : rec.type, verification: ver };
  if (rec.spoiler) guide.spoiler = rec.spoiler;
  if (rec.sessionExcluded || group === 'lead') guide.sessionExcluded = !!rec.sessionExcluded;
  if (group === 'lead') { guide.reference = true; delete guide.sessionExcluded; }
  rows.push([slug, id + ' ' + group.toUpperCase() + ' ' + ver.status, `${pins.length} pin(s), ${ver.conflicts.length} conflict(s)${why ? ', ' + why : ''}${problems.length ? ' | warn: ' + problems.join('; ') : ''}`]);
  if (!dry) {
    wr(`content/guides/${id}.json`, { group: group === 'lead' ? 'references' : 'routes', guide, maps: pins.length ? pins : null, anchor: null, links: null });
    order[group === 'lead' ? 'references' : 'routes'].push(id);
    applied.new[slug] = id; existing.set(norm(rec.title), id);
  }
}
if (!dry) { wr('content/order.json', order); wr('research/applied.json', applied); }
console.table(rows.map(([a, b, c]) => ({ record: a, result: b, detail: c })));
console.log(dry ? '(dry run, nothing written)' : `applied; ${rows.filter(r => !r[1].startsWith('REJECTED')).length} written, ${rows.filter(r => r[1].startsWith('REJECTED')).length} rejected`);
