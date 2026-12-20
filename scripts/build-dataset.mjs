import fs from 'node:fs';
import path from 'node:path';

/**
 * Builds the How I Guessed Your Mother dataset from the raw HIMYM sources
 * published in `mneedham/neo4j-himym`:
 *
 *   node scripts/build-dataset.mjs <neo4j-himym>/data
 *
 * Inputs (relative to the data directory):
 *   - transcripts/S{season}-Ep{episode}  Forever Dreaming fan transcript HTML pages
 *   - import/episodes_full.csv           episode titles, air dates, directors, writers
 *   - imdb/S{season}-Ep{episode}         IMDb episode pages (rating)
 */

const dataDir = process.argv[2];
const projectRoot = path.resolve(import.meta.dirname, '..');

if (!dataDir) {
  console.error('Usage: node scripts/build-dataset.mjs <neo4j-himym>/data');
  process.exit(1);
}

const transcriptsDir = path.join(dataDir, 'transcripts');
const imdbDir = path.join(dataDir, 'imdb');
const episodesCsvPath = path.join(dataDir, 'import', 'episodes_full.csv');

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

const MONTHS = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

function toIsoDate(raw) {
  const match = String(raw || '').trim().match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  if (!match) return '';
  const month = MONTHS[match[1].toLowerCase()];
  if (!month) return '';
  return `${match[3]}-${String(month).padStart(2, '0')}-${match[2].padStart(2, '0')}`;
}

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&amp;/g, '&');
}

const SCENE_MARKER = '@@SCENE@@';

function extractTranscriptRows(html) {
  const start = html.indexOf('class="postbody"');
  if (start === -1) return [];
  let body = html.slice(start + 'class="postbody">'.length);
  body = body.replace(/<div class="ads[\s\S]*?<\/div>/, '');
  const end = body.indexOf('</div>');
  if (end !== -1) body = body.slice(0, end);

  body = body
    .replace(/<hr\s*\/?>/gi, `\n${SCENE_MARKER}\n`)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '');

  return decodeEntities(body)
    .split('\n')
    .map((row) => row.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function cleanSpoken(line) {
  return String(line || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[[\]()]/g, ' ')
    .replace(/\bs\*x/gi, (m) => (m[0] === 'S' ? 'Sex' : 'sex'))
    .replace(/\s+/g, ' ')
    .replace(/^[\s,.;:-]+(?=\w)/, '')
    .trim();
}

const FUTURE_TED_LABELS = new Set([
  'narrator',
  'future ted',
  'older ted',
  'ted from 2030',
  'ted in 2030',
  'ted 2030',
  'ted (2030)',
  'ted (narrator)',
  'ted (v.o.)',
  'ted (vo)',
  'ted v.o.',
  'ted vo',
  'ted (voiceover)',
  'ted voiceover',
  'ted (voice over)',
  'ted voice over',
  'ted (future)',
  'narrator ted',
  'future ted (narrating)',
  'ted narrating',
  'old ted',
  '2030 ted',
  'ted 2030 (narrator)',
  'bob saget',
  'future ted vo',
  'future ted v.o.',
  'narrator vo',
  'narrator v.o.',
]);

const SPEAKER_FIXES = {
  'Bar Tender': 'Bartender',
  Lilly: 'Lily',
  Marshal: 'Marshall',
  Marhsall: 'Marshall',
  Marhall: 'Marshall',
  Mashall: 'Marshall',
  Barnet: 'Barney',
  Barny: 'Barney',
  Barey: 'Barney',
  Robn: 'Robin',
  Rboin: 'Robin',
  Tde: 'Ted',
  Teed: 'Ted',
  Rachael: 'Rachel',
  Mrs: 'Mrs.',
  Daugther: 'Daughter',
  'Tracy Mcconnell': 'Tracy',
  'Tracy McConnell': 'Tracy',
  'Robin Scherbatsky': 'Robin',
  'Barney Stinson': 'Barney',
  'Ted Mosby': 'Ted',
  'Marshall Eriksen': 'Marshall',
  'Lily Aldrin': 'Lily',
  'Ranjit Singh': 'Ranjit',
  'Carl The Bartender': 'Carl',
  'Carl (Bartender)': 'Carl',
  'Ted And Marshall': 'Ted and Marshall',
  'Marshall And Lily': 'Marshall and Lily',
  'Lily And Marshall': 'Lily and Marshall',
  All: 'Everyone',
  Everybody: 'Everyone',
  Gang: 'Everyone',
  'The Gang': 'Everyone',
  Tous: 'Everyone',
  'Mr Druthers': 'Mr. Druthers',
  'Mrs. Ericksen': 'Judy',
  'Mr. Ericksen': 'Marvin Sr.',
  'Pr Lewis': 'Professor Lewis',
  Marsall: 'Marshall',
  'Lily VO': 'Lily',
  'Marshall VO': 'Marshall',
  'Marshall Voiceover': 'Marshall',
  'Barney VO': 'Barney',
  'Robin VO': 'Robin',
  "Daphne's Voice": 'Daphne',
  Strangel: 'Stangel',
  'Doorman#2': 'Doorman 2',
  'Guy#2': 'Guy 2',
  'Girl #1': 'Girl 1',
  'Girl #2': 'Girl 2',
  'Girl #3': 'Girl 3',
  'Guy#1': 'Guy 1',
  'Guy#3': 'Guy 3',
  Bareney: 'Barney',
  Bareny: 'Barney',
};

// Group labels make poor "who said it?" answers, so they never start a puzzle.
// Speakers need a few lines across the series to appear in the bonus-round
// autocomplete or to start a puzzle; this filters out transcript parsing noise.
const MIN_SPEAKER_LINES = 3;

const GROUP_SPEAKERS = new Set(['Everyone', 'Both', 'Others', 'Crowd', 'Women', 'Men', 'Group']);

const NON_SPEAKER_LABELS = new Set([
  'title',
  'scene',
  'note',
  'notes',
  'transcript',
  'cut to',
  'flashback',
  'location',
  'setting',
  'caption',
  'subtitle',
  'subtitles',
  'text',
  'sign',
  'screen',
  'song',
  'lyrics',
  'written by',
  'directed by',
  'teleplay by',
  'story by',
  'created by',
  'episode',
  'end',
  'the end',
  'fin',
  'later',
  'meanwhile',
  'ps',
  'p.s.',
  'http',
  'https',
]);

function titleCaseWord(word) {
  if (!word) return word;
  if (/^(and|of|the|from|at|in|on|with|de|du|von)$/i.test(word)) return word.toLowerCase();
  if (/^[A-Z][a-z]/.test(word) || /^[a-z]+\.?$/.test(word) === false) {
    // Preserve existing mixed case such as "McConnell" or "J.J."
    if (word === word.toUpperCase() && word.length > 2 && !/\./.test(word)) {
      return word.charAt(0) + word.slice(1).toLowerCase();
    }
    return word;
  }
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function normalizeSpeaker(raw) {
  let cleaned = String(raw || '')
    .replace(/^.*[a-z'’]\.(?=[A-Z])/, '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (FUTURE_TED_LABELS.has(cleaned.toLowerCase())) return 'Future Ted';

  cleaned = cleaned
    .replace(/\([^)]*\)/g, ' ')
    .split(',')[0]
    .replace(/[*"“”]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (FUTURE_TED_LABELS.has(cleaned.toLowerCase())) return 'Future Ted';
  if (!cleaned) return null;

  cleaned = cleaned
    .split(' ')
    .map((word, index) => (index === 0 ? titleCaseWord(word).replace(/^./, (c) => c.toUpperCase()) : titleCaseWord(word)))
    .join(' ')
    .replace(/\s*&\s*/g, ' and ')
    .replace(/\s*\/\s*/g, ' and ');

  if (FUTURE_TED_LABELS.has(cleaned.toLowerCase())) return 'Future Ted';
  return SPEAKER_FIXES[cleaned] || cleaned;
}

// Matches "Speaker: dialogue" or "Speaker (aside): dialogue"
const DIALOGUE_PATTERN = /^([A-Za-z0-9][^:[\]{}<>]{0,48}?)\s*:\s*(.+)$/;

function parseDialogueRow(row) {
  const match = row.match(DIALOGUE_PATTERN);
  if (!match) return null;
  const rawSpeaker = match[1].trim();
  const speakerWithoutAsides = rawSpeaker.replace(/\([^)]*\)/g, ' ').trim();
  const words = speakerWithoutAsides.split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 5) return null;
  if (!/^[A-Z0-9]/.test(speakerWithoutAsides)) return null;
  if (/^\d+$/.test(speakerWithoutAsides)) return null;
  if (NON_SPEAKER_LABELS.has(speakerWithoutAsides.toLowerCase())) return null;
  if (/^(scene|act|part|cut|flashback|title|written|directed)\b/i.test(speakerWithoutAsides)) {
    return null;
  }
  if (/[!?]|(?<!\b(?:Mr|Mrs|Ms|Dr|St|Jr|Sr))\.\s|^(i|it's|here's|oh|okay|ok|answer|bottom line|pattern|and|but|so)\b/i.test(speakerWithoutAsides)) {
    return null;
  }
  const speaker = normalizeSpeaker(rawSpeaker);
  if (!speaker) return null;
  return { speaker, text: cleanSpoken(match[2]) };
}

const LOCATION_WORDS =
  /\b(apartment|bar|maclaren'?s|pub|restaurant|office|street|hallway|kitchen|bedroom|living room|hospital|church|hotel|park|roof|rooftop|car|cab|taxi|airport|station|studio|club|diner|lobby|outside|inside|exterior|interior|flashback|later|morning|night|evening|day|gnb|wedding|party|room|house|home|school|college|wesleyan|farhampton|new jersey|chicago|minnesota|subway|train|stairs|elevator|street)\b/i;
const SPEECH_WORDS =
  /\b(i|i'm|i've|i'll|you|you're|we|we're|me|my|your|he|she|they|it's|is|are|was|were|do|don't|did|can|can't|got|gonna|want|know|think|go|come|let's|oh|hey|yeah|no|okay|what|why|how|please|thanks|sorry|wait)\b/i;

function isLocationHeader(row) {
  if (/[.!?,…"]$/.test(row) || row.includes(':')) return false;
  if (row.split(/\s+/).length > 5 || !/^[A-Z]/.test(row)) return false;
  return LOCATION_WORDS.test(row) && !SPEECH_WORDS.test(row);
}

function isSceneBreak(row) {
  if (row === SCENE_MARKER) return true;
  if (/^\[.*\]$/.test(row)) return true;
  if (/^(scene|act)\b/i.test(row)) return true;
  if (/^\(?\s*(cut to|later|flashback|back to|end of flashback|meanwhile|the next|that night|the following)\b/i.test(row)) {
    return true;
  }
  // Bare location headers such as "Ted's apartment", "MacLaren's" or "The Bar".
  // Short spoken lines ("I got to go") are not headers: they must count as gaps.
  if (isLocationHeader(row)) {
    return true;
  }
  if (/^\(.*\b(apartment|bar|maclaren'?s|pub|restaurant|office|later|flashback|cut to)\b.*\)$/i.test(row)) {
    return true;
  }
  return false;
}

const MIN_LABELED_LINES = 60;

function isUnattributedSpeech(row) {
  if (row === SCENE_MARKER) return false;
  if (/^[([]/.test(row)) return false;
  if (/^[♪♫]/.test(row) || /[♪♫]$/.test(row)) return false;
  return /[a-z]/i.test(row);
}

function readEpisodeCsv() {
  const rows = fs.readFileSync(episodesCsvPath, 'utf8').trim().split(/\r?\n/);
  const header = parseCSVLine(rows[0]);
  const col = (name) => header.indexOf(name);
  const metaByKey = new Map();
  for (let i = 1; i < rows.length; i++) {
    const row = parseCSVLine(rows[i]);
    const season = Number(row[col('Season')]);
    const episode = Number(row[col('NumberInSeason')]);
    metaByKey.set(`${season}-${episode}`, {
      title: row[col('Title')].trim(),
      director: row[col('Director')]
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .join(', '),
      writers: row[col('Writers')]
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      airDate: toIsoDate(row[col('DateAired')]),
    });
  }
  return metaByKey;
}

function readImdbRating(season, episode) {
  const file = path.join(imdbDir, `S${season}-Ep${episode}`);
  if (!fs.existsSync(file)) return null;
  const html = fs.readFileSync(file, 'utf8');
  const match = html.match(/itemprop="ratingValue">\s*([0-9.]+)/);
  return match ? Number(match[1]) : null;
}

const episodeCsvMeta = readEpisodeCsv();

const transcriptFiles = fs
  .readdirSync(transcriptsDir)
  .map((file) => {
    const match = file.match(/^S(\d+)-Ep(\d+)$/);
    return match ? { file, season: Number(match[1]), episode: Number(match[2]) } : null;
  })
  .filter(Boolean)
  .sort((a, b) => a.season - b.season || a.episode - b.episode);

const genericFiller =
  /^(yeah|yes|no|nope|okay|ok|oh|uh|um|what|who|why|hey|hi|hello|bye|thank you|thanks|sure|right|well|hmm|huh|really|good|great|nice|wait|stop|go|come on|dude)[.!?,;\s]*$/i;

const episodesMeta = [];
const seasonFiles = new Map();
const characterCounts = new Map();
const rawCandidates = [];

for (const { file, season, episode } of transcriptFiles) {
  const html = fs.readFileSync(path.join(transcriptsDir, file), 'utf8');
  const rows = extractTranscriptRows(html);

  const lines = [];
  // gapBefore[i] is true when unattributed spoken text sits between line i-1 and line i.
  // Several later-season fan transcripts are subtitle dumps without speaker labels,
  // so puzzles must never stitch context across those holes.
  const gapBefore = [];
  let sceneIdx = 0;
  let sceneHasLines = false;
  let pendingGap = false;
  for (const row of rows) {
    if (isSceneBreak(row)) {
      if (sceneHasLines) {
        sceneIdx++;
        sceneHasLines = false;
      }
      continue;
    }
    const dialogue = parseDialogueRow(row);
    if (!dialogue || !dialogue.text) {
      if (isUnattributedSpeech(row)) pendingGap = true;
      continue;
    }
    lines.push([dialogue.speaker, dialogue.text, sceneIdx]);
    gapBefore.push(pendingGap);
    pendingGap = false;
    sceneHasLines = true;
    characterCounts.set(
      dialogue.speaker,
      (characterCounts.get(dialogue.speaker) || 0) + 1,
    );
  }

  if (lines.length < MIN_LABELED_LINES) {
    console.warn(
      `S${season}E${episode}: only ${lines.length} speaker-labeled lines; episode stays guessable but is not used for daily quotes.`,
    );
  }

  const meta = episodeCsvMeta.get(`${season}-${episode}`);
  if (!meta) {
    throw new Error(`Missing episode metadata for S${season}E${episode}`);
  }

  if (!seasonFiles.has(season)) {
    seasonFiles.set(season, {});
  }
  seasonFiles.get(season)[String(episode)] = lines;

  episodesMeta.push({
    season,
    episode,
    title: meta.title,
    director: meta.director,
    writers: meta.writers,
    airDate: meta.airDate,
    imdbRating: readImdbRating(season, episode),
    lineCount: lines.length,
  });

  // Candidate starting lines:
  // Always ensure >= 5 lines before and >= 5 lines after so the player can
  // freely add up to 5 previous or 5 next lines in any combination.
  for (let i = 5; lines.length >= MIN_LABELED_LINES && i < lines.length - 5; i++) {
    const [speaker, text, scene] = lines[i];
    let windowHasGap = false;
    for (let k = i - 4; k <= i + 5; k++) {
      if (gapBefore[k]) windowHasGap = true;
    }
    if (windowHasGap) continue;
    const words = text.split(/\s+/);
    const sameSceneNeighbors =
      (lines[i - 1][2] === scene ? 1 : 0) + (lines[i + 1][2] === scene ? 1 : 0);

    if (
      !GROUP_SPEAKERS.has(speaker) &&
      !/ and /.test(speaker) &&
      speaker !== 'Future Ted' &&
      text.length >= 35 &&
      text.length <= 220 &&
      words.length >= 7 &&
      sameSceneNeighbors >= 2 &&
      !genericFiller.test(text)
    ) {
      // Pack (season, episode, lineIndex): season*1_000_000 + episode*10_000 + lineIndex
      if (i >= 10000) {
        throw new Error(`Line index ${i} exceeds 9999 packing limit`);
      }
      rawCandidates.push({
        speaker,
        season,
        episode,
        lineIndex: i,
        packed: season * 1_000_000 + episode * 10_000 + i,
      });
    }
  }
}

// Deterministic mulberry32 PRNG for reproducible daily schedule across builds
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const eligibleCandidates = rawCandidates.filter(
  (candidate) => (characterCounts.get(candidate.speaker) ?? 0) >= MIN_SPEAKER_LINES,
);

const rng = mulberry32(20050919); // How I Met Your Mother premiere date: 2005-09-19
const shuffled = [...eligibleCandidates];
for (let i = shuffled.length - 1; i > 0; i--) {
  const j = Math.floor(rng() * (i + 1));
  [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
}

// Spread out consecutive days so the same episode doesn't repeat in a 10-day window
// and the same season doesn't appear 3 days in a row.
for (let i = 1; i < shuffled.length; i++) {
  const recentEpisodes = new Set();
  for (let back = Math.max(0, i - 10); back < i; back++) {
    recentEpisodes.add(`${shuffled[back].season}-${shuffled[back].episode}`);
  }
  const prevTwoSameSeason =
    i >= 2 && shuffled[i - 1].season === shuffled[i - 2].season
      ? shuffled[i - 1].season
      : null;

  const conflict = (item) =>
    recentEpisodes.has(`${item.season}-${item.episode}`) ||
    (prevTwoSameSeason !== null && item.season === prevTwoSameSeason);

  if (conflict(shuffled[i])) {
    for (let swapIdx = i + 1; swapIdx < Math.min(shuffled.length, i + 60); swapIdx++) {
      if (!conflict(shuffled[swapIdx])) {
        [shuffled[i], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[i]];
        break;
      }
    }
  }
}

const srcDataDir = path.join(projectRoot, 'src', 'data');
const publicDataDir = path.join(projectRoot, 'public', 'data');
fs.mkdirSync(srcDataDir, { recursive: true });
fs.mkdirSync(publicDataDir, { recursive: true });

const characters = [...characterCounts.entries()]
  .filter(([, count]) => count >= MIN_SPEAKER_LINES)
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .map(([name]) => name);

fs.writeFileSync(
  path.join(srcDataDir, 'episodes.json'),
  JSON.stringify(episodesMeta, null, 2) + '\n',
);

fs.writeFileSync(
  path.join(srcDataDir, 'characters.json'),
  JSON.stringify(characters, null, 2) + '\n',
);

for (const [season, epMap] of seasonFiles.entries()) {
  fs.writeFileSync(
    path.join(publicDataDir, `season-${season}.json`),
    JSON.stringify(epMap),
  );
}

fs.writeFileSync(
  path.join(publicDataDir, 'puzzles.json'),
  JSON.stringify(shuffled.map((c) => c.packed)),
);

console.log(
  `Built ${episodesMeta.length} episodes across ${seasonFiles.size} seasons with ${characters.length} characters and ${shuffled.length} daily puzzle candidates.`,
);
