import { describe, it, expect, beforeEach } from 'vitest';
import { D, byId, planner, state, resetState } from './helpers.js';
import { dist } from '../../src/lib/geo.js';

const { buildSession, sanitizeSessionConfig, sessionEligible, sessionTravel, sessionTotal, cleanSession, replan, sessionPoint } = planner;
beforeEach(resetState);

const moods = ['All', 'Supernatural', 'Slow living', 'Easter eggs', 'Activities', 'Sightseeing', 'Side stories'];

describe('sanitizeSessionConfig', () => {
  it('falls back to safe defaults for junk input', () => {
    const c = sanitizeSessionConfig({ minutes: 7, mood: 'nope', clock: 'x', party: 'y', region: 'Atlantis', start: 'zzz' });
    expect(c).toMatchObject({ minutes: 30, mood: 'All', clock: 'Flexible', party: 'Either', region: 'All', start: '' });
  });
  it('keeps valid input', () => {
    expect(sanitizeSessionConfig({ minutes: 60, mood: 'Wildlife', clock: 'Night', party: 'Duo' })).toMatchObject({ minutes: 60, mood: 'Wildlife', clock: 'Night', party: 'Duo' });
  });
});

describe('buildSession', () => {
  for (const minutes of [15, 30, 60, 90]) for (const mood of moods) {
    it(`respects budget, stop cap and eligibility: ${minutes}m ${mood}`, () => {
      const c = sanitizeSessionConfig({ minutes, mood });
      const stops = buildSession(c);
      expect(stops.length).toBeLessThanOrEqual(3);
      expect(new Set(stops.map(s => s.id)).size).toBe(stops.length);
      expect(sessionTotal(stops)).toBeLessThanOrEqual(minutes);
      for (const s of stops) {
        expect(sessionEligible(byId[s.id], c)).toBe(true);
        expect(s.status).toBe('pending');
        expect(s.travel).toBeGreaterThanOrEqual(3);
      }
    });
  }
  it('produces some plan for a generous budget', () => {
    expect(buildSession(sanitizeSessionConfig({ minutes: 90 })).length).toBeGreaterThan(0);
  });
  it('never includes discovered or hidden guides', () => {
    const c = sanitizeSessionConfig({ minutes: 60 });
    const first = buildSession(c);
    state.done = [first[0].id]; state.hidden = first.slice(1).map(s => s.id);
    const again = buildSession(c).map(s => s.id);
    expect(again).not.toContain(first[0].id);
    for (const h of state.hidden) expect(again).not.toContain(h);
  });
  it('honours the exclude list', () => {
    const c = sanitizeSessionConfig({ minutes: 60 });
    const first = buildSession(c);
    const rest = buildSession(c, first.map(s => s.id));
    for (const s of rest) expect(first.map(f => f.id)).not.toContain(s.id);
  });
  it('keeps flamingo cards and underwater stops out of general plans', () => {
    for (const minutes of [30, 60, 90]) for (const s of buildSession(sanitizeSessionConfig({ minutes }))) {
      expect(['Flamingos', 'Underwater']).not.toContain(byId[s.id].category);
    }
  });
  it('plans a card run only when Flamingos is chosen', () => {
    const stops = buildSession(sanitizeSessionConfig({ minutes: 90, mood: 'Flamingos' }));
    expect(stops.length).toBeGreaterThan(0);
    for (const s of stops) expect(byId[s.id].category).toBe('Flamingos');
  });
  it('starts near a chosen pin when one is given', () => {
    const start = buildSession(sanitizeSessionConfig({ minutes: 60 }))[0];
    const p = sessionPoint(byId[start.id]);
    const c = sanitizeSessionConfig({ minutes: 60, start: p.id });
    const stops = buildSession(c);
    if (stops.length) expect(stops[0].travel).toBe(sessionTravel(p, sessionPoint(byId[stops[0].id])));
  });
});

describe('sessionEligible rules', () => {
  const general = sanitizeSessionConfig({ minutes: 90, mood: 'All' });
  const cards = D.routes.filter(r => r.category === 'Flamingos');
  const dives = D.routes.filter(r => r.category === 'Underwater');
  it('excludes every flamingo card from non-flamingo sessions', () => {
    expect(cards.length).toBe(24);
    for (const r of cards) expect(sessionEligible(r, general)).toBe(false);
    expect(cards.some(r => sessionEligible(r, sanitizeSessionConfig({ mood: 'Flamingos' })))).toBe(true);
  });
  it('excludes underwater stops unless explicitly requested', () => {
    for (const r of dives) expect(sessionEligible(r, general)).toBe(false);
    expect(dives.some(r => sessionEligible(r, sanitizeSessionConfig({ mood: 'Underwater' })))).toBe(true);
  });
  it('never offers conditional, unmapped or lead entries', () => {
    for (const r of D.references) expect(sessionEligible(r, general)).toBe(false);
    for (const r of D.routes.filter(r => r.conditional)) expect(sessionEligible(r, general)).toBe(false);
  });
  it('matches either interest when two are chosen', () => {
    const a = D.routes.find(r => sessionEligible(r, sanitizeSessionConfig({ mood: 'Easter eggs' })));
    expect(a).toBeTruthy();
    expect(sessionEligible(a, sanitizeSessionConfig({ mood: 'Wildlife', second: 'Easter eggs' }))).toBe(true);
  });
});

describe('points of interest in sessions', () => {
  it('guides win whenever one fits; pins only fill the gaps', () => {
    const c = sanitizeSessionConfig({ minutes: 90 });
    const stops = buildSession(c);
    const firstPin = stops.findIndex(s => byId[s.id].poi);
    if (firstPin >= 0) {
      // a pin was chosen, so no guide could have fit at that point
      const before = stops.slice(0, firstPin);
      const left = 90 - sessionTotal(before);
      const prev = before.length ? sessionPoint(byId[before.at(-1).id]) : undefined;
      for (const r of D.routes) if (sessionEligible(r, c) && !before.some(s => s.id === r.id)) {
        const fits = r.minutes + sessionTravel(prev, sessionPoint(r)) <= left && (!prev || dist(prev, sessionPoint(r)) <= 8000);
        expect(fits, r.id).toBe(false);
      }
    }
  });
  it('short sessions stay plannable using pins (15 min is mostly pins)', () => {
    const stops = buildSession(sanitizeSessionConfig({ minutes: 15 }));
    expect(stops.length).toBeGreaterThan(0);
  });
  it('the Quick stops interest plans pins only', () => {
    const stops = buildSession(sanitizeSessionConfig({ minutes: 60, mood: 'Quick stops' }));
    expect(stops.length).toBeGreaterThan(0);
    for (const s of stops) expect(byId[s.id].poi).toBe(true);
  });
  it('a saved session may contain pins', () => {
    const pin = D.pois.find(p => D.questMaps[p.id]?.length);
    expect(cleanSession({ stops: [{ id: pin.id, travel: 5 }] }).stops.map(s => s.id)).toEqual([pin.id]);
  });
});

describe('cleanSession', () => {
  it('drops unknown ids, duplicates and references; caps at three stops', () => {
    const ids = D.routes.filter(r => D.questMaps[r.id]?.length).slice(0, 5).map(r => r.id);
    const s = cleanSession({ config: {}, stops: [{ id: 'nope' }, { id: D.references[0].id }, ...ids.map(id => ({ id, travel: 999, status: 'weird' })), { id: ids[0] }] });
    expect(s.stops.length).toBeLessThanOrEqual(3);
    expect(s.stops.every(x => x.travel <= 90 && x.status === 'pending')).toBe(true);
    expect(new Set(s.stops.map(x => x.id)).size).toBe(s.stops.length);
  });
  it('returns null when nothing survives', () => {
    expect(cleanSession({ stops: [{ id: 'nope' }] })).toBeNull();
    expect(cleanSession(null)).toBeNull();
  });
});

describe('replan', () => {
  it('keeps completed stops and refills the rest within budget', () => {
    const config = sanitizeSessionConfig({ minutes: 90 });
    const stops = buildSession(config);
    if (stops.length < 2) return;
    const s = { config, stops: stops.map(x => ({ ...x })) };
    s.stops[0].status = 'done'; state.done = [s.stops[0].id];
    s.stops[1].status = 'skipped';
    const keep = s.stops.slice(0, 2).map(x => ({ ...x }));
    replan(s);
    expect(s.stops.slice(0, 2)).toEqual(keep);
    expect(s.stops.length).toBeLessThanOrEqual(3);
    expect(new Set(s.stops.map(x => x.id)).size).toBe(s.stops.length);
  });
});
