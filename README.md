# How I Guessed Your Mother

A daily *How I Met Your Mother* dialogue guessing game inspired by Wordle. Kids, pull up a couch: every day Future Ted tells a new story, one line at a time, and you have to call the episode.

## Gameplay Rules

- **One Daily Story:** Everyone gets the same daily quote from *How I Met Your Mother*. All 9 seasons (208 episodes) are valid guesses.
- **Expand Surrounding Context:** Stuck on one line? Reveal the **previous line** or **next line** from the episode transcript — up to **5 extra lines** (6 sentences total).
- **Anonymized Speakers:** While guessing, characters appear as `SPEAKER A`, `SPEAKER B`, etc. so names don't immediately give away the season.
- **3 Attempts:** On each attempt, pick both the **Season** and **Episode**. Every attempt logs how many sentences you used and checks whether you got the **correct season** and **correct episode**.
- **Bonus Round ("Guess who said that line"):** After solving the episode or using all 3 attempts, use a searchable character autocomplete (188 characters, with aliases like *Swarley* or *Scherbatsky*) to guess who spoke the opening line.
- **Complete Episode Info, Dual Streaks & Shareable Report:** Once the bonus round is done, real character names, episode credits (title, air date, director, writers, IMDb rating), separate **Episode Streak** and **Character Streak** trackers, and a Wordle-style shareable report (puzzle date, italicized opening line, bonus outcome, app link, native share sheet with clipboard fallback) are unlocked.
- **Story Archive (Jan 1, 2026 – Present):** Browse Future Ted's Story Archive or step day-by-day to solve any previous daily puzzle starting from Story `#001` (`2026-01-01`), with per-date progress and chronological streak tracking.
- **Installable PWA & ~9:00 AM Daily Reminders:** Install *How I Guessed Your Mother* to your home screen or dock (`manifest.webmanifest` + offline-capable service worker) and opt into a ~9:00 AM local-time Web Push notification when each day's story is ready.

## Tech Stack

- **React 19 + TypeScript + Vite**
- **Tailwind CSS v4**
- **Cloudflare Workers (Web Push RFC 8291/8292 + Cron Triggers + KV)**
- **Vitest + React Testing Library**
- Lazy-loaded per-season transcript bundles (`public/data/season-1.json` – `season-9.json`) with 3,833 filtered daily puzzle candidates

## Local Development

```bash
pnpm install
pnpm dev
```

## Scripts

- `pnpm dev` — Start local Vite dev server
- `pnpm test` — Run automated unit & UI integration tests
- `pnpm typecheck` — Run TypeScript type checking
- `pnpm build` — Typecheck and create production static bundle in `dist/`
- `pnpm icons:generate` — Regenerate PWA & notification PNG icons in `public/icons/`
- `pnpm push:generate-vapid` — Generate a P-256 VAPID keypair for Cloudflare Web Push
- `node scripts/build-dataset.mjs <neo4j-himym>/data` — Rebuild `src/data/*.json` and `public/data/*.json` from the raw transcript sources (see below)

## Cloudflare Web Push Setup (~9:00 AM Daily Reminders)

1. Generate VAPID keys:
   ```bash
   pnpm push:generate-vapid
   ```
2. Create a Cloudflare KV namespace for push subscriptions and add its ID to `wrangler.jsonc` under `kv_namespaces` (`binding: "PUSH_SUBSCRIPTIONS"`).
3. Store the VAPID secrets on your Cloudflare Worker:
   ```bash
   npx wrangler secret put VAPID_PUBLIC_KEY
   npx wrangler secret put VAPID_PRIVATE_KEY
   ```
4. Deploy the static bundle and scheduled Worker (`*/30 * * * *` cron evaluates each subscriber's IANA timezone and dispatches once per day during their 9:00 AM local hour):
   ```bash
   pnpm build && npx wrangler deploy
   ```

## Dataset

Built by `scripts/build-dataset.mjs` from the raw files in [`mneedham/neo4j-himym`](https://github.com/mneedham/neo4j-himym) (`data/` folder):

- `transcripts/S{s}-Ep{e}` — fan transcriptions from the Forever Dreaming *How I Met Your Mother* forum (speaker labels and scene breaks).
- `import/episodes_full.csv` — titles, air dates, directors, writers.
- `imdb/S{s}-Ep{e}` — IMDb episode ratings.

To rebuild:

```bash
git clone --depth 1 https://github.com/mneedham/neo4j-himym /tmp/neo4j-himym
node scripts/build-dataset.mjs /tmp/neo4j-himym/data
```

The schedule is shuffled with a fixed seed (the HIMYM premiere date, `20050919`), so rebuilding with the same sources gives the same daily order.

### Known data limitations

- Most fan transcripts for **Season 7 (from episode 4) through Season 9** are subtitle dumps without speaker names. Those episodes can still be guessed, but daily quotes only come from speaker-labeled stretches: 133 episodes across Seasons 1–7.
- Context windows never cross unlabeled lines, so a revealed "previous"/"next" line is always the real neighbouring line.
- Future Ted's narration and group lines ("Everyone", "Ted and Robin") never start a puzzle, because they would make the bonus round trivial or ambiguous.
- A handful of Season 3–4 transcripts were machine-translated back to English by fans, so a few lines read oddly.

## Dataset Attribution

- Episode dialogue transcripts: Forever Dreaming fan transcriptions, as collected in [`mneedham/neo4j-himym`](https://github.com/mneedham/neo4j-himym).
- Episode air dates, credits, and IMDb ratings: also from `mneedham/neo4j-himym` (Wikipedia and IMDb pages).
- *How I Met Your Mother* is a trademark of 20th Television. This is an unofficial fan project and is not affiliated with or endorsed by its creators.
