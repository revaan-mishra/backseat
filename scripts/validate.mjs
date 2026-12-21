// Content validation. Run: npm run validate. Ported from validate.cjs, now reading content/.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildCatalogue } from './build-content.mjs';

const data = buildCatalogue();
const routes = [...data.routes, ...data.references], ids = new Set(), points = new Set();
const unique = id => { assert(id && !ids.has(id), 'Invalid or duplicate ID ' + id); ids.add(id); };
const https = u => assert(new URL(u).protocol === 'https:', 'Invalid source ' + u);

for (const [id, name, x, y] of data.places) {
  unique(id); points.add(id);
  assert(name && Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 2304 && y >= 0 && y <= 2816, 'Invalid position ' + id);
}
for (const item of [...routes, ...data.pois, ...data.fits, ...data.scenes]) unique(item.id);

for (const r of routes) {
  assert(r.steps.length && r.title && r.minutes > 0, r.id);
  if (!r.reference) assert(data.questMaps[r.id]?.length, 'No map ' + r.id);
  for (const link of r.sources || []) https(link);
  if (r.hints) {
    assert(Array.isArray(r.hints) && r.hints.length === r.steps.length, r.id + ' hints must align with steps');
    assert(r.verification?.status === 'verified', r.id + ' hints only on verified guides');
    r.hints.forEach((t, i) => { if (t) assert(Array.isArray(t) && t.length === 2 && t.every(v => typeof v === 'string' && v.length > 8) && t[0] !== t[1] && !t.includes(r.steps[i]), r.id + ' bad hint at step ' + i); });
  }
}
const mapped = [...routes, ...data.pois];
for (const [id, ms] of Object.entries(data.questMaps)) {
  assert(mapped.some(x => x.id === id), 'Map for unknown guide or point ' + id);
  for (const m of ms) {
    assert(points.has(m.id) && (!m.near || points.has(m.near)), id + ' broken map');
    assert(['area', 'point', 'landmark'].includes(m.kind), id + ' precision');
    assert(!m.conflict && (m.cross ?? 0) <= 100 && (m.offset ?? 0) <= 100, id + ' source conflict');
    https(m.url);
  }
}
for (const f of data.fits) { https(f.url); if (f.photo) https(f.photo); assert(f.items.length, f.id); }
for (const sc of data.scenes) assert(data.fits.some(f => f.id === sc.fit) && sc.stops.every(id => data.routes.some(r => r.id === id)), sc.id);
// Editorial data lives in content/collections.json and must point at real guides.
const TYPES = ['Side mission', 'Easter egg', 'Mystery', 'Collectible', 'Activity', 'Encounter'];
for (const r of data.routes) assert(TYPES.includes(r.type), `Guide ${r.id} has type "${r.type}"`);
for (const r of data.references) assert(r.type === 'Lead', `Lead ${r.id} has type "${r.type}"`);
// Verification records: what was read, how many independent sources agree, and what conflicts.
const STATUSES = ['verified', 'agreed', 'single-source', 'disputed', 'unconfirmed'], verifiedCount = {};
for (const r of routes) {
  const v = r.verification; if (!v) continue;
  assert(STATUSES.includes(v.status), `${r.id}: bad verification status "${v.status}"`);
  assert(/^\d{4}-\d{2}-\d{2}$/.test(v.checked), r.id + ': verification.checked must be YYYY-MM-DD');
  if (v.status !== 'unconfirmed') assert(Array.isArray(v.read) && v.read.length >= 1, r.id + ': verification.read lists the pages actually read');
  assert(Array.isArray(v.read), r.id + ': verification.read must be an array');
  for (const u of [...v.read, ...(v.unreadable || [])]) { https(u); assert(r.sources.includes(u), `${r.id}: ${u} is read/unreadable but not in sources[]`); }
  if (v.status === 'unconfirmed') assert(v.independent === 0, r.id + ': unconfirmed means 0 supporting sources');
  else assert(Number.isInteger(v.independent) && v.independent >= 1 && v.independent <= v.read.length, r.id + ': independent must be 1..pages read');
  assert(Array.isArray(v.conflicts) && v.conflicts.every(c => typeof c === 'string' && c.length > 8), r.id + ': conflicts must be descriptive strings');
  if (v.status === 'verified') assert(v.independent >= 2, r.id + ': "verified" needs 2+ independent sources');
  if (v.status === 'single-source') assert(v.independent === 1, r.id + ': single-source means exactly one');
  verifiedCount[v.status] = (verifiedCount[v.status] || 0) + 1;
}
// Points of interest: lean, mapped, sourced. Never carry guide-only fields (that is what makes a guide a guide).
for (const p of data.pois) {
  assert(p.title && p.hook && p.note && p.category && p.region && p.minutes > 0, 'Incomplete point of interest ' + p.id);
  assert(data.questMaps[p.id]?.length === 1, 'Point of interest needs exactly one map pin: ' + p.id);
  assert(!p.steps && !p.prep && !p.finish && !p.retry, p.id + ' has guide-only fields');
  assert(p.sources?.length, 'No source for ' + p.id);
  for (const u of p.sources) https(u);
}
const col = data.collections, guideIds = new Set([...routes, ...data.pois].map(r => r.id));
assert(col.featured.every(id => guideIds.has(id)), 'featured references an unknown guide');
for (const s of col.shelves) { assert(s.name && s.why && s.ids.length, 'Empty shelf ' + s.name); assert(s.ids.every(id => guideIds.has(id)), 'Shelf ' + s.name + ' references an unknown guide'); }
for (const [from, [to, note]] of Object.entries(col.related)) assert(guideIds.has(from) && guideIds.has(to) && note, 'Bad related link ' + from);
for (const f of data.fits) if (f.unlockGuide) assert(guideIds.has(f.unlockGuide), f.id + ' unlockGuide');
// Region names come from one list; aliases are normalised, anything else must be added deliberately.
const regions = JSON.parse(fs.readFileSync('content/regions.json', 'utf8'));
for (const r of [...routes, ...data.pois]) assert(regions.regions.includes(r.region), 'Unknown region "' + r.region + '" on ' + r.id + (regions.aliases[r.region] ? ' (use "' + regions.aliases[r.region] + '")' : ''));
for (const r of routes) for (const u of r.sources || []) assert(!r.sources.some((v, i) => v === u && r.sources.indexOf(v) !== i), 'Duplicate source on ' + r.id);

const flamingos = data.routes.filter(r => r.category === 'Flamingos');
assert.equal(flamingos.length, 24);
assert.equal(new Set(flamingos.map(r => r.title)).size, 24);
const matched = new Set();
for (const card of flamingos) {
  const [m] = data.questMaps[card.id];
  assert(m.sourceKey.startsWith('card-vice-city-flamingos-') && m.other.startsWith('game:cards-flamingos-'), card.id);
  assert(!matched.has(m.other) && m.cross >= 0 && m.cross <= 32, card.id);
  matched.add(m.other);
  assert(card.steps.length >= 2 && card.prep && card.retry && card.spoiler, card.id);
}
console.log(`Verification: ${JSON.stringify(verifiedCount)} of ${data.routes.length} guides.`);
console.log(`Validated ${data.routes.length} guides, ${data.pois.length} points of interest, ${data.references.length} leads, ${points.size} positions, ${data.fits.length} outfits, ${data.scenes.length} scenes, ${col.shelves.length} shelves; 24 Flamingos verified.`);
