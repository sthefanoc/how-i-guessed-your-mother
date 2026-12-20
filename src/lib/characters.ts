import charactersData from '../data/characters.json';

export const ALL_CHARACTERS: string[] = charactersData as string[];

/**
 * Full-name and well-known nickname aliases for characters whose canonical
 * transcript label in the dataset uses their first name or short form.
 */
export const CHARACTER_ALIASES: Record<string, string[]> = {
  Ted: ['Ted Mosby', 'Theodore Mosby', 'Theodore Evelyn Mosby', 'Professor Mosby', 'Teddy Westside'],
  Barney: ['Barney Stinson', 'Barnabus Stinson', 'Swarley'],
  Marshall: ['Marshall Eriksen', 'Big Fudge', 'Vikingpants'],
  Lily: ['Lily Aldrin', 'Lily Eriksen', 'Lilypad'],
  Robin: ['Robin Scherbatsky', 'Robin Charles Scherbatsky Jr.', 'Scherbatsky'],
  'Future Ted': ['Narrator', 'Ted from 2030', 'Dad'],
  'Robin Sparkles': ['Robin Scherbatsky (Robin Sparkles)'],
  Stella: ['Stella Zinman'],
  Victoria: ['Victoria (Bakery)'],
  Zoey: ['Zoey Pierson'],
  Jerry: ['Jerome Whittaker', 'Jerome Mosby'],
  'Mr. Druthers': ['Hammond Druthers'],
  Nora: ['Nora (Robin’s Coworker)'],
  Don: ['Don Frank'],
  Doug: ['Doug Martin'],
  Abby: ['Abby (Barney’s Secretary)'],
  Sandy: ['Sandy Rivers'],
  Carl: ['Carl (MacLaren’s Bartender)'],
  Ranjit: ['Ranjit Singh'],
  Judy: ['Judy Eriksen'],
  Marvin: ['Marvin Eriksen', 'Marvin Eriksen Sr.'],
  Gael: ['Gael (Robin’s Boyfriend)'],
  Bilson: ['Bilson (GNB Boss)'],
  Arthur: ['Arthur Hobbs'],
  James: ['James Stinson'],
  Loretta: ['Loretta Stinson', 'Barney’s Mom'],
  "Ted's Mother": ['Virginia Mosby'],
  "Ted's Father": ['Alfred Mosby'],
  Claudia: ['Claudia Grice'],
  Stuart: ['Stuart Bowers'],
  Punchy: ['Punchy (Ted’s Friend)'],
  Royce: ['Royce (Robin’s Agent)'],
  'Jessica Glitter': ['Jessica Glitter (Robin Sparkles Duo)'],
  Becky: ['Becky (Metro News 1)'],
  Kevin: ['Kevin Venkataraghavan'],
  Daphne: ['Daphne (Train Passenger)'],
  Blauman: ['Blauman (Marshall’s Coworker)'],
};

/**
 * Equivalence groups for minor spelling variations across different seasons' scripts.
 */
const EQUIVALENT_CHARACTER_GROUPS: string[][] = [
  ['Tracy', 'Tracey'],
  ['Lauretta', 'Loretta'],
  ['Stangel', 'Strangel'],
  ['Bartender', 'Barman', 'Barmaid'],
  ['Waitress', 'The Waitress'],
  ['Girl', 'The Girl'],
  ['Host', 'The Host'],
];

function normalizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

export interface CharacterSuggestion {
  name: string;
  subtitle: string | null;
}

export function getCharacterSubtitle(name: string): string | null {
  const aliases = CHARACTER_ALIASES[name];
  return aliases && aliases.length > 0 ? aliases[0] : null;
}

export function filterCharacterSuggestions(
  query: string,
  limit: number = 80,
): CharacterSuggestion[] {
  const normalizedQuery = normalizeText(query);

  if (!normalizedQuery) {
    return ALL_CHARACTERS.slice(0, limit).map((name) => ({
      name,
      subtitle: getCharacterSubtitle(name),
    }));
  }

  const scored: Array<{ name: string; score: number; index: number }> = [];

  ALL_CHARACTERS.forEach((name, index) => {
    const lowerName = name.toLowerCase();
    const aliases = CHARACTER_ALIASES[name] ?? [];
    const lowerAliases = aliases.map((a) => a.toLowerCase());

    let score = -1;

    if (lowerName === normalizedQuery) {
      score = 0;
    } else if (lowerAliases.some((a) => a === normalizedQuery)) {
      score = 1;
    } else if (lowerName.startsWith(normalizedQuery)) {
      score = 2;
    } else if (lowerAliases.some((a) => a.startsWith(normalizedQuery))) {
      score = 3;
    } else if (
      lowerName.split(/[\s&-]+/).some((part) => part.startsWith(normalizedQuery))
    ) {
      score = 4;
    } else if (
      lowerAliases.some((a) =>
        a.split(/[\s&-]+/).some((part) => part.startsWith(normalizedQuery)),
      )
    ) {
      score = 5;
    } else if (lowerName.includes(normalizedQuery)) {
      score = 6;
    } else if (lowerAliases.some((a) => a.includes(normalizedQuery))) {
      score = 7;
    }

    if (score >= 0) {
      scored.push({ name, score, index });
    }
  });

  scored.sort((a, b) => a.score - b.score || a.index - b.index);

  return scored.slice(0, limit).map(({ name }) => ({
    name,
    subtitle: getCharacterSubtitle(name),
  }));
}

/**
 * Resolves user text input to a canonical series character name if it matches
 * a character name or known full-name alias (case-insensitively).
 */
export function resolveCharacterName(rawInput: string): string | null {
  const normalized = normalizeText(rawInput);
  if (!normalized) return null;

  const directMatch = ALL_CHARACTERS.find(
    (name) => normalizeText(name) === normalized,
  );
  if (directMatch) return directMatch;

  for (const [canonical, aliases] of Object.entries(CHARACTER_ALIASES)) {
    if (aliases.some((alias) => normalizeText(alias) === normalized)) {
      return canonical;
    }
  }

  return null;
}

export function isCharacterGuessCorrect(
  guessedCharacter: string,
  actualSpeaker: string,
): boolean {
  const normGuess = normalizeText(guessedCharacter);
  const normActual = normalizeText(actualSpeaker);

  if (!normGuess || !normActual) return false;
  if (normGuess === normActual) return true;

  return EQUIVALENT_CHARACTER_GROUPS.some((group) => {
    const normalizedGroup = group.map(normalizeText);
    return (
      normalizedGroup.includes(normGuess) && normalizedGroup.includes(normActual)
    );
  });
}
