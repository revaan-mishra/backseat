import { describe, it, expect } from 'vitest';
import { progressOverview } from '../../src/lib/progress.js';

const routes = [
  { id: 'a', type: 'Mystery' }, { id: 'b', type: 'Mystery' }, { id: 'c', type: 'Side mission' }, { id: 'd', type: 'Strange' },
];
const pois = [{ id: 'p1' }, { id: 'p2' }];

describe('progressOverview', () => {
  it('counts done items per category and overall', () => {
    const o = progressOverview(routes, pois, ['a', 'c', 'p1', 'ghost-id']);
    expect(o.rows.find(r => r.label === 'Mysteries')).toEqual({ label: 'Mysteries', done: 1, total: 2 });
    expect(o.rows.find(r => r.label === 'Side missions')).toEqual({ label: 'Side missions', done: 1, total: 1 });
    expect(o.rows.find(r => r.label === 'Points of interest')).toEqual({ label: 'Points of interest', done: 1, total: 2 });
    expect(o.all).toEqual({ done: 3, total: 6 });
    expect(o.percent).toBe(50);
  });
  it('ignores unknown ids, hides empty categories, handles nothing', () => {
    expect(progressOverview([], [], []).percent).toBe(0);
    expect(progressOverview(routes, pois, []).rows.some(r => r.label === 'Activities')).toBe(false);
    expect(progressOverview(routes, pois, []).rows.some(r => r.label === 'Other guides')).toBe(true);
  });
});
