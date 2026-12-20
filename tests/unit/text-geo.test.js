import { describe, it, expect } from 'vitest';
import { norm, searchText, searchTerms } from '../../src/lib/text.js';
import { dist, fullBearing, ATLAS_M_PER_UNIT } from '../../src/lib/geo.js';

describe('text', () => {
  it('strips diacritics, case and punctuation', () => {
    expect(searchText("Café  Déjà-Vu!")).toBe('cafe deja vu');
    expect(norm("De'Luge Swimwear")).toBe('delugeswimwear');
  });
  it('splits into terms and drops empties', () => {
    expect(searchTerms('  ghost,, lady ')).toEqual(['ghost', 'lady']);
    expect(searchTerms('')).toEqual([]);
    expect(searchTerms(null)).toEqual([]);
  });
});

describe('geo', () => {
  const a = { x: 0, y: 0 };
  it('scales map units to metres', () => {
    expect(dist(a, { x: 3, y: 4 })).toBe(5 * ATLAS_M_PER_UNIT);
  });
  it('describes straight-line bearings in plain words', () => {
    expect(fullBearing(a, { x: 1000, y: 0 })).toBe('8.0 km east');
    expect(fullBearing(a, { x: 0, y: -100 })).toBe('800 m north');
    expect(fullBearing(a, { x: 0.5, y: 0 })).toBe('at essentially the same mapped point');
  });
});
