// One-off migration (already applied; kept for provenance).
// Splits the 241 "Quick discovery" entries:
//   - 187 whose prep/finish/retry text is shared with >=2 others (and have 2 steps, no payoff)
//     are templated map pins -> content/pois.json (lean records; ids unchanged so progress survives)
//   - 54 hand-written ones stay as guides and get a specific `kind`
// and gives every guide a normalised `type` (6 values).
import fs from 'node:fs';
const rd = f => JSON.parse(fs.readFileSync(f, 'utf8')), wr = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n');
if (fs.existsSync('content/pois.json')) throw new Error('Migration already applied.');
const order = rd('content/order.json');
const entries = Object.fromEntries([...order.routes, ...order.references].map(id => [id, rd(`content/guides/${id}.json`)]));
const quick = order.routes.map(id => entries[id]).filter(e => e.guide.kind === 'Quick discovery');
const sig = e => [e.guide.prep, e.guide.finish, e.guide.retry].join('\u0001'), count = {};
quick.forEach(e => count[sig(e)] = (count[sig(e)] || 0) + 1);
const isPoi = e => count[sig(e)] >= 3 && e.guide.steps.length === 2 && !e.guide.spoiler;

const kindToType = { 'Side story': 'Side mission', 'Secret mission': 'Side mission', 'Chance side mission': 'Side mission', 'Repeatable job': 'Side mission', 'Investigation': 'Side mission',
  'Puzzle': 'Mystery', 'Puzzle / encounter': 'Mystery', 'Multi-stage puzzle': 'Mystery', 'Community mystery': 'Mystery', 'Open mystery': 'Mystery', 'Search area': 'Mystery', 'Long expedition': 'Mystery',
  'Chance encounter': 'Encounter', 'Multi-stage encounter': 'Encounter', 'Hidden interaction': 'Encounter', 'Local interaction': 'Encounter', 'Date / dialogue': 'Encounter', 'Return visit': 'Encounter',
  'Side activity': 'Activity', 'Music discovery': 'Activity', 'Film location': 'Activity', 'Car hunt': 'Collectible' };
const categoryTo = { 'Easter eggs': ['Easter egg', 'Easter egg'], 'Activities': ['Activity', 'Activity'], 'Underwater': ['Activity', 'Underwater discovery'], 'Together': ['Encounter', 'Paired encounter'],
  'Flamingos': ['Collectible', 'Collectible card'], 'Chance encounters': ['Encounter', 'Chance encounter'], 'Interiors': ['Easter egg', 'Interior'], 'Locals': ['Encounter', 'Local encounter'],
  'Wildlife': ['Encounter', 'Wildlife sighting'], 'Gear': ['Collectible', 'Gear find'], 'Rare rides': ['Collectible', 'Rare ride'] };

const pois = [], summary = { poi: 0, keptQuick: 0, typed: {} };
for (const id of order.routes.slice()) {
  const e = entries[id], g = e.guide;
  if (g.kind === 'Quick discovery' && isPoi(e)) {
    const { prep, steps, finish, retry, clock, party, mode, kind, mapPhoto, ...rest } = g;
    pois.push({ ...rest, ...(mapPhoto ? { mapPhoto } : {}), note: steps[1], maps: e.maps });
    fs.rmSync(`content/guides/${id}.json`);
    order.routes = order.routes.filter(x => x !== id); summary.poi++;
    continue;
  }
  if (g.kind === 'Quick discovery') {
    const m = categoryTo[g.category]; if (!m) throw new Error('No mapping for category ' + g.category + ' on ' + id);
    [g.type, g.kind] = m; summary.keptQuick++;
  } else { g.type = kindToType[g.kind]; if (!g.type) throw new Error('No type for kind ' + g.kind + ' on ' + id); }
  summary.typed[g.type] = (summary.typed[g.type] || 0) + 1;
  wr(`content/guides/${id}.json`, e);
}
for (const id of order.references) { const e = entries[id]; e.guide.type = 'Lead'; wr(`content/guides/${id}.json`, e); }
wr('content/pois.json', pois); wr('content/order.json', order);
console.log({ ...summary, pois: pois.length, guides: order.routes.length, leads: order.references.length });
