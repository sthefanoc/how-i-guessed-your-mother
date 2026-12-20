import {
  Archive,
  Award,
  BellRing,
  Calendar,
  CheckCircle2,
  Clapperboard,
  Beer,
  Download,
  FileWarning,
  PenTool,
  Star,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { DailyGameState, DailyPuzzle, UserStats } from '../types/game';
import { formatDisplayDate } from '../lib/dateUtils';
import {
  MAX_EXTRA_LINES,
  getTotalLinesRevealed,
  isGameFullyCompleted,
} from '../lib/gameEngine';
import { KOFI_URL, TIP_JAR_COPY } from '../lib/tipJar';
import { StatsPanel } from './StatsPanel';

interface EpisodeDossierProps {
  puzzle: DailyPuzzle;
  gameState: DailyGameState;
  stats: UserStats;
  todayDateKey: string;
  onOpenArchive?: () => void;
  showPostGameDispatchCard?: boolean;
  isStandalone?: boolean;
  remindersEnabled?: boolean;
  canPromptInstall?: boolean;
  onEnableReminders?: () => void;
  onInstallOrOpenAlerts?: () => void;
  onDismissDispatchCard?: () => void;
}

export function EpisodeDossier({
  puzzle,
  gameState,
  stats,
  todayDateKey,
  onOpenArchive,
  showPostGameDispatchCard = false,
  isStandalone = false,
  remindersEnabled = false,
  canPromptInstall = false,
  onEnableReminders,
  onInstallOrOpenAlerts,
  onDismissDispatchCard,
}: EpisodeDossierProps) {
  if (!isGameFullyCompleted(gameState)) {
    return null;
  }

  const won = gameState.status === 'won';
  const bonusWon = gameState.bonusCorrect === true;
  const { episodeMeta } = puzzle;
  const startingLine = puzzle.lines[puzzle.startLineIndex];
  const sentencesUsed = getTotalLinesRevealed(gameState);

  return (
    <section className="overflow-hidden rounded-lg border-2 border-[#4a1a22] bg-[#fcfbf7] shadow-lg">
      {/* Outcome Banner */}
      <div
        className={`px-5 py-4 sm:px-6 ${
          won
            ? 'border-b-2 border-[#d99a00] bg-[#4a1a22] text-white'
            : 'border-b-2 border-[#991b1b] bg-[#fee2e2] text-[#7f1d1d]'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 ${
              won
                ? 'border-[#ffd23f] bg-[#ffd23f]/15 text-[#ffd23f]'
                : 'border-[#991b1b]/40 bg-white text-[#991b1b]'
            }`}
            aria-hidden="true"
          >
            {won ? (
              <Award className="h-6 w-6" aria-hidden="true" />
            ) : (
              <FileWarning className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <div>
            <p
              className={`text-[11px] font-extrabold tracking-[0.16em] uppercase ${
                won ? 'text-[#ffd23f]' : 'text-[#991b1b]'
              }`}
            >
              {won
                ? 'Legen — wait for it — dary!'
                : 'Slap Bet Lost · Out of Attempts'}
            </p>
            <h2
              id="dossier-heading"
              className="font-display mt-0.5 text-lg font-bold sm:text-xl"
            >
              {won
                ? `Solved on Attempt ${gameState.attempts.length} with ${sentencesUsed} ${
                    sentencesUsed === 1 ? 'sentence' : 'sentences'
                  }!`
                : 'All 3 attempts used — here’s how the story really goes'}
            </h2>
          </div>
        </div>
      </div>

      {/* Complete Episode Metadata Dossier */}
      <div className="p-5 sm:p-6">
        {/* Bonus Round Verdict Banner */}
        <div
          className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3 text-xs font-bold ${
            bonusWon
              ? 'border-[#166534]/35 bg-[#dcfce7] text-[#166534]'
              : 'border-[#991b1b]/30 bg-[#fee2e2] text-[#991b1b]'
          }`}
        >
          <div className="flex items-center gap-2">
            {bonusWon ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {bonusWon
                ? `Bonus Round Correct! ${startingLine?.speaker ?? 'Unknown'} said the opening line.`
                : `Bonus Round Missed — You guessed “${gameState.bonusGuess}”, spoken by ${
                    startingLine?.speaker ?? 'Unknown'
                  }.`}
            </span>
          </div>
          <span className="tracking-wider uppercase">
            {bonusWon ? '+1 Character Streak' : 'Character Streak Reset'}
          </span>
        </div>

        <div className="rounded-lg border border-[#c8bfaa] bg-[#f6f2e8] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#d6cebc] pb-3">
            <div>
              <span className="text-xs font-extrabold tracking-wider text-[#4a1a22] uppercase">
                Complete Episode Info
              </span>
              <h3 className="font-display mt-0.5 text-xl font-bold text-[#4a1a22]">
                Season {episodeMeta.season}, Episode {episodeMeta.episode}: &ldquo;
                {episodeMeta.title}&rdquo;
              </h3>
            </div>

            {episodeMeta.imdbRating !== null && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#d99a00]/50 bg-[#ffd23f] px-2.5 py-1 text-xs font-extrabold text-[#4a3900]">
                <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>IMDb {episodeMeta.imdbRating.toFixed(1)}</span>
              </span>
            )}
          </div>

          <dl className="mt-3.5 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <UserCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#4a1a22]"
                aria-hidden="true"
              />
              <div>
                <dt className="font-bold text-[#5c584f] uppercase">
                  Starting Line Speaker
                </dt>
                <dd className="mt-0.5 text-sm font-bold text-[#1e1d1a]">
                  {startingLine?.speaker ?? 'Unknown'} ({sentencesUsed} /{' '}
                  {1 + MAX_EXTRA_LINES} sentences revealed)
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Calendar
                className="mt-0.5 h-4 w-4 shrink-0 text-[#4a1a22]"
                aria-hidden="true"
              />
              <div>
                <dt className="font-bold text-[#5c584f] uppercase">
                  Original Air Date
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#1e1d1a]">
                  {formatDisplayDate(episodeMeta.airDate)}
                </dd>
              </div>
            </div>

            {episodeMeta.director && (
              <div className="flex items-start gap-2">
                <Clapperboard
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#4a1a22]"
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-bold text-[#5c584f] uppercase">
                    Directed By
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#1e1d1a]">
                    {episodeMeta.director}
                  </dd>
                </div>
              </div>
            )}

            {episodeMeta.writers.length > 0 && (
              <div className="flex items-start gap-2">
                <PenTool
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#4a1a22]"
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-bold text-[#5c584f] uppercase">
                    Written By
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#1e1d1a]">
                    {episodeMeta.writers.join(', ')}
                  </dd>
                </div>
              </div>
            )}
          </dl>
        </div>

        {/* Local User Stats Summary */}
        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#4a1a22]">
              Your Playbook Summary
            </h3>
            {onOpenArchive && (
              <button
                type="button"
                onClick={onOpenArchive}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#4a1a22]/30 bg-[#f6f2e8] px-3 py-1.5 text-xs font-bold text-[#4a1a22] transition hover:bg-[#ebe3d0]"
              >
                <Archive className="h-3.5 w-3.5 text-[#d99a00]" aria-hidden="true" />
                <span>Solve Previous Stories</span>
              </button>
            )}
          </div>
          <StatsPanel
            stats={stats}
            todayDateKey={todayDateKey}
            gameState={gameState}
            puzzle={puzzle}
          />
        </div>

        {/* Subtle Post-Game Install & 9:00 AM Daily Reminder Opt-In Card */}
        {showPostGameDispatchCard && (!isStandalone || !remindersEnabled) && (
          <article
            data-testid="post-game-dispatch-card"
            className="@container mt-6 grid gap-3 rounded-lg border border-[#c8bfaa] bg-[#f6f2e8] p-4 sm:p-5 @lg:grid-cols-[1fr_auto] @lg:items-center @lg:gap-x-5 @lg:gap-y-1"
          >
            <header className="@lg:col-start-1">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#4a1a22] uppercase">
                <BellRing className="h-3.5 w-3.5 text-[#d99a00]" aria-hidden="true" />
                <span>Wait For It… · App &amp; 9 AM Reminder</span>
              </p>
              <h3 className="font-display mt-0.5 text-base font-bold text-[#4a1a22]">
                Never Miss Tomorrow&rsquo;s 9:00 AM Story
              </h3>
            </header>

            <p className="text-xs leading-relaxed text-[#5c584f] @lg:col-start-1">
              Install <em>How I Guessed Your Mother</em> to your device or get a
              notification around 9:00 AM when the daily guess is available.
            </p>

            <footer className="flex flex-wrap items-center gap-2 @lg:col-start-2 @lg:row-span-2 @lg:row-start-1 @lg:justify-end">
              {!remindersEnabled && onEnableReminders && (
                <button
                  type="button"
                  onClick={onEnableReminders}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#d99a00] bg-[#ffd23f] px-3.5 py-2 text-xs font-extrabold text-[#4a1a22] shadow-xs transition hover:bg-[#ffe17a]"
                >
                  <BellRing className="h-3.5 w-3.5 text-[#4a1a22]" aria-hidden="true" />
                  <span>Notify Me at 9 AM</span>
                </button>
              )}

              {!isStandalone && onInstallOrOpenAlerts && (
                <button
                  type="button"
                  onClick={onInstallOrOpenAlerts}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#4a1a22]/25 bg-[#fcfbf7] px-3.5 py-2 text-xs font-bold text-[#4a1a22] shadow-xs transition hover:border-[#4a1a22] hover:bg-[#ebe3d0]"
                >
                  <Download className="h-3.5 w-3.5 text-[#d99a00]" aria-hidden="true" />
                  <span>{canPromptInstall ? 'Install App' : 'Install Guide'}</span>
                </button>
              )}

              {onDismissDispatchCard && (
                <button
                  type="button"
                  onClick={onDismissDispatchCard}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md px-2.5 py-2 text-xs font-semibold text-[#5c584f] underline decoration-[#5c584f]/40 underline-offset-2 transition hover:text-[#4a1a22]"
                >
                  Not now
                </button>
              )}
            </footer>
          </article>
        )}

        {/* Voluntary Post-Game MacLaren's Tab Card */}
        <article className="@container mt-6 grid gap-3 rounded-lg border border-[#d6cebc] bg-[#f6f2e8] p-4 sm:p-5 @lg:grid-cols-[1fr_auto] @lg:items-center @lg:gap-x-5 @lg:gap-y-1">
          <header className="@lg:col-start-1">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#4a1a22] uppercase">
              <Beer className="h-3.5 w-3.5 text-[#d99a00]" aria-hidden="true" />
              <span>{TIP_JAR_COPY.badge}</span>
            </p>
            <h3 className="font-display mt-0.5 text-base font-bold text-[#4a1a22]">
              {TIP_JAR_COPY.heading}
            </h3>
          </header>

          <p className="text-xs leading-relaxed text-[#5c584f] @lg:col-start-1">
            {TIP_JAR_COPY.description}
          </p>

          <footer className="@lg:col-start-2 @lg:row-span-2 @lg:row-start-1">
            <a
              href={KOFI_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-2 rounded-md border border-[#4a1a22]/25 bg-[#fcfbf7] px-4 py-2 text-xs font-bold text-[#4a1a22] shadow-xs transition hover:border-[#4a1a22] hover:bg-[#ebe3d0] @lg:w-auto"
            >
              <Beer className="h-4 w-4 text-[#d99a00]" aria-hidden="true" />
              <span>{TIP_JAR_COPY.linkLabel}</span>
            </a>
          </footer>
        </article>
      </div>
    </section>
  );
}
