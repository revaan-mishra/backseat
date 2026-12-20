import { describe, it, expect } from 'vitest';
import { D } from './helpers.js';
import { createPlaceIndex } from '../../src/lib/places.js';
import {
  classifyTarget, targetsByKind, getaway, nearness, emptyLoot, cleanLoot, changeLoot, atRisk, depositCash, sellGoods,
  cleanHot, freshLook, TARGET_KINDS,
} from '../../src/lib/score.js';

const { gaz } = createPlaceIndex(D);
const P = (name, extra = {}) => ({ id: name, name, x: 0, y: 0, cats: [], tags: [], ...extra });

describe('classifyTarget', () => {
  it('recognises the five target kinds by name', () => {
    expect(classifyTarget(P('Leonida National Bank'))).toBe('Bank');
    expect(classifyTarget(P('Marie Jewelry Shop'))).toBe('Jeweller');
    expect(classifyTarget(P('Three Sheets Liquor'))).toBe('Store');
    expect(classifyTarget(P('Red Raccoon Diner'))).toBe('Diner');
    expect(classifyTarget(P('Arrow Gas Station'))).toBe('Gas station');
  });
  it('rejects look-alikes and unusable places', () => {
    expect(classifyTarget(P('Corked Wine Bank'))).toBe(null);
    expect(classifyTarget(P('Leonida Credit Union Car Park'))).toBe(null);
    expect(classifyTarget(P('Old Bank', { tags: ['demolished'] }))).toBe(null);
    expect(classifyTarget(P('Fleeca Field Parking Garage'))).toBe(null);
  });
  it('finds real banks, stores and diners in the catalogue', () => {
    for (const k of TARGET_KINDS) expect(targetsByKind(gaz, k).length, k).toBeGreaterThan(3);
    expect(targetsByKind(gaz, 'Bank').some(p => p.name === 'Leonida National Bank')).toBe(true);
  });
});

describe('getaway', () => {
  const bank = gaz.find(p => p.name === 'Leonida National Bank');
  const g = getaway(bank, gaz);
  it('returns a nearest usable place for each need', () => {
    expect(g.map(x => x.label)).toContain('Change your look');
    for (const row of g) { expect(row.place).not.toBe(bank); if (row.place) { expect(row.meters).toBeGreaterThan(0); expect(row.place.tags).not.toContain('closed'); } }
    expect(g.find(x => x.label === 'Change your look').place.cats).toContain('Style');
  });
  it('is empty-safe', () => {
    const lone = P('Lone Bank');
    expect(getaway(lone, [lone]).every(r => r.place === null)).toBe(true);
  });
  it('describes distance in words', () => {
    expect([nearness(100), nearness(800), nearness(2000), nearness(9000)]).toEqual(['very close', 'close', 'a drive away', 'far']);
  });
});

describe('loot ledger', () => {
  it('adds, spends, and never goes negative', () => {
    let l = changeLoot(emptyLoot(), 'cash', 5000);
    l = changeLoot(l, 'goods', 2000);
    expect(atRisk(l)).toBe(7000);
    expect(changeLoot(l, 'cash', -99999).cash).toBe(0);
  });
  it('deposit moves cash to the bank; selling goods uses what the fence paid', () => {
    let l = { bank: 100, cash: 900, goods: 400 };
    l = sellGoods(l, 250);
    expect(l).toEqual({ bank: 100, cash: 1150, goods: 0 });
    l = depositCash(l);
    expect(l).toEqual({ bank: 1250, cash: 0, goods: 0 });
    expect(atRisk(l)).toBe(0);
  });
  it('ignores junk input', () => {
    expect(cleanLoot({ bank: 'x', cash: -5, goods: 12.9 })).toEqual({ bank: 0, cash: 0, goods: 12 });
    expect(cleanLoot(null)).toEqual(emptyLoot());
    expect(changeLoot(emptyLoot(), 'nope', 5)).toEqual(emptyLoot());
    expect(sellGoods({ bank: 0, cash: 0, goods: 5 }, 'abc').goods).toBe(5);
  });
});

describe('marked looks and rides', () => {
  const ids = new Set(D.fits.map(f => f.id));
  it('keeps valid, tidy entries only', () => {
    const h = cleanHot({ looks: [D.fits[0].id, 'ghost', D.fits[0].id], rides: ['  Black   sedan ', '', 5, 'x'.repeat(80)] }, ids);
    expect(h.looks).toEqual([D.fits[0].id]);
    expect(h.rides[0]).toBe('Black sedan');
    expect(h.rides[1].length).toBe(40);
  });
  it('never suggests a marked look and cycles through the rest', () => {
    const hot = { looks: D.fits.slice(0, 5).map(f => f.id), rides: [] };
    const seen = new Set();
    for (let i = 0; i < 20; i++) { const f = freshLook(D.fits, hot, 'Either', i); expect(hot.looks).not.toContain(f.id); seen.add(f.id); }
    expect(seen.size).toBeGreaterThan(5);
    expect(freshLook([], hot)).toBe(null);
  });
});
