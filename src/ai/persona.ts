/**
 * Computer player levels, personalities and thinking times. See PROJECT.md 12c
 * and CODE.md 9m.3. Pure: seeded randomness only.
 */

import type { Rng } from '../rules/rng.ts';
import { isPeoplePlay, PEOPLE_PERSONALITIES, PEOPLE_TUNING, type AiStyle } from './people.ts';
import type { PlayStyleId } from './playstyles.ts';

export type Level = 'easy' | 'normal' | 'hard';
/** The first four are Classic's; bold, chancer and quitter come only with the Like people style (9az.2 item 4). */
export type Personality = 'careful' | 'reckless' | 'counter' | 'windup' | 'bold' | 'chancer' | 'quitter';
export type Speed = 'relaxed' | 'normal' | 'fast';

export interface Persona {
  readonly level: Level;
  readonly personality: Personality;
  /** 9az: the computer-player style. Undefined or 'classic' is the 3.6.1 play. */
  readonly style?: AiStyle;
  /** 9bm (4.1.0): the play style of a styled seat (playstyles.ts). Undefined for every other seat. */
  readonly play?: PlayStyleId;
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
  // 9az.2 item 4 (Like people only): bold plays high and often, chancer asks and mixes more, quitter gives up sooner.
  bold: { risk: 1.25, jokerSave: 0.9, reactRate: 1.0, reshuffleBar: 1.0 },
  chancer: { risk: 1.1, jokerSave: 1.0, reactRate: 0.9, reshuffleBar: 1.0 },
  quitter: { risk: 0.9, jokerSave: 1.1, reactRate: 0.8, reshuffleBar: 0.9 },
};

/**
 * One random personality. Classic (and Easy in both styles) draws from the four old ones, as before. Like people
 * Normal and Hard draw from all seven (9az.2 item 4). `style` is kept on the persona only for Like people.
 */
export function randomPersona(level: Level, rng: Rng, style: AiStyle = 'classic'): Persona {
  const pool: readonly Personality[] = isPeoplePlay(style, level) ? [...PERSONALITIES, ...PEOPLE_PERSONALITIES] : PERSONALITIES;
  const personality = pool[Math.floor(rng() * pool.length)] ?? 'counter';
  return style === 'people' ? { level, personality, style } : { level, personality };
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
export function thinkMs(kind: ThinkKind, speed: Speed, rng: Rng, effort: number, stakes: boolean, people?: boolean): number;
export function thinkMs(kind: ThinkKind, speed: Speed, rng: Rng, effort?: number, stakes?: boolean, people = false): number {
  if (effort === undefined) {
    const [lo, hi] = THINK_MS[kind];
    return Math.round((lo + rng() * (hi - lo)) * SPEED_FACTOR[speed]);
  }
  let ms: number;
  if (kind === 'forced') {
    // 9bg.B (3.10.0): Like people's one-card moves take 0.6 to 1.4 s (were 0.3 to 0.7 s): a person's median follow is 1.1 s or more.
    ms = people ? 600 + rng() * 800 : 300 + rng() * 400;
  } else {
    ms = 500 + effort * 1800 + rng() * 500;
    if (stakes) {
      ms += 600;
      if (effort > 0.7 && rng() < 0.25) ms = Math.max(ms, 3000 + rng() * 1000);
    }
  }
  if (people && kind !== 'forced') {
    // 9az.2 item 7 (Like people): the think time is scaled to the people's median, and anything above the knee is
    // stretched, so the slow tail is longer than the median suggests (the people's 90th percentile is about 2.9 times the median).
    let t = Math.min(TIMING_CAP_MS, ms * SPEED_FACTOR[speed]) * PEOPLE_TUNING.thinkScale;
    if (t > PEOPLE_TUNING.tailKnee) t = PEOPLE_TUNING.tailKnee + (t - PEOPLE_TUNING.tailKnee) * PEOPLE_TUNING.tailStretch;
    return Math.min(PEOPLE_TUNING.thinkCapMs, Math.round(t));
  }
  return Math.min(TIMING_CAP_MS, Math.round(ms * SPEED_FACTOR[speed]));
}

/** 3.5.0: the longest a computer player is shown thinking (after the speed setting). */
export const TIMING_CAP_MS = 4000;

/**
 * 9bm.B.4 (4.1.0): a styled seat's thinking time for a card move. `median` is the style's think value (ms, before the
 * speed setting): median × exp(0.55 × z), z a standard normal draw (Box–Muller from rng), clamped to 400 ms and
 * min(4 × median, 20000), then the speed setting. Styled card moves are not capped by TIMING_CAP_MS.
 */
export function styleThinkMs(median: number, speed: Speed, rng: Rng): number {
  const u1 = Math.max(rng(), 1e-12);
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const raw = median * Math.exp(0.55 * z);
  const clamped = Math.min(Math.max(raw, 400), Math.min(4 * median, 20000));
  return Math.round(clamped * SPEED_FACTOR[speed]);
}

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
