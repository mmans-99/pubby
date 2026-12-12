// The arena (CODE.md 9m.4): plays whole games with computer players only and
// prints how well each level plays. Run with:
//   npx tsx testbed/ai_arena.ts [--games N] [--players 2..8] [--levels normal,easy,random] [--style classic|people]
//                               [--rounds R] [--seed S]
//   --plays schemer,speedster,folder   a play style for each of the first seats (9bm.E.4); the other seats use
//                              --levels (9bp.I) and --style (default people when --plays is given, else classic)
//   npx tsx testbed/ai_arena.ts --bars     (the pass bars in CODE.md 9m.4, 2000 games each)
//   add --workers N (default: the number of CPU cores). Games are split into N chunks, each run
//   in its own process; each game keeps its seed, so the results do not depend on N (CODE.md 9o.5).
//   --people N                 the first N seats are people (bot code, no computer tag)
//   --people-style bot|careful|reckless|mixed|bluffer   their personality (default bot = a normal bot's random one;
//                              bluffer = the bot code, but leads a high card low 40% of the time)
//   --tweak id.field=value     (9bp.K.3, 4.2.0) testbed only: change one play style's number for this run, e.g.
//                              --tweak speedster.askMaxCards=12 (repeat it, or comma-separate); echoed in the output
//   --slap-mode search|topTwo|rule  (9bp.M, 4.2.0) testbed only: how a styled Hard seat (--plays) picks a slap.
//                              topTwo = drop candidates with two higher cards of their suit (9bp.N: the game's default
//                              for every Hard seat, Classic Hard included); search = the old code; rule = the rule card.
//                              The mode applies to the --plays seats only; other Hard seats stay topTwo. Echoed in the output
//   --rotate                   game g uses the (g mod n!)-th seat order (every seat and every neighbour equally; 9ay.I)
//   --levels normal,old-normal   old-normal / old-hard seats play the frozen AI in testbed/ai_old (before/after bars, 9as)
//   e.g. --games 2000 --people 4   the people seats play the bot code; the computer seats' places are reported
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
import type { Decision } from '../src/ai/decide.ts';
import type { AiSeen } from '../src/ai/seen.ts';
import type { Memory } from '../src/ai/memory.ts';
import { setSlapModeForTest, takeLeadTag, type SlapMode } from '../src/ai/moves.ts';
import type { PlayerId } from '../src/session/types.ts';
import { isJoker, isStandard, SUITS, type Suit } from '../src/rules/cards.ts';
import { playStyle, PLAY_STYLE_IDS, tweakPlayStyle, type PlayStyleId } from '../src/ai/playstyles.ts';
import { yetToPlay } from '../src/ai/eval.ts';
import { decide as oldDecide } from './ai_old/decide.ts';
import { decide as prevDecide } from './ai_prev/decide.ts';
import { decide as baseDecide } from './ai_base371/decide.ts';

interface Args {
  games: number;
  players: number;
  levels: SeatLevel[];
  rounds: number;
  seed: number;
  bars: boolean;
  workers: number;
  setup: ArenaSetup;
  rotate: boolean;
}

/** The arena setup from the command line. Empty people = the arena as before (all computer seats). */
export interface ArenaSetup {
  readonly people?: PeopleSetup;
  /** 9az.4 (3.7.0): the computer-player style for every computer seat (`--style classic|people`, default classic). */
  readonly style?: 'classic' | 'people';
  /** 9bm.E.4 (4.1.0): `--plays`: a play style for each of the first seats (the others are Like people Normal). */
  readonly plays?: readonly PlayStyleId[];
  /** 9bp.K.3 (4.2.0): `--tweak id.field=value` (testbed only), applied to the play styles before any game. */
  readonly tweaks?: readonly string[];
  /** 9bp.M (4.2.0): `--slap-mode` (testbed only), applied to the `plays` seats (all styled seats if no plays). */
  readonly slapMode?: SlapMode;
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
  /** 3.6.0 (9ay.I): shift the seat levels by one each game, so every level plays every seat equally. */
  rotate?: boolean;
}

const STYLES: readonly PeopleSetup['style'][] = ['bot', 'careful', 'reckless', 'mixed', 'bluffer'];

/** 9bp.K.3 (4.2.0): the `--tweak` values, each `id.field=value` (repeat the flag or comma-separate). */
function parseTweaks(argv: string[]): string[] {
  const out: string[] = [];
  argv.forEach((a, i) => {
    if (a !== '--tweak') return;
    for (const part of (argv[i + 1] ?? '').split(',')) {
      const t = part.trim();
      if (t === '') continue;
      const m = /^([a-z]+)\.([A-Za-z.]+)=(.+)$/.exec(t);  // 9bp.L.1: the value is a number, or a string (base=hard)
      if (!m || !(PLAY_STYLE_IDS as readonly string[]).includes(m[1] ?? '')) throw new Error(`--tweak: use id.field=value, e.g. speedster.askMaxCards=12 or speedster.base=hard (got ${t})`);
      out.push(t);
    }
  });
  return out;
}

/** 9bp.M (4.2.0): apply `--slap-mode` to the `--plays` seats (testbed only; the game never sets it). */
function applySlapMode(setup: ArenaSetup | undefined): void {
  setSlapModeForTest(setup?.slapMode ?? 'topTwo', setup?.plays ? new Set<PlayStyleId>(setup.plays) : undefined);
}

/** 9bp.K.3 (4.2.0): apply `id.field=value` tweaks to the play styles (throws on an unknown field). */
function applyTweaks(list: readonly string[]): void {
  for (const t of list) {
    const m = /^([a-z]+)\.([A-Za-z.]+)=(.+)$/.exec(t);
    if (!m) throw new Error(`--tweak: bad value ${t}`);
    const raw = m[3] as string;
    // 9bp.L.1: a number stays a number; anything else (normal, hard) stays a string.
    const value: number | string = /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw;
    tweakPlayStyle(m[1] as PlayStyleId, m[2] as string, value);
  }
}

function parseArgs(argv: string[]): Args {
  const get = (name: string): string | undefined => {
    const i = argv.indexOf(`--${name}`);
    return i === -1 ? undefined : argv[i + 1];
  };
  const levels = (get('levels') ?? 'normal').split(',').map((x) => x.trim()) as SeatLevel[];
  const style = (get('people-style') ?? 'bot') as PeopleSetup['style'];
  if (!STYLES.includes(style)) throw new Error(`--people-style must be one of ${STYLES.join(', ')}`);
  const count = Number(get('people') ?? 0);
  const playsArg = get('plays');
  const plays = playsArg ? playsArg.split(',').map((x) => x.trim()) : undefined;
  for (const p of plays ?? []) {
    if (!(PLAY_STYLE_IDS as readonly string[]).includes(p)) throw new Error(`--plays: unknown style ${p} (use ${PLAY_STYLE_IDS.join(', ')})`);
  }
  // 9bp.I (4.2.0): --style sets the seats with no --plays style (default classic; with --plays and no --style, people as before).
  const styleArg = get('style');
  if (styleArg !== undefined && styleArg !== 'classic' && styleArg !== 'people') throw new Error('--style must be classic or people');
  const aiStyleArg: 'classic' | 'people' = styleArg ?? (plays ? 'people' : 'classic');
  const tweaks = parseTweaks(argv);
  const slapArg = get('slap-mode');
  if (slapArg !== undefined && !['search', 'topTwo', 'rule'].includes(slapArg)) throw new Error('--slap-mode must be search, topTwo or rule');
  const setup: ArenaSetup = {
    ...(slapArg !== undefined ? { slapMode: slapArg as SlapMode } : {}),
    ...(count > 0 ? { people: { count, style } } : {}),
    style: aiStyleArg,
    ...(plays ? { plays: plays as PlayStyleId[] } : {}),
    ...(tweaks.length > 0 ? { tweaks } : {}),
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
    rotate: argv.includes('--rotate'),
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
  /** 3.5.0: the think time the app would show (persona.ts thinkMs), by level, computer seats only. */
  thinkMs: Map<string, number[]>;
  /** 9ap.8: applied take-card asks by level, and computer seat-rounds by level (for asks per round). */
  asks: Map<string, number>;
  seatRounds: Map<string, number>;
  /** Places of computer seats only (no people seats), by level. */
  computerByLevel: Map<string, Acc>;
  /** 3.6.0 (9ay.I): computer seat-rounds that reached the last two (place n-1 or n), and those that ended last. */
  lastTwo: Map<string, number>;
  lastPlace: Map<string, number>;
  /** 9bm.E.4: places of the styled seats, by style. */
  byStyle: Map<string, Acc>;
  tally: Tally;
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
    thinkMs: new Map(),
    asks: new Map(),
    seatRounds: new Map(),
    computerByLevel: new Map(),
    lastTwo: new Map(),
    lastPlace: new Map(),
    byStyle: new Map(),
    tally: emptyTally(),
  };
}

function add(map: Map<string | number, Acc>, key: string | number, value: number): void {
  const a = map.get(key) ?? { sum: 0, n: 0 };
  a.sum += value;
  a.n += 1;
  map.set(key, a);
}

/**
 * 3.6.0 (CODE.md 9ay.I): counts gathered while the games are played, by seat level (computer seats only):
 * decisions facing the final-two choice, pick-ups among them, forfeits (any time), take-cards requests answered,
 * and refusals. Lasts two and last places come from the places (see absorb).
 */
export interface Tally {
  finalTwo: Record<string, number>;
  finalTwoPickUps: Record<string, number>;
  forfeits: Record<string, number>;
  answers: Record<string, number>;
  refusals: Record<string, number>;
  /** 9bb (3.7.1): computer card leads, and the Like people leads from the middle and attacks (by level). */
  leads: Record<string, number>;
  attackLeads: Record<string, number>;
  attackSlaps: Record<string, number>;
  attackSlapsOther: Record<string, number>;
  /** Middle leads and leads, early (trick 1 to 7) and later (trick 8 on) with 3+ of the suit. */
  leadsEarly: Record<string, number>;
  middleEarly: Record<string, number>;
  leadsLate3: Record<string, number>;
  middleLate3: Record<string, number>;
  /** Computer take-cards asks, as histograms keyed `level:value` (hand size, trick, target's cards). */
  askHand: Record<string, number>;
  askTrick: Record<string, number>;
  askTarget: Record<string, number>;
  /** 9bm.E.4 (4.1.0): counts for the styled seats, keyed `ID:metric` (see tallyStyled and styleReport). */
  styled: Record<string, number>;
}

function emptyTally(): Tally {
  return {
    finalTwo: {}, finalTwoPickUps: {}, forfeits: {}, answers: {}, refusals: {},
    leads: {}, attackLeads: {}, attackSlaps: {}, attackSlapsOther: {},
    leadsEarly: {}, middleEarly: {}, leadsLate3: {}, middleLate3: {},
    askHand: {}, askTrick: {}, askTarget: {}, styled: {},
  };
}

/** 9bb: per game, the attack lead waiting for its trick to end (its slap, or a clean trick end). */
interface GameWatch { attacker: PlayerId | null; level: string; scanned: number }

function bump(map: Record<string, number>, key: string, by = 1): void {
  map[key] = (map[key] ?? 0) + by;
}

function addTally(into: Tally, from: Tally): void {
  for (const k of Object.keys(from) as (keyof Tally)[]) {
    for (const [level, n] of Object.entries(from[k])) bump(into[k], level, n);
  }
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
  for (const [level, n] of Object.entries(r.asks)) t.asks.set(level, (t.asks.get(level) ?? 0) + (n ?? 0));
  const players = r.seats.length;
  r.seats.forEach((seat) => {
    if (seat.person) return;
    t.seatRounds.set(seat.level, (t.seatRounds.get(seat.level) ?? 0) + seat.places.length);
    for (const place of seat.places) {
      if (place >= players - 1) t.lastTwo.set(seat.level, (t.lastTwo.get(seat.level) ?? 0) + 1);
      if (place === players) t.lastPlace.set(seat.level, (t.lastPlace.get(seat.level) ?? 0) + 1);
    }
  });
  r.seats.forEach((seat) => {
    if (!seat.play) return;
    for (const place of seat.places) add(t.byStyle, seat.play, place);
    bump(t.tally.styled, `R:${seat.play}`, seat.places.length);
  });
  for (const d of r.decisionMs) {
    const list = t.decisionMs.get(d.level) ?? [];
    list.push(d.ms);
    t.decisionMs.set(d.level, list);
  }
  for (const d of r.thinkMs) {
    const list = t.thinkMs.get(d.level) ?? [];
    list.push(d.ms);
    t.thinkMs.set(d.level, list);
  }
}

function report(t: Totals, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const decision: Record<string, unknown> = {};
  for (const [level, ms] of t.decisionMs) {
    const sorted = ms.slice().sort((a, b) => a - b);
    decision[level] = { calls: sorted.length, p50ms: percentile(sorted, 0.5), p95ms: percentile(sorted, 0.95) };
  }
  // 3.5.0 (9at.4 step 4): the think time the app would show, average and p95, by level (computer seats).
  const think: Record<string, unknown> = {};
  for (const [level, ms] of t.thinkMs) {
    const sorted = ms.slice().sort((a, b) => a - b);
    think[level] = { calls: sorted.length, avgMs: mean({ sum: sorted.reduce((a, b) => a + b, 0), n: sorted.length }), p95Ms: percentile(sorted, 0.95) };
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
    thinkTime: think,
    // 9ap.8: take-card asks per computer round, by level (asks applied / computer seat-rounds, all rounds incl. Ultimate asks).
    asksPerComputerRound: Object.fromEntries([...t.seatRounds].map(([k, rounds]) => [k, Math.round(((t.asks.get(k) ?? 0) / rounds) * 1000) / 1000])),
    // 3.6.0 (9ay.I): the endgame numbers, by seat level (computer seats). Rates are rounded to 3 places.
    endgame: endgameReport(t),
    // 9bb (3.7.1): Like people's asks, attack leads and middle leads (computer seats).
    people9bb: nineReport(t),
    ...extra,
  };
}

/** 9bb (3.7.1): the Like people numbers the plan asks for, per computer level: asks (B.5), attack leads (C.4), middle leads (D.2). */
function nineReport(t: Totals): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const rate = (n: number, d: number | undefined): number | null => (d && d > 0 ? Math.round((n / d) * 1000) / 1000 : null);
  const median = (hist: Record<string, number>, level: string): number | null => {
    const vals: number[] = [];
    for (const [k, n] of Object.entries(hist)) {
      const [lv, v] = k.split(':');
      if (lv === level) for (let i = 0; i < n; i++) vals.push(Number(v));
    }
    if (vals.length === 0) return null;
    vals.sort((a, b) => a - b);
    const mid = vals.length >> 1;
    return vals.length % 2 ? (vals[mid] ?? null) : ((vals[mid - 1] ?? 0) + (vals[mid] ?? 0)) / 2;
  };
  for (const level of new Set([...Object.keys(t.tally.leads)])) {
    const leads = t.tally.leads[level];
    const attacks = t.tally.attackLeads[level] ?? 0;
    const slaps = t.tally.attackSlaps[level] ?? 0;
    const asks = Object.entries(t.tally.askHand).filter(([k]) => k.startsWith(`${level}:`)).reduce((a, [, n]) => a + n, 0);
    out[level] = {
      leads,
      attackLeadsPer100Leads: rate(attacks * 100, leads),
      attackSlaps: slaps,
      attackSlapsOnOthersShare: rate(t.tally.attackSlapsOther[level] ?? 0, slaps),
      middleShareEarly: rate(t.tally.middleEarly[level] ?? 0, t.tally.leadsEarly[level]),
      middleShareLaterWith3Plus: rate(t.tally.middleLate3[level] ?? 0, t.tally.leadsLate3[level]),
      asks,
      askMedianHandSize: median(t.tally.askHand, level),
      askMedianTrick: median(t.tally.askTrick, level),
      askMedianTargetCards: median(t.tally.askTarget, level),
    };
  }
  return out;
}

function endgameReport(t: Totals): Record<string, unknown> {
  const levels = new Set<string>([...t.seatRounds.keys()]);
  const out: Record<string, unknown> = {};
  const rate = (n: number, d: number | undefined): number | null => (d && d > 0 ? Math.round((n / d) * 1000) / 1000 : null);
  for (const level of levels) {
    const finalTwo = t.tally.finalTwo[level] ?? 0;
    const answers = t.tally.answers[level] ?? 0;
    out[level] = {
      finalTwoChoices: finalTwo,
      pickUpsPerFinalTwo: rate(t.tally.finalTwoPickUps[level] ?? 0, finalTwo),
      lastTwoSeatRounds: t.lastTwo.get(level) ?? 0,
      forfeitsPerLastTwo: rate(t.tally.forfeits[level] ?? 0, t.lastTwo.get(level)),
      takeAsksAnswered: answers,
      refusalsPerAsk: rate(t.tally.refusals[level] ?? 0, answers),
      // Last-place rate over all computer seat-rounds, and over those that reached the last two.
      lastPlaceRate: rate(t.lastPlace.get(level) ?? 0, t.seatRounds.get(level)),
      lastPlaceRateInLastTwo: rate(t.lastPlace.get(level) ?? 0, t.lastTwo.get(level)),
    };
  }
  return out;
}

/**
 * 3.6.0 (9ay.I): the seat levels for game g (repeated to the player count). With --rotate, game g uses the
 * (g mod n!)-th ordering of the seats, so every level sits in every seat and next to every other level
 * equally often (a plain shift keeps the same neighbours, and the player after you is the one who slaps you).
 */
function levelsFor(job: Job, g: number): SeatLevel[] {
  const full = Array.from({ length: job.players }, (_, i) => job.levels[i % job.levels.length] ?? 'normal');
  if (!job.rotate) return full;
  return seatOrder(full.length, g).map((i) => full[i] as SeatLevel);
}

/** 3.6.0 (9ay.I): game g's seat order, as indexes into the seats (the same permutation for levels and styles). */
function seatOrder(n: number, g: number): number[] {
  let fact = 1;
  for (let i = 2; i <= n; i++) fact *= i;
  let k = g % fact;
  const pool = Array.from({ length: n }, (_, i) => i);
  const out: number[] = [];
  for (let i = n; i > 0; i--) {
    fact /= i;
    const idx = Math.floor(k / fact);
    k %= fact;
    out.push(pool.splice(idx, 1)[0] as number);
  }
  return out;
}

/** The arena's computer seats, by level, from one game's own decisions (not the people seats). */
function tallyDecision(
  tally: Tally,
  job: Job,
  levels: readonly SeatLevel[],
  seen: AiSeen,
  decision: Decision,
  memory: Memory,
  watch: GameWatch,
  log: readonly { event: { type: string; slapped?: string } }[],
  plays?: readonly (PlayStyleId | undefined)[],
): void {
  // 9bb: the tag is read for every decision, so a stale one never reaches the next card.
  const tag = takeLeadTag();
  const order = seen.session.order;
  const seat = order.indexOf(seen.me);
  const people = job.setup?.people?.count ?? 0;
  // 9bb: where the slaps of attack leads landed (scanned from the game log, every computer decision).
  for (; watch.scanned < log.length; watch.scanned++) {
    const ev = (log[watch.scanned] as { event: { type: string; slapped?: string } }).event;
    if (watch.attacker !== null && ev.type === 'slapped') {
      bump(tally.attackSlaps, watch.level);
      if (ev.slapped !== watch.attacker) bump(tally.attackSlapsOther, watch.level);
      watch.attacker = null;
    } else if (watch.attacker !== null && ev.type === 'trickResolved') {
      watch.attacker = null;
    }
  }
  // 9bm.E.4 (4.1.0): the styled seats' counts (see tallyStyled).
  const styled = seat >= 0 ? plays?.[seat] : undefined;
  if (styled) tallyStyled(tally, styled, seen, decision, memory);
  if (seat < 0 || seat < people) return;
  const level = levels[seat] ?? 'normal';
  if (level === 'random' || level === 'easy') return;
  const trick = memory.trickCount + 1;
  const cardOf = (id: string) => seen.view.myHand.find((c) => c.id === id);
  if (seen.view.ledSuit === null) {
    const play = decision.actions.find((a) => a.type === 'playCard');
    if (play && play.type === 'playCard') {
      bump(tally.leads, level);
      const card = cardOf(play.cardId);
      const sameSuit = card && isStandard(card) ? seen.view.myHand.filter((c) => isStandard(c) && c.suit === card.suit).length : 0;
      // Early middle share is over leads holding 2+ of the suit, as in the recordings (project doc section 3).
      if (trick < 8 && sameSuit >= 2) bump(tally.leadsEarly, level);
      if (trick >= 8 && sameSuit >= 3) bump(tally.leadsLate3, level);
      if (tag && tag.cardId === play.cardId) {
        if (tag.kind === 'attack') {
          bump(tally.attackLeads, level);
          watch.attacker = seen.me;
          watch.level = level;
        } else {
          if (trick < 8 && sameSuit >= 2) bump(tally.middleEarly, level);
          if (trick >= 8 && sameSuit >= 3) bump(tally.middleLate3, level);
        }
      }
    }
  }
  for (const a of decision.actions) {
    if (a.type === 'requestTake' && a.by === seen.me) {
      bump(tally.askHand, `${level}:${seen.view.myHand.length}`);
      bump(tally.askTrick, `${level}:${trick}`);
      const target = seen.view.players.find((p) => p.id === a.target);
      bump(tally.askTarget, `${level}:${target?.cardCount ?? 0}`);
    }
  }
  if (seen.view.pendingFinalTwo === seen.me) {
    bump(tally.finalTwo, level);
    if (decision.actions.some((a) => a.type === 'pickUpWastePile')) bump(tally.finalTwoPickUps, level);
  }
  for (const a of decision.actions) {
    if (a.type === 'forfeit') bump(tally.forfeits, level);
    if (a.type === 'answerTake') {
      bump(tally.answers, level);
      if (!a.accept) bump(tally.refusals, level);
    }
  }
}

/**
 * 9bm.E.4 (4.1.0): what a styled seat did, for the style report, keyed `ID:metric` in tally.styled.
 * LP / LH (by phase early, mid, late): leads and leads of J or higher; LN / LL: standard leads and leads of 6 or lower;
 * VL: leads into a suit someone still holding cards is known to be out of; SL / SH: slaps and slaps with my highest card;
 * OD / OT: follows with someone after me known void and a lower card of the led suit in hand (OD), and those that went
 * over the top (OT); JHn: a joker played with n cards; AS: take-cards asks; FO: forfeits.
 */
function tallyStyled(tally: Tally, id: PlayStyleId, seen: AiSeen, decision: Decision, memory: Memory): void {
  const v = seen.view;
  const hand = v.myHand;
  const n = hand.length;
  const phase = n >= 0.66 * memory.startSize ? 'early' : n <= 4 ? 'late' : 'mid';
  for (const a of decision.actions) {
    if (a.type === 'requestTake' && a.by === seen.me) bump(tally.styled, `${id}:AS`);
    if (a.type === 'forfeit') bump(tally.styled, `${id}:FO`);
  }
  const act = decision.actions.find((a) => a.type === 'playCard');
  if (!act || act.type !== 'playCard') return;
  const card = hand.find((c) => c.id === act.cardId);
  if (!card) return;
  if (isJoker(card)) {
    bump(tally.styled, `${id}:JH${n}`);
    return;
  }
  if (!isStandard(card)) return;
  const std = hand.filter(isStandard);
  if (v.ledSuit === null) {
    bump(tally.styled, `${id}:LN`);
    bump(tally.styled, `${id}:LP:${phase}`);
    if (card.rank >= 11) bump(tally.styled, `${id}:LH:${phase}`);
    if (card.rank <= 6) bump(tally.styled, `${id}:LL`);
    const bad = new Set<Suit>();
    for (const p of memory.order) {
      if (p === seen.me || (v.players.find((x) => x.id === p)?.cardCount ?? 0) === 0) continue;
      for (const s of memory.voids[p] ?? []) bad.add(s);
    }
    if (bad.has(card.suit)) bump(tally.styled, `${id}:VL`);
  } else if (card.suit !== v.ledSuit) {
    if (std.length > 0) {
      bump(tally.styled, `${id}:SL`);
      if (card.rank === Math.max(...std.map((c) => c.rank))) bump(tally.styled, `${id}:SH`);
    }
  } else {
    const led = v.ledSuit as Suit;
    const someoneVoid = yetToPlay(memory, seen).some((p) => memory.voids[p]?.has(led) === true);
    const topRank = Math.max(0, ...memory.trick.filter((t) => t.card.suit === led).map((t) => t.card.rank));
    const lowerSafe = std.some((c) => c.suit === led && c.rank < topRank);
    if (someoneVoid && lowerSafe) {
      bump(tally.styled, `${id}:OD`);
      if (card.rank > topRank) bump(tally.styled, `${id}:OT`);
    }
  }
}

/** Plays the games of one chunk, in order. Returns the results and the endgame tally. */
function runGames(job: Job): { results: BotGameResult[]; tally: Tally } {
  applyTweaks(job.setup?.tweaks ?? []);  // 9bp.K.3: child processes get the tweaks here
  applySlapMode(job.setup);  // 9bp.M: and the slap mode
  const out: BotGameResult[] = [];
  const tally = emptyTally();
  for (let g = job.from; g < job.to; g++) {
    let levels = levelsFor(job, g);
    // 9bm.E.4 (4.1.0): --plays gives the first seats their styles; under --rotate the styles rotate with the seats.
    let plays: (PlayStyleId | undefined)[] | undefined;
    if (job.setup?.plays) {
      const fixed = job.setup.plays;
      const order = job.rotate ? seatOrder(job.players, g) : Array.from({ length: job.players }, (_, i) => i);
      plays = order.map((i) => fixed[i]);
      // 9bp.I (4.2.0): a seat with no style keeps the --levels level (it was fixed to Normal before).
      levels = plays.map((p, k) => (p ? playStyle(p).base : (levels[k] ?? 'normal')) as SeatLevel);
    }
    const watch: GameWatch = { attacker: null, level: '', scanned: 0 };
    out.push(
      playBotGame({
        players: job.players,
        levels,
        rounds: job.rounds,
        seed: job.seedBase + g,
        ...(job.setup?.people ? { people: job.setup.people } : {}),
        // 9az.4 (3.7.0): Like people for every computer seat when --style people.
        ...(job.setup?.style ? { style: job.setup.style } : {}),
        ...(plays ? { plays } : {}),
        // 9as.3 (3.2.2): the frozen AI for old-normal / old-hard seats (testbed/ai_old, see its README).
        oldDecide: oldDecide,
        // 3.6.0 (9ay.I): the 3.5.0 AI for prev-normal / prev-hard seats (testbed/ai_prev).
        prevDecide: prevDecide,
        // 9bc.C.6 (3.7.2): the 3.7.1 AI for base-normal / base-hard seats (testbed/ai_base371).
        baseDecide: baseDecide,
        // 3.5.0: --no-grudges sets PUBBY_NO_GRUDGES for this run and its child processes (the grudge bar).
        noGrudges: process.env['PUBBY_NO_GRUDGES'] === '1',
        onDecision: ({ seen, memory, decision, session }) => tallyDecision(tally, job, levels, seen, decision, memory, watch, session.log, plays),
      }),
    );
  }
  return { results: out, tally };
}

/** Runs one chunk in a child process (same file, child mode) and reads its results back. */
function runChunk(job: Job): Promise<{ results: BotGameResult[]; tally: Tally }> {
  return new Promise((resolve, reject) => {
    const self = fileURLToPath(import.meta.url);
    execFile(process.execPath, ['--import', 'tsx', self, '--child', JSON.stringify(job)], { maxBuffer: 1 << 30 }, (err, stdout) => {
      if (err) reject(err);
      else resolve(JSON.parse(stdout) as { results: BotGameResult[]; tally: Tally });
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
  rotate = false,
): Promise<Totals> {
  const t = emptyTotals();
  const n = Math.max(1, Math.min(workers, games));
  const jobs: Job[] = [];
  for (let w = 0; w < n; w++) {
    jobs.push({ players, levels, rounds, seedBase, from: Math.floor((games * w) / n), to: Math.floor((games * (w + 1)) / n), setup, rotate });
  }
  const parts = n === 1 ? [runGames(jobs[0]!)] : await Promise.all(jobs.map(runChunk));
  for (const part of parts) {
    for (const r of part.results) absorb(t, r);
    addTally(t.tally, part.tally);
  }
  return t;
}

/** 9bm.E.4 (4.1.0): the styled seats, per style: rates in percent (targets from playstyles.ts), per round counts. */
function styleReport(t: Totals): Record<string, unknown> {
  const c = t.tally.styled;
  const get = (k: string): number => c[k] ?? 0;
  const pct = (a: number, b: number): number | null => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);
  const out: Record<string, unknown> = {};
  for (const id of PLAY_STYLE_IDS) {
    const rounds = get(`R:${id}`);
    if (rounds === 0) continue;
    const st = playStyle(id);
    const lead = (kind: 'LH' | 'LP', ph?: string): number => (ph ? get(`${id}:${kind}:${ph}`) : (['early', 'mid', 'late'] as const).reduce((x, p) => x + get(`${id}:${kind}:${p}`), 0));
    const hist = Object.keys(c).filter((k) => k.startsWith(`${id}:JH`)).map((k) => ({ n: Number(k.slice(`${id}:JH`.length)), v: get(k) })).sort((a, b) => a.n - b.n);
    const jokers = hist.reduce((x, h) => x + h.v, 0);
    let acc = 0;
    let median: number | null = null;
    for (const h of hist) {
      acc += h.v;
      if (median === null && acc >= jokers / 2) median = h.n;
    }
    out[id] = {
      name: st.name,
      seatRounds: rounds,
      averagePlace: mean(t.byStyle.get(id)),
      highLeadPct: {
        early: pct(get(`${id}:LH:early`), get(`${id}:LP:early`)), mid: pct(get(`${id}:LH:mid`), get(`${id}:LP:mid`)),
        late: pct(get(`${id}:LH:late`), get(`${id}:LP:late`)), overall: pct(lead('LH'), lead('LP')),
        target: { early: st.leadHigh.early * 100, mid: st.leadHigh.mid * 100, late: st.leadHigh.late * 100 },
      },
      lowLeadPct: { value: pct(get(`${id}:LL`), get(`${id}:LN`)), target: st.leadLow * 100 },
      slapHighestPct: { value: pct(get(`${id}:SH`), get(`${id}:SL`)), target: st.slapHigh * 100 },
      overTopInDangerPct: { value: pct(get(`${id}:OT`), get(`${id}:OD`)), target: st.overTop * 100 },
      voidLeadPct: { value: pct(get(`${id}:VL`), get(`${id}:LN`)), targetVoidSlip: st.voidSlip * 100 },
      jokerHandMedian: median,
      jokerPlays: jokers,
      asksPerRound: Math.round((get(`${id}:AS`) / rounds) * 1000) / 1000,
      forfeitsPerRound: Math.round((get(`${id}:FO`) / rounds) * 1000) / 1000,
    };
  }
  return out;
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const child = argv.indexOf('--child');
  if (child !== -1) {  // child mode: play one chunk and print its results as JSON
    process.stdout.write(JSON.stringify(runGames(JSON.parse(argv[child + 1] ?? '{}') as Job)));
    return;
  }
  const args = parseArgs(argv);
  applyTweaks(args.setup.tweaks ?? []);
  applySlapMode(args.setup);
  if (argv.includes('--no-grudges')) process.env['PUBBY_NO_GRUDGES'] = '1';
  if (!args.bars) {
    const t = await runMany(args.games, args.players, args.levels, args.rounds, args.seed, args.workers, args.setup, args.rotate);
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
          ...(args.setup.plays ? { styles: styleReport(t) } : {}),
          ...(args.setup.tweaks ? { tweaks: args.setup.tweaks } : {}),
          ...(args.setup.slapMode ? { slapMode: args.setup.slapMode } : {}),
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
