// Score Planner logic: target classification, getaway points, loot ledger and fresh-look picks.
import { dist } from './geo.js';

export const TARGET_KINDS = ['Bank', 'Jeweller', 'Store', 'Diner', 'Gas station'];

const RULES = {
  Bank: /\b(bank|credit union|lombank|fleeca)\b/i,
  Jeweller: /jewel|gems|diamond|pawn/i,
  Store: /liquor|convenience|24\/7|quick stop|mini ?mart|dollar store|corner store/i,
  Diner: /\b(diner|waffles?|burger|pizza|chicken|taco|cafe|grill)\b/i,
  'Gas station': /\b(gas|fuel|xero|arrow|ltd)\b.*\b(station|stop)\b|\bgas (station|stop)\b/i,
};
const NOT_A_TARGET = /parking|car park|garage|metro|station platform|welcome|visitor|mail|coast guard|wine|food bank|blood|park\b/i;
const unusable = p => p.tags.some(t => t === 'closed' || t === 'demolished' || t === 'unconfirmed');

export function classifyTarget(place) {
  if (unusable(place) || NOT_A_TARGET.test(place.name) && !/\bgas (station|stop)\b/i.test(place.name)) return null;
  return TARGET_KINDS.find(k => RULES[k].test(place.name)) ?? null;
}

export function targetsByKind(gaz, kind, from = null) {
  const list = gaz.filter(p => classifyTarget(p) === kind);
  return from ? list.sort((a, b) => dist(a, from) - dist(b, from)) : list.sort((a, b) => a.name.localeCompare(b.name));
}

const WANTED = [
  ['Change your look', p => p.cats.includes('Style')],
  ['Swap or park the vehicle', p => /parking|car park|garage/i.test(p.name)],
  ['Wash the vehicle', p => /car ?wash/i.test(p.name)],
  ['Patch up', p => /hospital|medical/i.test(p.name)],
  ['Police to avoid', p => /police|sheriff|\bcpd\b/i.test(p.name)],
];

export function nearness(m) { return m < 400 ? 'very close' : m < 1200 ? 'close' : m < 3000 ? 'a drive away' : 'far'; }

// Nearest usable place for each need, measured in straight lines from the target.
export function getaway(target, gaz) {
  return WANTED.map(([label, test]) => {
    let best = null, bestD = Infinity;
    for (const p of gaz) {
      if (p === target || unusable(p) || !test(p)) continue;
      const d = dist(target, p);
      if (d < bestD) { best = p; bestD = d; }
    }
    return best ? { label, place: best, meters: Math.round(bestD), near: nearness(bestD) } : { label, place: null, meters: 0, near: '' };
  });
}

// --- Loot ledger -----------------------------------------------------------
export const BUCKETS = ['bank', 'cash', 'goods'];
export const emptyLoot = () => ({ bank: 0, cash: 0, goods: 0 });
const MAX = 1_000_000_000;
export function cleanLoot(v) {
  const out = emptyLoot();
  for (const k of BUCKETS) { const n = Math.floor(Number(v?.[k])); if (Number.isFinite(n) && n > 0) out[k] = Math.min(n, MAX); }
  return out;
}
export function changeLoot(loot, bucket, amount) {
  if (!BUCKETS.includes(bucket)) return loot;
  const n = Math.floor(Number(amount));
  if (!Number.isFinite(n)) return loot;
  return { ...loot, [bucket]: Math.min(MAX, Math.max(0, loot[bucket] + n)) };
}
export const atRisk = loot => loot.cash + loot.goods;          // only the bank balance is safe from a bust
export const depositCash = loot => ({ ...loot, bank: Math.min(MAX, loot.bank + loot.cash), cash: 0 });
export const sellGoods = (loot, received) => {                  // the player says what the fence paid; we never guess prices
  const n = Math.floor(Number(received));
  return Number.isFinite(n) && n >= 0 ? { ...loot, goods: 0, cash: Math.min(MAX, loot.cash + n) } : loot;
};

// --- Marked looks and rides -------------------------------------------------
export function cleanHot(v, validLookIds) {
  const looks = Array.isArray(v?.looks) ? [...new Set(v.looks.filter(id => typeof id === 'string' && validLookIds.has(id)))].slice(0, 30) : [];
  const rides = Array.isArray(v?.rides)
    ? [...new Set(v.rides.filter(r => typeof r === 'string').map(r => r.replace(/\s+/g, ' ').trim().slice(0, 40)).filter(Boolean))].slice(0, 12)
    : [];
  return { looks, rides };
}
// A look that is not marked, picked by seed so "another look" cycles; optional character filter.
export function freshLook(fits, hot, who = 'Either', seed = 0) {
  const pool = fits.filter(f => !hot.looks.includes(f.id) && (who === 'Either' || f.who === who || f.who === 'Duo'));
  return pool.length ? pool[((seed % pool.length) + pool.length) % pool.length] : null;
}
