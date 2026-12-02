// CODE.md 9bh.B.2 and 9bh.B.3 (3.8.0 checks): whole games and positions that several tests share.
// Each set is played once per test run (cached here), so the tests read the same games instead of
// playing their own. The tests keep their names and their checks; only the games are shared.

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seededRng, shuffle, type Rng } from '../../src/rules/rng.ts';
import type { Card } from '../../src/rules/cards.ts';
import { handOf } from '../../src/session/session.ts';
import { isBlank } from '../../src/net/netgame.ts';
import type { PlayerId, Session } from '../../src/session/types.ts';
import type { Decision } from '../../src/ai/decide.ts';
import type { Memory } from '../../src/ai/memory.ts';
import type { Persona } from '../../src/ai/persona.ts';
import { seenBy, type AiSeen } from '../../src/ai/seen.ts';
import { trustFrom } from '../../src/ai/trust.ts';
import { grudgesFrom, type GrudgeMap } from '../../src/ai/grudge.ts';
import { playBotGame, type PeopleSetup, type SeatLevel } from './botgame.ts';

/**
 * The same session with every unseen card moved around (for the bot `me`).
 * Piles keep their sizes; the bot's own hand, the played cards and the log are unchanged.
 */
export function scrambled(full: Session, me: PlayerId, seed: number): Session {
  const rng: Rng = seededRng(seed);
  const handsSrc = full.play ? full.play.hands : full.deal ? full.deal.hands : full.hands;
  const hands: Record<string, readonly Card[]> = { ...handsSrc };
  const hidden: Record<string, readonly Card[]> = { ...full.hiddenDecks };
  const dealHidden: Record<string, readonly Card[]> = full.deal ? { ...full.deal.hiddenDecks } : {};
  const box: Record<string, readonly Card[]> = {
    remaining: full.deal?.remaining ?? [],
    waste: full.play?.wastePile ?? [],
  };

  const piles: [Record<string, readonly Card[]>, string][] = [];
  for (const p of full.order) if (p !== me && hands[p]) piles.push([hands, p]);
  for (const k of Object.keys(hidden)) piles.push([hidden, k]);
  for (const k of Object.keys(dealHidden)) piles.push([dealHidden, k]);
  if (full.deal) piles.push([box, 'remaining']);
  if (full.play) piles.push([box, 'waste']);

  const pool: Card[] = [];
  for (const [c, k] of piles) pool.push(...(c[k] ?? []));
  const mixed = shuffle(pool, rng);
  let at = 0;
  for (const [c, k] of piles) {
    const len = (c[k] ?? []).length;
    c[k] = mixed.slice(at, at + len);
    at += len;
  }

  return {
    ...full,
    hands: full.deal ? full.hands : hands,
    hiddenDecks: hidden,
    deal: full.deal ? { ...full.deal, remaining: box.remaining ?? [], hands, hiddenDecks: dealHidden } : null,
    play: full.play ? { ...full.play, hands, wastePile: box.waste ?? [] } : null,
  };
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// --- 9bh.B.2: one set of positions for the fair-play checks -----------------------------------------

/** One decision of a computer seat, with everything the five fair-play versions need. */
export interface FairPosition {
  readonly seen: AiSeen;
  /** A copy of the memory as it was at this decision (the game goes on changing the live one). */
  readonly memory: Memory;
  readonly persona: Persona;
  /** The same public view with every hidden card moved (same pile sizes). */
  readonly seenFake: AiSeen;
  /** Trust and grudges replayed from the public log, and the same for the moved view (trust only reads public events and the bot's view). */
  readonly trust: Record<PlayerId, number>;
  readonly trustFake: Record<PlayerId, number>;
  readonly grudges: GrudgeMap;
}

/** Games for the position set: computer seats only (seats 3 and up when there are people seats). */
const FAIR_GAMES: { players: number; seed: number }[] = [
  { players: 2, seed: 3020 }, { players: 2, seed: 3021 },
  { players: 3, seed: 7030 }, { players: 3, seed: 7031 }, { players: 3, seed: 7032 },
  { players: 5, seed: 7050 }, { players: 5, seed: 7051 }, { players: 5, seed: 7052 },
  { players: 8, seed: 7080 }, { players: 8, seed: 7081 }, { players: 8, seed: 7082 },
];

export const FAIR_POSITION_COUNT = 200;
let fairCache: FairPosition[] | null = null;

/** Exactly 200 decisions of computer seats, made once per run. Trust and grudges are on (2 reckless people). */
export function fairPositions(): FairPosition[] {
  if (fairCache) return fairCache;
  const out: FairPosition[] = [];
  for (const g of FAIR_GAMES) {
    if (out.length >= FAIR_POSITION_COUNT) break;
    const people: PeopleSetup | undefined = g.players > 2 ? { count: 2, style: 'reckless' } : undefined;
    const computerFrom = people ? people.count : 0;
    playBotGame({
      players: g.players,
      levels: ['normal', 'easy', 'hard'],
      rounds: 2,
      seed: g.seed,
      ...(people ? { people } : {}),
      onDecision: ({ seen, memory, persona, session }) => {
        if (out.length >= FAIR_POSITION_COUNT) return;
        if (session.order.indexOf(seen.me) < computerFrom) return;
        const events = session.log.map((entry) => entry.event);
        const index = out.length;
        const fullFake = scrambled(session, seen.me, 4242 + index);
        const seenFake = seenBy(fullFake, seen.me, session.log.length - seen.events.length);
        out.push({
          seen,
          memory: structuredClone(memory),
          persona,
          seenFake,
          trust: trustFrom(events, seen.me, session.order, seen),
          trustFake: trustFrom(events, seen.me, session.order, seenFake),
          grudges: grudgesFrom(events, seen.me, session.order),
        });
      },
    });
  }
  if (out.length < FAIR_POSITION_COUNT) throw new Error(`only ${out.length} fair-play positions`);
  fairCache = out;
  return out;
}

// --- 9bh.B.3: one set of whole bot games for the forfeit, legal-move and seen checks ---------------------
//
// The games are played once per run. Each decision is checked as it is made (the checks need the session
// at that moment), and only the results are kept, so the games do not hold every decision in memory.

/** What the checks found in one game. The tests read these; they do not replay the games. */
export interface SharedGame {
  readonly players: number;
  readonly levels: readonly SeatLevel[];
  readonly rounds: number;
  readonly seed: number;
  readonly finished: boolean;
  readonly refused: number;
  readonly crashed: number;
  /** 9ay.E: a computer forfeit that was not in the last two (must be empty). */
  readonly forfeitViolations: string[];
  /** Decisions taken while this seat pair was the last two (for the forfeit test's "was it open" count). */
  readonly couldForfeit: number;
  readonly forfeits: number;
  /** m9.9: a computer player's view that held a card it should not (must be empty). */
  readonly seenViolations: string[];
  /** How many decisions the seen check looked at. */
  readonly seenChecks: number;
  /** m9.9: an event a computer player was shown that carries a card and is not cardPlayed (must be empty). */
  readonly cardEventViolations: string[];
}

interface GameSpec {
  readonly players: number;
  readonly levels: readonly SeatLevel[];
  readonly rounds: number;
  readonly seed: number;
}

/**
 * The legal and seen games: 2, 3, 5 and 8 players, and each of the four level sets the old decide.test.ts
 * played (normal only, easy only, hard only, and the mix with random). Three rounds each.
 */
const LEGAL_LEVEL_SETS: SeatLevel[][] = [['normal'], ['easy'], ['hard'], ['normal', 'easy', 'hard', 'random']];
const LEGAL_GAMES: GameSpec[] = [2, 3, 5, 8].flatMap((n) =>
  LEGAL_LEVEL_SETS.map((levels, i) => ({ players: n, levels, rounds: 3, seed: 40 + n + i * 100 })),
);

/**
 * The forfeit games: 2 to 5 players, one round each, easy, normal and hard. The old test played 200 of
 * them; this set plays 48 (the same mix of player counts) so the whole run stays short.
 */
const FORFEIT_GAMES: GameSpec[] = Array.from({ length: 48 }, (_, g) => ({
  players: 2 + (g % 4),
  levels: ['easy', 'normal', 'hard'] as SeatLevel[],
  rounds: 1,
  seed: 1000 + g,
}));

/** Every card id a player other than `me` holds right now, plus the hidden piles (the seen check's list). */
function unseenIds(s: Session, me: PlayerId): Set<string> {
  const ids = new Set<string>();
  const add = (cs: readonly Card[] | undefined): void => {
    for (const c of cs ?? []) if (!isBlank(c)) ids.add(c.id);
  };
  for (const p of s.order) if (p !== me) add(handOf(s, p));
  for (const d of Object.values(s.hiddenDecks)) add(d);
  if (s.deal) {
    add(s.deal.remaining);
    for (const d of Object.values(s.deal.hiddenDecks)) add(d);
  }
  if (s.play) add(s.play.wastePile);
  return ids;
}

function realIdsIn(cs: readonly Card[]): string[] {
  return cs.filter((c) => !isBlank(c)).map((c) => c.id);
}

/** 9m.9 (seen.test.ts): what one computer player's view of the session holds. Empty when it is clean. */
function seenProblems(session: Session, seen: AiSeen, players: number): string[] {
  const problems: string[] = [];
  const hidden = unseenIds(session, seen.me);
  const copy = seen.session;
  for (const p of copy.order) {
    if (p === seen.me) continue;
    if (realIdsIn(handOf(copy, p)).length > 0) problems.push(`${players} players: ${p}'s hand leaked`);
  }
  if (Object.keys(copy.hiddenDecks).length > 0) problems.push(`${players} players: hidden decks leaked`);
  if (copy.deal) {
    if (Object.keys(copy.deal.hiddenDecks).length > 0) problems.push(`${players} players: deal hidden decks leaked`);
    if (realIdsIn(copy.deal.remaining).length > 0) problems.push(`${players} players: deal pile leaked`);
  }
  if (copy.play && realIdsIn(copy.play.wastePile).length > 0) problems.push(`${players} players: waste pile leaked`);
  const visible = new Set<string>();
  for (const p of copy.order) for (const c of handOf(copy, p)) if (!isBlank(c)) visible.add(c.id);
  for (const id of hidden) if (visible.has(id)) problems.push(`${players} players: unseen card ${id} visible`);
  const mine = seen.view.myHand.map((c) => c.id).join(',');
  const real = handOf(session, seen.me).map((c) => c.id).join(',');
  if (mine !== real) problems.push(`${players} players: my own hand does not match the table`);
  return problems;
}

/** 9ay.E (forfeit.test.ts): a computer forfeit is only ever in the last two (or the pick-up-or-forfeit choice). */
function forfeitFacts(seen: AiSeen, decision: Decision, index: number): { couldForfeit: boolean; forfeits: number; violations: string[] } {
  const play = seen.session.play;
  const couldForfeit = !!play && !play.over && play.pendingFinalTwo !== seen.me &&
    play.order.filter((p) => !play.finished.includes(p)).length === 2 &&
    play.order.filter((p) => !play.finished.includes(p)).includes(seen.me);
  const violations: string[] = [];
  let forfeits = 0;
  for (const a of decision.actions) {
    if (a.type !== 'forfeit') continue;
    forfeits++;
    const inLastTwo = !!play && !play.over && play.order.filter((p) => !play.finished.includes(p)).length === 2;
    if (!(inLastTwo || play?.pendingFinalTwo === seen.me)) violations.push(`decision ${index}: forfeit outside the last two`);
  }
  return { couldForfeit, forfeits, violations };
}

function play(spec: GameSpec): SharedGame {
  const forfeitViolations: string[] = [];
  const seenViolations: string[] = [];
  let couldForfeit = 0;
  let forfeits = 0;
  let seenChecks = 0;
  const cardEventViolations: string[] = [];
  let index = 0;
  const result = playBotGame({
    players: spec.players,
    levels: spec.levels,
    rounds: spec.rounds,
    seed: spec.seed,
    onDecision: ({ seen, decision, session }) => {
      const f = forfeitFacts(seen, decision, index++);
      if (f.couldForfeit) couldForfeit++;
      forfeits += f.forfeits;
      forfeitViolations.push(...f.violations);
      seenViolations.push(...seenProblems(session, seen, spec.players));
      seenChecks++;
      for (const e of seen.events) {
        if (e.type !== 'cardPlayed' && 'card' in e) cardEventViolations.push(`${spec.players} players: ${e.type} carries a card`);
      }
    },
  });
  return {
    players: spec.players,
    levels: spec.levels,
    rounds: spec.rounds,
    seed: spec.seed,
    finished: result.finished,
    refused: result.refused,
    crashed: result.crashed,
    forfeitViolations,
    couldForfeit,
    forfeits,
    seenViolations,
    seenChecks,
    cardEventViolations,
  };
}

export interface SharedBotGames {
  readonly legal: SharedGame[];
  readonly forfeit: SharedGame[];
}

/**
 * A key for the games: the source under src/ and tests/ai/, and the game specs. Node's test runner runs each
 * test file in its own process, so the games are kept on disk (in the temp folder, under this key). Any change
 * to the code or the specs gives a new key, so a run never reads games from older code.
 */
function gamesKey(): string {
  const hash = createHash('sha256');
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (path.endsWith('.ts')) hash.update(`${path}\0`).update(readFileSync(path));
    }
  };
  walk(join(ROOT, 'src'));
  walk(join(ROOT, 'tests', 'ai'));
  hash.update(JSON.stringify([LEGAL_GAMES, FORFEIT_GAMES]));
  return hash.digest('hex').slice(0, 20);
}

let gamesCache: SharedBotGames | null = null;

/** Every shared bot game, played once per run (each one checked as it is played). */
export function sharedBotGames(): SharedBotGames {
  if (gamesCache) return gamesCache;
  const file = join(tmpdir(), `pubby-bot-games-${gamesKey()}.json`);
  if (existsSync(file)) {
    gamesCache = JSON.parse(readFileSync(file, 'utf8')) as SharedBotGames;
    return gamesCache;
  }
  gamesCache = { legal: LEGAL_GAMES.map(play), forfeit: FORFEIT_GAMES.map(play) };
  // Another test file may be writing the same games at the same moment: write a private file, then rename it.
  const temp = `${file}.${process.pid}.tmp`;
  writeFileSync(temp, JSON.stringify(gamesCache));
  renameSync(temp, file);
  return gamesCache;
}
