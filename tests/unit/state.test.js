import { describe, it, expect } from 'vitest';
import { D, byId, model } from './helpers.js';

const { cleanState, defaults } = model;
const guide = D.routes.find(r => D.questMaps[r.id]?.length && r.steps.length >= 2);
const fit = D.fits[0];

describe('cleanState (progress migration)', () => {
  it('returns full defaults for empty or garbage input', () => {
    for (const bad of [null, undefined, {}, 'x', 42, []]) expect(cleanState(bad)).toMatchObject({ saved: [], done: [], remote: true, level: 'Guide' });
  });
  it('keeps valid ids and drops unknown ones', () => {
    const s = cleanState({ saved: [guide.id, 'ghost', guide.id], done: [fit.id], hidden: ['nope'] });
    expect(s.saved).toEqual([guide.id]);
    expect(s.done).toEqual([fit.id]);
    expect(s.hidden).toEqual([]);
  });
  it('validates step indexes against the guide', () => {
    const s = cleanState({ steps: { [guide.id]: [0, 1, 99, -1, 1.5, 'a'], ghost: [0] } });
    expect(s.steps[guide.id]).toEqual([0, 1]);
    expect(s.steps.ghost).toBeUndefined();
  });
  it('accepts only well-formed owned-item keys', () => {
    expect(cleanState({ bought: ['f1-2', 'f1-', '../x', 5, 'f10-0'] }).bought).toEqual(['f1-2', 'f10-0']);
  });
  it('rejects preference values of the wrong type or unknown keys', () => {
    const s = cleanState({ prefs: { minutes: 30, theme: 'Music', evil: 'x', exclude: 'yes' } });
    expect(s.prefs.minutes).toBe('All');          // number where a string is expected
    expect(s.prefs.theme).toBe('Music');
    expect(s.prefs.exclude).toBe(true);           // string where a boolean is expected
    expect(s.prefs.evil).toBeUndefined();
  });
  it('sanitises accessibility, level and period settings', () => {
    const s = cleanState({ level: 'Cheat', period: 'Dusk', large: 1, contrast: 'y' });
    expect(s).toMatchObject({ level: 'Guide', period: 'Flexible', large: true, contrast: true, quiet: false });
  });
  it('caps and de-duplicates recent items and collections', () => {
    const ids = D.routes.slice(0, 30).map(r => r.id);
    const s = cleanState({ recent: ids, lists: [{ name: 'x'.repeat(100), ids: [ids[0], ids[0], 'ghost'] }, { name: 5 }] });
    expect(s.recent.length).toBe(16);
    expect(s.lists).toHaveLength(1);
    expect(s.lists[0].name.length).toBe(48);
    expect(s.lists[0].ids).toEqual([ids[0]]);
  });
  it('is idempotent, so export → import never drifts', () => {
    const once = cleanState({ saved: [guide.id], done: [guide.id], steps: { [guide.id]: [0] }, bought: ['f0-0'], level: 'Reveal', large: true, recent: [guide.id] });
    expect(cleanState(once)).toEqual(once);
  });
  it('does not mutate the shared defaults', () => {
    const s = cleanState({ saved: [guide.id] });
    s.saved.push('x');
    expect(defaults.saved).toEqual([]);
    expect(cleanState({}).saved).toEqual([]);
  });
});
