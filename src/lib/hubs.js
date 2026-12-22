// The Library: type-first hubs over the catalogue. Pure functions, no DOM.
// A hub is a kind of thing you hunt for (cars, cards, weapons...) rather than a mood.

const CAR_KINDS = /^(car hunt|rare ride|standout vehicle)/i;
const VEHICLE_WORDS = /\b(car|cars|coupe|sedan|truck|van|pickup|bike|motorcycle|moped|helicopter|chopper|boat|airboat|jet ?ski|supercar|muscle|roadster|limousine|hearse|taxi|bus|trailer|vehicle|ride)\b/i;
const CAR_SOURCE = /hidden-cars|car-location|rare-car|vehicle/i;
const NOT_CAR = /^(outfit unlock|weapon find|collectible card|robbery guide)/i;

export function isCar(x) {
  if (!x || x.category === 'Flamingos' || NOT_CAR.test(x.kind || '') || /wish list/i.test(x.title || '')) return false;
  if (CAR_KINDS.test(x.kind || '') || x.category === 'Rare rides') return true;
  if (x.theme !== 'Cinema & cars') return false;
  const text = (x.title || '') + ' ' + (x.hook || '');
  return (x.sources || []).some(u => CAR_SOURCE.test(u)) || VEHICLE_WORDS.test(text) && /\b(find|locat|spawn|steal|drive|unlock|hidden|garage)\b/i.test(text + ' ' + (x.anchor || ''));
}

export const HUBS = [
  { id: 'Cars', label: 'Cars & vehicles', blurb: 'Every hidden and rare ride', glyph: 'Cinema & cars', accent: '#f7bd87', test: isCar },
  { id: 'Cards', label: 'Flamingo cards', blurb: 'Collectible cards by colour', glyph: 'map', accent: '#ff8fb1', test: x => x.category === 'Flamingos' },
  { id: 'Weapons', label: 'Weapons', blurb: 'Hidden guns and stashes', glyph: 'Odd jobs', accent: '#ffb27a', test: x => x.kind === 'Weapon find' },
  { id: 'Eggs', label: 'Easter eggs', blurb: 'Secrets, puzzles and odd details', glyph: 'Supernatural', accent: '#c9b4ff', test: x => x.type === 'Easter egg' || x.type === 'Mystery' || x.category === 'Easter eggs' },
  { id: 'Encounters', label: 'Encounters', blurb: 'Chance meetings and wildlife', glyph: 'Hidden places', accent: '#b5e2d4', test: x => x.type === 'Encounter' || ['Wildlife', 'Chance encounters', 'Locals', 'Together'].includes(x.category) },
  { id: 'Stories', label: 'Side stories', blurb: 'People, quests and questlines', glyph: 'Odd jobs', accent: '#ff9f80', test: x => x.mode === 'Side stories' || x.type === 'Side mission' },
  { id: 'Leads', label: 'Leads', blurb: 'Less certain finds to chase', glyph: 'Hidden places', accent: '#a9b8bb', test: x => x.reference || x.type === 'Lead' },
  { id: 'More', label: 'More finds', blurb: 'Activities, gear and one-offs', glyph: 'Slow living', accent: '#9fd0e8', test: () => true },
];

// Every item belongs to exactly one hub: the first whose test it passes.
export function hubOf(x) { return HUBS.find(h => h.test(x)) || HUBS[HUBS.length - 1]; }
export function hubItems(hub, items) { return items.filter(x => hubOf(x).id === hub.id); }

// Overview used by Saved: one row per hub plus the total, all from the same assignment as the Library.
export function hubOverview(items, done) {
  const seen = new Set(done), rows = HUBS.map(h => ({ id: h.id, label: h.label, done: 0, total: 0 }));
  for (const x of items) { const r = rows.find(r => r.id === hubOf(x).id); r.total++; if (seen.has(x.id)) r.done++; }
  const list = rows.filter(r => r.total > 0), all = list.reduce((a, r) => ({ done: a.done + r.done, total: a.total + r.total }), { done: 0, total: 0 });
  return { rows: list, all, percent: all.total ? Math.round(all.done / all.total * 100) : 0 };
}

const VEHICLE_OVERRIDES = {
  'Moses’ wanted cars': { livery: '', model: 'Moses’ wanted cars', kind: 'Story reward' },
  'Montana’s convertible and shirt': { livery: '', model: 'Montana’s convertible', kind: 'Movie & TV' },
  'Ghosts Exposed wagon': { livery: '', model: 'Ghosts Exposed wagon', kind: 'Movie & TV' },
  'Jurassic tour car': { livery: '', model: 'Jurassic tour car', kind: 'Movie & TV' },
  'The painted yacht on Dalton Island': { livery: '', model: 'Painted yacht', kind: 'Air & sea' },
  'The helicopter on a Tequesta roof': { livery: '', model: 'Rooftop helicopter', kind: 'Air & sea' },
  'Brian’s Penumbra FF': { livery: 'Brian’s', model: 'Penumbra FF', kind: 'Movie & TV' },
  'Rock tour runway': { livery: '', model: 'Rock tour vehicles', kind: 'Street' },
};

// "Gold Rope Infernus" -> { livery: "Gold Rope", model: "Infernus" }. Falls back to the whole title.
export function splitTitle(title) {
  const o = VEHICLE_OVERRIDES[String(title || '').trim()];
  if (o) return { livery: o.livery, model: o.model };
  const parts = String(title || '').trim().split(' · ');
  if (parts.length === 2) return { livery: parts[0], model: parts[1] };
  let core = String(title || '').trim().replace(/\s+(in|at|near|by|on|outside|under|inside|behind)\s.*$/i, '').replace(/^the\s+/i, '');
  const words = core.split(/\s+/);
  const last = words[words.length - 1] || '';
  if (words.length >= 2 && words.length <= 4 && /^[A-Z]/.test(last) && !/^(list|exit)$/i.test(last)) return { livery: words.slice(0, -1).join(' '), model: last };
  return { livery: '', model: core };
}

const KIND_RULES = [
  ['Air & sea', /\b(helicopter|chopper|plane|jet|boat|airboat|jet ?ski|yacht|submarine|seaplane)\b/i],
  ['Bikes', /\b(bike|motorcycle|moped|scooter|quad)\b/i],
  ['Movie & TV', /\b(film|movie|tv|series|show|cartoon|dom|brian|christine|nod|reference)\b/i],
  ['Story reward', /\b(mission|chapter|reward|story|robbery|wish list)\b/i],
  ['Exotic', /\b(exotic|supercar|emerus|infernus|zorrusso|tempesta|turismo|cheetah)\b/i],
];
export function carKind(x) {
  if (VEHICLE_OVERRIDES[x.title]?.kind) return VEHICLE_OVERRIDES[x.title].kind;
  const text = [x.title, x.hook, x.finish].join(' ');
  for (const [k, re] of KIND_RULES) if (re.test(text)) return k;
  return 'Street';
}

export function sortAZ(list) {
  return [...list].sort((a, b) => splitTitle(a.title).model.localeCompare(splitTitle(b.title).model) || a.title.localeCompare(b.title));
}

export function letterOf(x) {
  const c = splitTitle(x.title).model.trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : '#';
}

export function hubProgress(items, doneIds) {
  const done = new Set(doneIds), found = items.filter(x => done.has(x.id)).length;
  return { found, total: items.length, pct: items.length ? Math.round(found / items.length * 100) : 0 };
}

// Stroke-dash values for a progress ring of the given radius.
export function ringDash(pct, r = 15) {
  const c = 2 * Math.PI * r;
  return { circumference: Number(c.toFixed(2)), offset: Number((c * (1 - Math.max(0, Math.min(100, pct)) / 100)).toFixed(2)) };
}
