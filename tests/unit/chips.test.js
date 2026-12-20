import { describe, it, expect } from 'vitest';
import { prepChips, sortChips } from '../../src/lib/chips.js';

describe('prepChips', () => {
  it('classifies phrases from real prep text', () => {
    const c = prepChips('Chapter 2 or later • alone (Jason or Lucia) • around or after 02:00');
    expect(c.map(x => x.kind)).toEqual(['Chapter', 'Who', 'Time']);
  });
  it('picks up gear and conditions', () => {
    const c = prepChips('Your own car (a bike did not work) • no wanted level • binoculars help');
    expect(c.map(x => x.kind)).toEqual(['Gear', 'Condition', 'Gear']);
  });
  it('flags missable guides and sorts warnings first', () => {
    const c = sortChips(prepChips('Night • one-time event, cannot be repeated'));
    expect(c[0]).toEqual({ kind: 'Warning', text: 'Can be missed' });
  });
  it('is empty-safe and skips long sentences', () => {
    expect(prepChips('')).toEqual([]);
    expect(prepChips(undefined)).toEqual([]);
    expect(prepChips('x'.repeat(200))).toEqual([]);
  });
});
