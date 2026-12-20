// Per-category completion, counted only against what this app's catalogue contains.
const LABELS = {
  'Side mission': 'Side missions', Encounter: 'Encounters', Mystery: 'Mysteries', 'Easter egg': 'Easter eggs',
  Collectible: 'Collectibles', Activity: 'Activities',
};
const ORDER = ['Side missions', 'Encounters', 'Mysteries', 'Easter eggs', 'Collectibles', 'Activities', 'Points of interest'];

export function progressOverview(routes, pois, done) {
  const seen = new Set(done);
  const rows = new Map(ORDER.map(l => [l, { label: l, done: 0, total: 0 }]));
  const add = (label, id) => {
    const r = rows.get(label) ?? rows.set(label, { label, done: 0, total: 0 }).get(label);
    r.total++; if (seen.has(id)) r.done++;
  };
  for (const r of routes) add(LABELS[r.type] ?? 'Other guides', r.id);
  for (const p of pois) add('Points of interest', p.id);
  const list = [...rows.values()].filter(r => r.total > 0);
  const all = list.reduce((a, r) => ({ done: a.done + r.done, total: a.total + r.total }), { done: 0, total: 0 });
  return { rows: list, all, percent: all.total ? Math.round((all.done / all.total) * 100) : 0 };
}
