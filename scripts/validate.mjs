// Content validation. Run: npm run validate. Ported from validate.cjs, now reading content/.
import assert from 'node:assert/strict';
import { buildCatalogue } from './build-content.mjs';

const data = buildCatalogue();
const routes = [...data.routes, ...data.references], ids = new Set(), points = new Set();
const unique = id => { assert(id && !ids.has(id), 'Invalid or duplicate ID ' + id); ids.add(id); };
const https = u => assert(new URL(u).protocol === 'https:', 'Invalid source ' + u);

for (const [id, name, x, y] of data.places) {
  unique(id); points.add(id);
  assert(name && Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 2304 && y >= 0 && y <= 2816, 'Invalid position ' + id);
}
for (const item of [...routes, ...data.fits, ...data.scenes]) unique(item.id);

for (const r of routes) {
  assert(r.steps.length && r.title && r.minutes > 0, r.id);
  if (!r.reference) assert(data.questMaps[r.id]?.length, 'No map ' + r.id);
  for (const link of r.sources || []) https(link);
}
for (const [id, ms] of Object.entries(data.questMaps)) {
  assert(routes.some(x => x.id === id), 'Map for unknown guide ' + id);
  for (const m of ms) {
    assert(points.has(m.id) && (!m.near || points.has(m.near)), id + ' broken map');
    assert(['area', 'point', 'landmark'].includes(m.kind), id + ' precision');
    assert(!m.conflict && (m.cross ?? 0) <= 100 && (m.offset ?? 0) <= 100, id + ' source conflict');
    https(m.url);
  }
}
for (const f of data.fits) { https(f.url); if (f.photo) https(f.photo); assert(f.items.length, f.id); }
for (const sc of data.scenes) assert(data.fits.some(f => f.id === sc.fit) && sc.stops.every(id => data.routes.some(r => r.id === id)), sc.id);
for (const [k, list] of Object.entries(data.trails)) assert(list.every(id => ids.has(id)), 'Trail ' + k + ' references unknown guide');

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
console.log(`Validated ${routes.length} discoveries, ${points.size} positions, ${data.fits.length} outfits, ${data.scenes.length} scenes, ${Object.keys(data.trails).length} trails; 24 Flamingos verified.`);
