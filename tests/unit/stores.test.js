import { describe, it, expect } from 'vitest';
import { D, stores } from './helpers.js';

const { resolveStore, storeLocations, STORE_ALIASES } = stores;

describe('resolveStore', () => {
  it('resolves an explicit alias and filters by listed branch area', () => {
    const r = resolveStore('WHS - Downtown');
    expect(STORE_ALIASES.whs).toBeTruthy();
    expect(r.exact.length).toBeGreaterThan(0);
    for (const p of r.exact) expect(p.area.toLowerCase()).toContain('downtown');
  });
  it('treats an unspecified branch as a name match against every branch', () => {
    const r = resolveStore('WHS');
    expect(r.exact.length).toBeGreaterThan(resolveStore('WHS - Downtown').exact.length);
    expect(r.area).toBe('');
  });
  it('never substitutes another branch silently', () => {
    const r = resolveStore('WHS - Nowhere Special');
    expect(r.exact).toEqual([]);
    expect(r.alternatives.length).toBeGreaterThan(0);        // offered, but labelled as alternatives
    expect(storeLocations('WHS - Nowhere Special')).toEqual([]);
  });
  it('flags unlock / story sources instead of mapping them', () => {
    for (const s of ['Special unlock', 'See creator for unlock', 'Story reward', 'Unknown']) {
      const r = resolveStore(s);
      expect(r.isUnlock).toBe(true);
      expect(r.exact).toEqual([]);
    }
  });
  it('returns nothing for an unknown shop, and is cached', () => {
    const r = resolveStore('Definitely Not A Shop');
    expect(r.exact).toEqual([]); expect(r.alternatives).toEqual([]);
    expect(resolveStore('Definitely Not A Shop')).toBe(r);
  });
  it('sorts usable branches ahead of closed or unconfirmed ones', () => {
    const r = resolveStore('WHS');
    const flags = r.exact.map(p => Boolean(stores && p.tags.some(t => ['unconfirmed', 'closed', 'demolished'].includes(t))));
    expect(flags).toEqual([...flags].sort((a, b) => Number(a) - Number(b)));
  });
  it('handles every store string in the outfit catalogue without throwing', () => {
    let mapped = 0, total = 0;
    for (const f of D.fits) for (const item of f.items) for (const s of new Set(item[2].split(', ').filter(Boolean))) { total++; if (resolveStore(s).exact.length) mapped++; }
    expect(total).toBeGreaterThan(100);
    expect(mapped / total).toBeGreaterThan(0.5);               // coverage floor; raise as the Atlas improves
  });
});
