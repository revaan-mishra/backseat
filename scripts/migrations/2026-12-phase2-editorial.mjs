// One-off migration (already applied; kept for provenance).
// - merges unused `links` into guide sources, parks orphaned links as a research backlog
// - drops the unnamed `trails`
// - lifts hard-coded editorial data out of app.js/planner.js into content/collections.json
// - normalises region names, and makes two special cases explicit data (sessionExcluded, unlockGuide)
import fs from 'node:fs';
const rd = f => JSON.parse(fs.readFileSync(f, 'utf8')), wr = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n');
if (!fs.existsSync('content/trails.json')) throw new Error('Migration already applied (content/trails.json is gone).');
const order = rd('content/order.json'), stray = rd('content/stray.json');
const ids = new Set([...order.routes, ...order.references]);
const app = fs.readFileSync('src/legacy/app.js', 'utf8'), planner = fs.readFileSync('src/lib/planner.js', 'utf8');
// Evaluate a literal that starts at `start` (ending in its opening bracket) and ends at the closing bracket that begins `end`.
const lit = (text, start, end) => { const i = text.indexOf(start); if (i < 0) throw new Error('missing ' + start); const j = text.indexOf(end, i); return new Function('return ' + text.slice(i + start.length - 1, j + 1))(); };

// 1. links -> sources; orphans -> backlog
let merged = 0;
for (const id of ids) {
  const f = `content/guides/${id}.json`, e = rd(f);
  if (e.links) { const src = e.guide.sources ??= []; if (!src.includes(e.links)) { src.push(e.links); merged++; } }
  delete e.links; wr(f, e);
}
const backlog = Object.entries(stray.links).map(([id, url]) => ({ id, url, note: 'Guide removed from the catalogue; source kept as a research lead.' }));
wr('content/research-backlog.json', backlog);
stray.links = {}; wr('content/stray.json', stray);
fs.rmSync('content/trails.json');

// 2. editorial data lifted out of code
const shelvesRaw = lit(app, 'const shelves=[', '].map(') ;
const shelves = []; const dropped = [];
for (const [name, raw, why] of shelvesRaw) {
  const resolved = raw.split(' ').map(x => /^\d+$/.test(x) ? 'dis-easter-egg-' + x : x);
  const keep = resolved.filter(x => ids.has(x)); dropped.push(...resolved.filter(x => !ids.has(x)));
  shelves.push({ name, why, ids: keep });
}
const featured = lit(planner, 'const first=[', '];').filter(x => ids.has(x));
const related = lit(app, 'const linked={', '};');
for (const [k, [to]] of Object.entries(related)) if (!ids.has(k) || !ids.has(to)) throw new Error('bad related ' + k);
wr('content/collections.json', { featured, shelves, related });

// 3. explicit special cases
{ const f = 'content/guides/r67.json', e = rd(f); e.guide.sessionExcluded = true; wr(f, e); }
{ const fits = rd('content/fits.json'), i = fits.findIndex(x => x.id === 'f78'); if (!ids.has('x03')) throw new Error('x03 missing'); fits[i].unlockGuide = 'x03'; wr('content/fits.json', fits); }

// 4. regions
const aliases = { 'Lummox County': 'Lummox', 'Watson Bay area': 'Watson Bay' };
const used = {};
for (const id of ids) {
  const f = `content/guides/${id}.json`, e = rd(f), r = e.guide.region;
  if (aliases[r]) { e.guide.region = aliases[r]; wr(f, e); }
  used[e.guide.region] = (used[e.guide.region] || 0) + 1;
}
wr('content/regions.json', { aliases, regions: Object.keys(used).sort() });
console.log({ merged, backlog: backlog.length, shelves: shelves.length, featured: featured.length, related: Object.keys(related).length, droppedShelfIds: dropped, regions: Object.keys(used).length });
