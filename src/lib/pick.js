// "Pick for you": a weighted random choice that favours what is new to you, near your start point and well confirmed,
// and avoids repeating recent suggestions. Pure: pass in the data and a random function.

export const RECENT_LIMIT = 40;

export function themeCounts(items, doneIds) {
  const done = new Set(doneIds), counts = {};
  for (const x of items) if (done.has(x.id)) counts[x.theme] = (counts[x.theme] || 0) + 1;
  return counts;
}

// ctx: { recent: string[], seen: string[], done: string[], last: item[], near: (item) => metres | null, allItems: item[] }
export function weightOf(x, ctx) {
  const counts = ctx.counts || themeCounts(ctx.allItems || [], ctx.done || []);
  let w = x.poi ? 0.06 : 1;
  w *= 0.6 + 1 / (1 + (counts[x.theme] || 0));
  const status = x.verification?.status;
  if (status === 'verified') w *= 1.25; else if (status === 'single-source' || status === 'unconfirmed') w *= 0.8;
  const d = ctx.near ? ctx.near(x) : null;
  if (d != null) w *= d < 1500 ? 1.8 : d < 4000 ? 1.3 : 1;
  const last = ctx.last || [];
  if (last.slice(-3).some(l => l.theme === x.theme)) w *= 0.25;
  if (last.length && last[last.length - 1].region === x.region) w *= 0.6;
  if ((ctx.seen || []).includes(x.id)) w *= 0.3;
  return w;
}

export function choose(pool, ctx, rng = Math.random) {
  if (!pool.length) return null;
  const recent = new Set(ctx.recent || []);
  let eligible = pool.filter(x => !recent.has(x.id));
  if (!eligible.length) { const lastFew = new Set((ctx.recent || []).slice(-5)); eligible = pool.filter(x => !lastFew.has(x.id)); }
  if (!eligible.length) eligible = pool;
  const counts = themeCounts(ctx.allItems || pool, ctx.done || []);
  const weights = eligible.map(x => Math.max(0.01, weightOf(x, { ...ctx, counts })));
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < eligible.length; i++) { r -= weights[i]; if (r <= 0) return eligible[i]; }
  return eligible[eligible.length - 1];
}

export function whyPicked(x, ctx) {
  const d = ctx.near ? ctx.near(x) : null;
  if (d != null && d < 4000) return (d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1) + ' km') + ' from your start point.';
  const counts = themeCounts(ctx.allItems || [], ctx.done || []);
  if ((ctx.done || []).length && !counts[x.theme]) return 'You haven’t done anything in ' + x.theme.toLowerCase() + ' yet.';
  if (x.verification?.status === 'verified') return 'Confirmed by independent sources.';
  return 'Something you haven’t opened yet.';
}

export function pushRecent(recent, id) {
  return [...(recent || []).filter(r => r !== id), id].slice(-RECENT_LIMIT);
}
