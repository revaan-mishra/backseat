import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { D, planner, byId } from './helpers.js';

const guides = [...D.routes, ...D.references];
const ids = new Set(guides.map(g => g.id));
const anyId = new Set([...ids, ...D.pois.map(p => p.id)]);   // shelves may point at guides or map stops

describe('content/ source files', () => {
  it('has one file per guide, named after its id, in catalogue order', () => {
    const files = fs.readdirSync('content/guides').map(f => f.replace(/\.json$/, '')).sort();
    expect(files).toEqual([...ids].sort());
    for (const id of ids) expect(JSON.parse(fs.readFileSync(`content/guides/${id}.json`, 'utf8')).guide.id).toBe(id);
  });
  it('no longer ships the unused links/trails tables', () => {
    expect(D.links).toBeUndefined();
    expect(D.trails).toBeUndefined();
    expect(fs.existsSync('content/trails.json')).toBe(false);
  });
  it('keeps orphaned source links as a research backlog instead of discarding them', () => {
    const backlog = JSON.parse(fs.readFileSync('content/research-backlog.json', 'utf8'));
    expect(backlog.length).toBe(8);
    for (const b of backlog) { expect(new URL(b.url).protocol).toBe('https:'); expect(ids.has(b.id)).toBe(false); }
  });
  it('no guide lists the same source twice', () => {
    for (const g of guides) expect(new Set(g.sources).size, g.id).toBe((g.sources || []).length);
  });
});

describe('editorial collections', () => {
  const { shelves, featured, related } = D.collections;
  it('every shelf, featured pick and related link resolves to a real guide', () => {
    expect(shelves.length).toBe(14);
    for (const s of shelves) for (const id of s.ids) expect(anyId.has(id), `${s.name}: ${id}`).toBe(true);
    for (const id of featured) expect(ids.has(id)).toBe(true);
    for (const [from, [to]] of Object.entries(related)) { expect(anyId.has(from)).toBe(true); expect(anyId.has(to)).toBe(true); }
  });
  it('featured guides outrank an otherwise identical guide', () => {
    const { rank } = planner;
    const pick = byId[featured[0]], clone = { ...pick, id: 'zzz-not-featured' };
    D.questMaps[clone.id] = D.questMaps[pick.id];
    expect(rank(pick)).toBeGreaterThan(rank(clone));
    delete D.questMaps[clone.id];
  });
});

describe('explicit special cases (formerly hard-coded ids)', () => {
  it('a guide flagged sessionExcluded is never planned', () => {
    const flagged = guides.filter(g => g.sessionExcluded);
    expect(flagged.length).toBeGreaterThan(0);
    const cfg = planner.sanitizeSessionConfig({ minutes: 90 });
    for (const g of flagged) expect(planner.sessionEligible(g, cfg)).toBe(false);
  });
  it('an outfit can point at its unlock guide', () => {
    const f = D.fits.filter(x => x.unlockGuide);
    expect(f.length).toBeGreaterThan(0);
    for (const x of f) expect(ids.has(x.unlockGuide)).toBe(true);
  });
});

describe('regions', () => {
  const { regions, aliases } = JSON.parse(fs.readFileSync('content/regions.json', 'utf8'));
  it('every guide uses a canonical region; aliases are fully merged', () => {
    for (const g of guides) expect(regions, g.id).toContain(g.region);
    for (const alias of Object.keys(aliases)) expect(guides.some(g => g.region === alias)).toBe(false);
  });
});

describe('hand-edited puzzle data', () => {
  it('the 2002 portal chain keeps its 12 switches, in the order both guides agree on', () => {
    const steps = D.routes.find(g => g.id === 'x03').steps;
    const chain = steps.slice(1, 13).map(t => t.match(/: (\w+) (button|lever)\.$/)).map(m => m && m[1]);
    expect(chain).toEqual(['D', 'D', 'dot', 'A', 'dot', 'A', 'A', 'A', 'dot', 'W', 'D', 'W']);
    expect(new Set(steps.slice(1, 13).map(t => t.split(/[:(]/)[0].trim())).size).toBe(12);
  });
});
