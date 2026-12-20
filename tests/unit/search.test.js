import { describe, it, expect } from 'vitest';
import { searchText, searchTerms, termHit, matchAll, withinOneEdit } from '../../src/lib/text.js';

const hay = searchText('The midnight passenger: a ghost woman on the Kalaga road, UFO nearby, Skunk Ape in the marsh');

describe('synonyms', () => {
  it('finds the guide by a nickname', () => {
    expect(matchAll(hay, searchTerms('ghost'))).toBe(true);
    expect(matchAll(hay, searchTerms('haunted road'))).toBe(true);       // haunted -> ghost, road literal
    expect(matchAll(hay, searchTerms('alien'))).toBe(true);              // alien -> ufo
    expect(matchAll(hay, searchTerms('bigfoot'))).toBe(true);            // bigfoot -> skunk
  });
  it('does not match unrelated words', () => {
    expect(termHit(hay, 'yacht')).toBe(false);
    expect(termHit(hay, 'vault')).toBe(false);
    expect(matchAll(hay, searchTerms('ghost yacht'))).toBe(false);       // every term must match
  });
});

describe('typo tolerance', () => {
  it('is off unless asked, and then needs 5+ letters', () => {
    expect(termHit(hay, 'midnigth')).toBe(false);
    expect(termHit(hay, 'midnigth', true)).toBe(true);                   // swap
    expect(termHit(hay, 'kalga', true)).toBe(true);                      // deletion
    expect(termHit(hay, 'road', true)).toBe(true);
    expect(termHit(searchText('cats and dogs'), 'dgos', true)).toBe(false); // too short to fuzz
  });
  it('allows exactly one edit', () => {
    expect(withinOneEdit('passenger', 'pasenger')).toBe(true);
    expect(withinOneEdit('passenger', 'passanger')).toBe(true);
    expect(withinOneEdit('passenger', 'passanjer')).toBe(false);
    expect(withinOneEdit('abc', 'abcde')).toBe(false);
  });
});
