import { describe, expect, it } from 'vitest';
import {
  ALL_CHARACTERS,
  filterCharacterSuggestions,
  isCharacterGuessCorrect,
  resolveCharacterName,
} from '../characters';

describe('characters catalog & autocomplete', () => {
  it('loads all series characters sorted by prominence', () => {
    expect(ALL_CHARACTERS.length).toBeGreaterThan(150);
    expect(ALL_CHARACTERS.slice(0, 5)).toEqual([
      'Ted',
      'Barney',
      'Marshall',
      'Lily',
      'Robin',
    ]);
    expect(ALL_CHARACTERS).toContain('Future Ted');
  });

  it('filters suggestions by prefix, substring, and full-name aliases', () => {
    const bMatches = filterCharacterSuggestions('Barn');
    expect(bMatches[0]?.name).toBe('Barney');
    expect(bMatches[0]?.subtitle).toBe('Barney Stinson');

    const eriksenMatches = filterCharacterSuggestions('Eriksen');
    expect(eriksenMatches.map((m) => m.name)).toContain('Marshall');
    expect(eriksenMatches.map((m) => m.name)).toContain('Lily');
    expect(eriksenMatches.map((m) => m.name)).toContain('Judy');

    const scherbatskyMatches = filterCharacterSuggestions('scherbatsky');
    expect(scherbatskyMatches[0]?.name).toBe('Robin');
  });

  it('resolves canonical names case-insensitively and via full-name aliases', () => {
    expect(resolveCharacterName('barney')).toBe('Barney');
    expect(resolveCharacterName('Barney Stinson')).toBe('Barney');
    expect(resolveCharacterName('marshall eriksen')).toBe('Marshall');
    expect(resolveCharacterName('Swarley')).toBe('Barney');
    expect(resolveCharacterName('ted from 2030')).toBe('Future Ted');
    expect(resolveCharacterName('Not A Real Character')).toBeNull();
  });

  it('handles script spelling equivalence groups fairly', () => {
    expect(isCharacterGuessCorrect('Loretta', 'Lauretta')).toBe(true);
    expect(isCharacterGuessCorrect('Bartender', 'Barman')).toBe(true);
    expect(isCharacterGuessCorrect('Marshall', 'Ted')).toBe(false);
  });
});
