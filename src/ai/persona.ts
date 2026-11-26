/**
 * Computer player levels, personalities and thinking times. See PROJECT.md 12c
 * and CODE.md 9m.3. Pure: seeded randomness only.
 */

import type { Rng } from '../rules/rng.ts';

export type Level = 'easy' | 'normal' | 'hard';
export type Personality = 'careful' | 'reckless' | 'counter' | 'windup';
export type Speed = 'relaxed' | 'normal' | 'fast';

export interface Persona {
  readonly level: Level;
  readonly personality: Personality;
}

export const PERSONALITIES: readonly Personality[] = ['careful', 'reckless', 'counter', 'windup'];

/** Levels the setup screen can give a computer player (CODE.md 9m.7). */
export type SetupLevel = 'easy' | 'normal' | 'hard';

/** What "Mixed" draws from (all three levels from slice D). */
export const MIXED_LEVELS: readonly SetupLevel[] = ['easy', 'normal', 'hard'];

export function mixedLevel(rng: Rng): SetupLevel {
  return MIXED_LEVELS[Math.floor(rng() * MIXED_LEVELS.length)] ?? 'normal';
}

/** How each personality nudges the rules of thumb (never what it can see). */
export const PERSONALITY_WEIGHTS: Record<Personality, { risk: number; jokerSave: number; reactRate: number; reshuffleBar: number }> = {
  careful: { risk: 0.7, jokerSave: 1.3, reactRate: 0.7, reshuffleBar: 0.9 },
  reckless: { risk: 1.4, jokerSave: 0.7, reactRate: 0.9, reshuffleBar: 1.1 },
  counter: { risk: 1.0, jokerSave: 1.0, reactRate: 0.8, reshuffleBar: 1.0 },
  windup: { risk: 1.0, jokerSave: 1.0, reactRate: 1.0, reshuffleBar: 1.0 },
};

export function randomPersona(level: Level, rng: Rng): Persona {
  const personality = PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)] ?? 'counter';
  return { level, personality };
}

/** Kinds of decision, from how much there is to think about. */
export type ThinkKind = 'forced' | 'easy' | 'hard';

const THINK_MS: Record<ThinkKind, [number, number]> = {
  forced: [400, 700],
  easy: [900, 1800],
  hard: [1300, 2500],
};

const SPEED_FACTOR: Record<Speed, number> = { relaxed: 1.5, normal: 1, fast: 0.5 };

/** A thinking time in milliseconds, for the kind of decision and the speed setting (Easy, taps: unchanged). */
export function thinkMs(kind: ThinkKind, speed: Speed, rng: Rng): number;
/**
 * 3.5.0 (CODE.md 9at.4 step 2): with `effort` (0 to 1: how much there was to weigh) the time follows a human's:
 * forced 300 to 700 ms; otherwise 500 + effort × 1800 + up to 500 ms; stakes (my last card, the final two,
 * an ask, a pick-up choice) add 600 ms, and a hard stake with effort over 0.7 sometimes gives a long "hmm" of
 * 3 to 4 s. Capped at 4 s after the speed setting.
 */
export function thinkMs(kind: ThinkKind, speed: Speed, rng: Rng, effort: number, stakes: boolean): number;
export function thinkMs(kind: ThinkKind, speed: Speed, rng: Rng, effort?: number, stakes?: boolean): number {
  if (effort === undefined) {
    const [lo, hi] = THINK_MS[kind];
    return Math.round((lo + rng() * (hi - lo)) * SPEED_FACTOR[speed]);
  }
  let ms: number;
  if (kind === 'forced') {
    ms = 300 + rng() * 400;
  } else {
    ms = 500 + effort * 1800 + rng() * 500;
    if (stakes) {
      ms += 600;
      if (effort > 0.7 && rng() < 0.25) ms = Math.max(ms, 3000 + rng() * 1000);
    }
  }
  return Math.min(TIMING_CAP_MS, Math.round(ms * SPEED_FACTOR[speed]));
}

/** 3.5.0: the longest a computer player is shown thinking (after the speed setting). */
export const TIMING_CAP_MS = 4000;

/** 3.6.1 (CODE.md 9ba.A.4): after a wait, the time still to go on a thinking move is capped at this. */
export const AFTER_WAIT_MAX_MS = 1200;

/**
 * 3.6.1 (9ba.A.4): the delay before a computer move that was ready (or still thinking) when the table
 * stopped waiting. `leftMs` is the thinking time still to go (already after the speed setting); the
 * delay is capped at AFTER_WAIT_MAX_MS, and never shorter than the settle gap, so a move never
 * lands on the same frame the pop-up closes.
 */
export function afterWaitMs(leftMs: number, settleMs: number): number {
  return Math.max(settleMs, Math.min(Math.max(0, leftMs), AFTER_WAIT_MAX_MS));
}

/**
 * 3.6.1 (9ba.B.1): events that don't change a computer player's move. A pending move stays when
 * only these happen, unless one is a watch ask to that computer player (it must answer the ask first).
 */
const QUIET_EVENTS: ReadonlySet<string> = new Set([
  'peekRequested', 'peekAnswered', 'peekStopped', 'playerReady', 'playerUnready', 'pauseTimeLimitSet', 'dealModeChanged',
]);

/** 3.6.1 (9ba.B.3): true when every event is quiet for the computer player `botId`. */
export function onlyQuiet(events: readonly { readonly type: string; readonly target?: unknown }[], botId: string): boolean {
  return events.every((e) => {
    if (e.type === 'peekRequested' && e.target === botId) return false;
    return QUIET_EVENTS.has(e.type);
  });
}
