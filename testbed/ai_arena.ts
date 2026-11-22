// The arena (CODE.md 9m.4): plays whole games with computer players only and
// prints how well each level plays. Run with:
//   npx tsx testbed/ai_arena.ts [--games N] [--players 2..8] [--levels normal,easy,random]
//                               [--rounds R] [--seed S]
//   npx tsx testbed/ai_arena.ts --bars     (the pass bars in CODE.md 9m.4, 2000 games each)
//   add --workers N (default: the number of CPU cores). Games are split into N chunks, each run
//   in its own process; each game keeps its seed, so the results do not depend on N (CODE.md 9o.5).
//   Learning arena (CODE.md 9z.6 step 2), counting only:
//   --people N                 the first N seats are people (bot code, no computer tag)
//   --people-style bot|careful|reckless|mixed   their personality (default bot = a normal bot's random one)
//   --learn                    keep a habit table per game from the people seats; computer Normal and Hard
//                              bots play with it (CODE.md 9z.6 step 3); report the people's pooled rates,
//                              the learned factors and the places of computer seats only
//   --levels normal,old-normal   old-normal / old-hard seats play the frozen AI in testbed/ai_old (before/after bars, 9as)
//   e.g. --games 2000 --people 4 --learn   measures what the Normal bot does (the neutral rates)
//
// Output is JSON: games finished, refused moves (must be 0), crashed moves
// (must be 0), average place by level and personality (place 1 = first out,
// lower is better), decision time p50 and p95 by level, and average place by seat.
// The arena does the host's jobs (start, advance, end, auto deal). The bots
// only ever get seenBy (tests/ai/botgame.ts).

import { execFile } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { playBotGame, type BotGameResult, type PeopleSetup, type SeatLevel } from '../tests/ai/botgame.ts';
import { decide as oldDecide } from './ai_old/decide.ts';
import type { HabitName } from '../src/ai/learn.ts';

interface Args {
  games: number;
  players: number;
  levels: SeatLevel[];
  rounds: number;
  seed: number;
  bars: boolean;
  workers: number;
  setup: ArenaSetup;
}

/** The learning options from the command line. Empty = the arena as before (all computer seats). */
export interface ArenaSetup {
  readonly people?: PeopleSetup;
  readonly learn?: boolean;
}

/** One chunk of games: game numbers from `from` (inclusive) to `to` (exclusive). */
interface Job {
  players: number;
  levels: SeatLevel[];
  rounds: number;
  seedBase: number;
  from: number;
  to: number;
  setup?: ArenaSetup;
}

const STYLES: readonly PeopleSetup['style'][] = ['bot', 'careful', 'reckless', 'mixed'];

function parseArgs(argv: string[]): Args {
  const get = (name: string): string | undefined => {
    const i = argv.indexOf(`--${name}`);
    return i === -1 ? undefined : argv[i + 1];
  };
  const levels = (get('levels') ?? 'normal').split(',').map((x) => x.trim()) as SeatLevel[];
  const style = (get('people-style') ?? 'bot') as PeopleSetup['style'];
  if (!STYLES.includes(style)) throw new Error(`--people-style must be one of ${STYLES.join(', ')}`);
  const count = Number(get('people') ?? 0);
  const setup: ArenaSetup = {
    ...(count > 0 ? { people: { count, style } } : {}),
    ...(argv.includes('--learn') ? { learn: true } : {}),
  };
  return {
    games: Number(get('games') ?? 200),
    players: Number(get('players') ?? 4),
    levels,
    rounds: Number(get('rounds') ?? 3),
    seed: Number(get('seed') ?? 1),
    bars: argv.includes('--bars'),
    workers: Math.max(1, Number(get('workers') ?? cpus().length)),
    setup,
  };
}

interface Acc {
  sum: number;
  n: number;
}

function mean(a: Acc | undefined): number | null {
  return a && a.n > 0 ? Math.round((a.sum / a.n) * 1000) / 1000 : null;
}

function percentile(sorted: number[], p: number): number | null {
  if (sorted.length === 0) return null;
  const i = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
  return Math.round((sorted[i] ?? 0) * 100) / 100;
}

interface Totals {
  games: number;
  finished: number;
  refused: number;
  crashed: number;
  byLevel: Map<string, Acc>;
  byPersonality: Map<string, Acc>;
  bySeat: Map<number, Acc>;
  decisionMs: Map<string, number[]>;
  /** 9ap.8: applied take-card asks by level, and computer seat-rounds by level (for asks per round). */
  asks: Map<string, number>;
  seatRounds: Map<string, number>;
  /** Pooled chances and yes counts of every people seat, over all games (--learn). */
  habits: Record<HabitName, { chances: number; yes: number }>;
  /** Places of computer seats only (no people seats), by level: the bots the learning bars compare. */
  computerByLevel: Map<string, Acc>;
  /** Learned factors summed over computer Normal and Hard card decisions (--learn, CODE.md 9z.5). */
  learned: { risk: number; jokerSave: number; decisions: number; moved: number };
}

function emptyTotals(): Totals {
  return {
    games: 0,
    finished: 0,
    refused: 0,
    crashed: 0,
    byLevel: new Map(),
    byPersonality: new Map(),
    bySeat: new Map(),
    decisionMs: new Map(),
    asks: new Map(),
    seatRounds: new Map(),
    habits: { boldFollow: { chances: 0, yes: 0 }, highLead: { chances: 0, yes: 0 }, earlyJoker: { chances: 0, yes: 0 } },
    computerByLevel: new Map(),
    learned: { risk: 0, jokerSave: 0, decisions: 0, moved: 0 },
  };
}

function add(map: Map<string | number, Acc>, key: string | number, value: number): void {
  const a = map.get(key) ?? { sum: 0, n: 0 };
  a.sum += value;
  a.n += 1;
  map.set(key, a);
}

function absorb(t: Totals, r: BotGameResult): void {
  t.games++;
  if (r.finished) t.finished++;
  t.refused += r.refused;
  t.crashed += r.crashed;
  r.seats.forEach((seat, i) => {
    for (const place of seat.places) {
      add(t.byLevel, seat.level, place);
      add(t.byPersonality, seat.personality, place);
      add(t.bySeat, i, place);
      if (!seat.person) add(t.computerByLevel, seat.level, place);
    }
  });
  if (r.learned) {
    t.learned.risk += r.learned.risk;
    t.learned.jokerSave += r.learned.jokerSave;
    t.learned.decisions += r.learned.decisions;
    t.learned.moved += r.learned.moved;
  }
  for (const [level, n] of Object.entries(r.asks)) t.asks.set(level, (t.asks.get(level) ?? 0) + (n ?? 0));
  r.seats.forEach((seat) => {
    if (!seat.person) t.seatRounds.set(seat.level, (t.seatRounds.get(seat.level) ?? 0) + seat.places.length);
  });
  for (const d of r.decisionMs) {
    const list = t.decisionMs.get(d.level) ?? [];
    list.push(d.ms);
    t.decisionMs.set(d.level, list);
  }
  if (r.habits) {
    for (const person of Object.values(r.habits.people)) {
      for (const name of Object.keys(t.habits) as HabitName[]) {
        t.habits[name].chances += person[name].chances;
        t.habits[name].yes += person[name].yes;
      }
    }
  }
}

/**
 * Average learned factors over the computer Normal and Hard card decisions (CODE.md 9z.5 bar 3).
 * `risk` below 1 = the bots play boldly; above 1 = carefully. `shareMoved` = how often a factor was not 1.
 */
function learnedSummary(t: Totals): Record<string, number | null> {
  const n = t.learned.decisions;
  return {
    decisions: n,
    averageRisk: n > 0 ? Math.round((t.learned.risk / n) * 10000) / 10000 : null,
    averageJokerSave: n > 0 ? Math.round((t.learned.jokerSave / n) * 10000) / 10000 : null,
    shareMoved: n > 0 ? Math.round((t.learned.moved / n) * 10000) / 10000 : null,
  };
}

/** Pooled rate per habit: yes / chances over every people seat and game (null when no chances). */
function habitRates(t: Totals): Record<HabitName, { chances: number; yes: number; rate: number | null }> {
  const out = {} as Record<HabitName, { chances: number; yes: number; rate: number | null }>;
  for (const name of Object.keys(t.habits) as HabitName[]) {
    const { chances, yes } = t.habits[name];
    out[name] = { chances, yes, rate: chances > 0 ? Math.round((yes / chances) * 10000) / 10000 : null };
  }
  return out;
}

function report(t: Totals, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const decision: Record<string, unknown> = {};
  for (const [level, ms] of t.decisionMs) {
    const sorted = ms.slice().sort((a, b) => a - b);
    decision[level] = { calls: sorted.length, p50ms: percentile(sorted, 0.5), p95ms: percentile(sorted, 0.95) };
  }
  return {
    games: t.games,
    finished: t.finished,
    refusedMoves: t.refused,
    crashedMoves: t.crashed,
    averagePlaceByLevel: Object.fromEntries([...t.byLevel].map(([k, a]) => [k, mean(a)])),
    averagePlaceByPersonality: Object.fromEntries([...t.byPersonality].map(([k, a]) => [k, mean(a)])),
    averagePlaceComputerBotsByLevel: Object.fromEntries([...t.computerByLevel].map(([k, a]) => [k, mean(a)])),
    averagePlaceBySeat: Object.fromEntries([...t.bySeat].map(([k, a]) => [`seat${k + 1}`, mean(a)])),
    decisionTime: decision,
    // 9ap.8: take-card asks per computer round, by level (asks applied / computer seat-rounds, all rounds incl. Ultimate asks).
    asksPerComputerRound: Object.fromEntries([...t.seatRounds].map(([k, rounds]) => [k, Math.round(((t.asks.get(k) ?? 0) / rounds) * 1000) / 1000])),
    ...extra,
  };
}

/** Plays the games of one chunk, in order. */
function runGames(job: Job): BotGameResult[] {
  const out: BotGameResult[] = [];
  for (let g = job.from; g < job.to; g++) {
    out.push(
      playBotGame({
        players: job.players,
        levels: job.levels,
        rounds: job.rounds,
        seed: job.seedBase + g,
        ...(job.setup?.people ? { people: job.setup.people } : {}),
        ...(job.setup?.learn ? { learn: true } : {}),
        // 9as.3 (3.2.2): the frozen AI for old-normal / old-hard seats (testbed/ai_old, see its README).
        oldDecide: oldDecide,
      }),
    );
  }
  return out;
}

/** Runs one chunk in a child process (same file, child mode) and reads its results back. */
function runChunk(job: Job): Promise<BotGameResult[]> {
  return new Promise((resolve, reject) => {
    const self = fileURLToPath(import.meta.url);
    execFile(process.execPath, ['--import', 'tsx', self, '--child', JSON.stringify(job)], { maxBuffer: 1 << 30 }, (err, stdout) => {
      if (err) reject(err);
      else resolve(JSON.parse(stdout) as BotGameResult[]);
    });
  });
}

/**
 * Runs `games` games with a fixed seat pattern; returns totals. The games are split into
 * contiguous chunks, one per worker, and absorbed in game order, so the totals match a
 * single-worker run exactly (each game keeps its own seed).
 */
async function runMany(
  games: number,
  players: number,
  levels: SeatLevel[],
  rounds: number,
  seedBase: number,
  workers = 1,
  setup: ArenaSetup = {},
): Promise<Totals> {
  const t = emptyTotals();
  const n = Math.max(1, Math.min(workers, games));
  const jobs: Job[] = [];
  for (let w = 0; w < n; w++) {
    jobs.push({ players, levels, rounds, seedBase, from: Math.floor((games * w) / n), to: Math.floor((games * (w + 1)) / n), setup });
  }
  const parts = n === 1 ? [runGames(jobs[0]!)] : await Promise.all(jobs.map(runChunk));
  for (const part of parts) for (const r of part) absorb(t, r);
  return t;
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const child = argv.indexOf('--child');
  if (child !== -1) {  // child mode: play one chunk and print its results as JSON
    process.stdout.write(JSON.stringify(runGames(JSON.parse(argv[child + 1] ?? '{}') as Job)));
    return;
  }
  const args = parseArgs(argv);
  if (!args.bars) {
    const t = await runMany(args.games, args.players, args.levels, args.rounds, args.seed, args.workers, args.setup);
    const people = args.setup.people
      ? { count: args.setup.people.count, style: args.setup.people.style }
      : undefined;
    console.log(
      JSON.stringify(
        report(t, {
          players: args.players,
          levels: args.levels,
          rounds: args.rounds,
          ...(people ? { people } : {}),
          ...(args.setup.learn ? { learnedHabits: habitRates(t), learnedBots: learnedSummary(t) } : {}),
        }),
        null,
        2,
      ),
    );
    return;
  }

  // Pass bars (CODE.md 9m.4), slice A: 2000 four-player games each.
  const N = 2000;
  const rounds = args.rounds;
  const mixed = await runMany(N, 4, ['normal', 'random'], rounds, args.seed, args.workers);
  const normalAvg = mean(mixed.byLevel.get('normal'));
  const randomAvg = mean(mixed.byLevel.get('random'));
  const vsRandom = normalAvg !== null && randomAvg !== null ? Math.round((randomAvg - normalAvg) * 1000) / 1000 : null;

  const versus = await runMany(N, 4, ['normal', 'easy'], rounds, args.seed + 1_000_000, args.workers);
  const normalVsEasyAvg = mean(versus.byLevel.get('normal'));
  const easyAvg = mean(versus.byLevel.get('easy'));
  const vsEasy = normalVsEasyAvg !== null && easyAvg !== null ? Math.round((easyAvg - normalVsEasyAvg) * 1000) / 1000 : null;

  const timing = await runMany(200, 4, ['easy', 'normal'], rounds, args.seed + 2_000_000, args.workers);
  const p95 = (level: string): number | null => {
    const ms = (timing.decisionMs.get(level) ?? []).slice().sort((a, b) => a - b);
    return percentile(ms, 0.95);
  };

  // Slice D (Hard): 2000 four-player games, 2 Hard and 2 Normal seats; and 200 games for timing.
  const hardVersus = await runMany(N, 4, ['hard', 'normal'], rounds, args.seed + 3_000_000, args.workers);
  const hardAvg = mean(hardVersus.byLevel.get('hard'));
  const normalVsHardAvg = mean(hardVersus.byLevel.get('normal'));
  const vsNormal = hardAvg !== null && normalVsHardAvg !== null ? Math.round((normalVsHardAvg - hardAvg) * 1000) / 1000 : null;
  const hardTiming = await runMany(200, 4, ['hard', 'normal'], rounds, args.seed + 4_000_000, args.workers);
  const hardP95 = percentile((hardTiming.decisionMs.get('hard') ?? []).slice().sort((a, b) => a - b), 0.95);

  const refusedAll = mixed.refused + versus.refused + timing.refused + hardVersus.refused + hardTiming.refused;
  const crashedAll = mixed.crashed + versus.crashed + timing.crashed + hardVersus.crashed + hardTiming.crashed;
  const finishedAll = mixed.finished + versus.finished + timing.finished + hardVersus.finished + hardTiming.finished;
  const gamesAll = mixed.games + versus.games + timing.games + hardVersus.games + hardTiming.games;
  const bars = {
    noRefusedMoves: { value: refusedAll, pass: refusedAll === 0 },
    noCrashes: { value: crashedAll, pass: crashedAll === 0 },
    allGamesFinish: { value: `${finishedAll} of ${gamesAll}`, pass: finishedAll === gamesAll },
    normalBeatsRandomBy0_3: { value: vsRandom, pass: vsRandom !== null && vsRandom >= 0.3 },
    normalBeatsEasyBy0_15: { value: vsEasy, pass: vsEasy !== null && vsEasy >= 0.15 },
    easyP95UnderMs20: { value: p95('easy'), pass: (p95('easy') ?? Infinity) < 20 },
    normalP95UnderMs20: { value: p95('normal'), pass: (p95('normal') ?? Infinity) < 20 },
    hardBeatsNormalBy0_10: { value: vsNormal, pass: vsNormal !== null && vsNormal >= 0.10 },
    hardP95UnderMs150: { value: hardP95, pass: (hardP95 ?? Infinity) < 150 },
  };
  console.log(JSON.stringify({
    note: 'Pass bars, CODE.md 9m.4. Place 1 = first out (lower is better). Gaps: random minus normal, easy minus normal.',
    rounds,
    normalVsRandom: { games: N, normalAvg, randomAvg, gain: vsRandom },
    normalVsEasy: { games: N, normalAvg: normalVsEasyAvg, easyAvg, gain: vsEasy },
    normalVsHard: { games: N, normalAvg: normalVsHardAvg, hardAvg, gain: vsNormal },
    bars,
    allPass: Object.values(bars).every((b) => b.pass),
  }, null, 2));
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
