/**
 * 9az (3.7.0, PROJECT.md 12ac, CODE.md 9az): the two computer-player styles and every tuned number of
 * "Like people". Classic is the computer players as they are after 3.6.1 (nothing in this file changes it).
 * Like people changes Normal and Hard, and Easy's manners (Deal again, watching), toward the recorded games
 * (project doc claude/pubby-recordings-analysis-2026-11-24.md). Pure: no storage, no UI.
 */

import type { Personality } from './persona.ts';

/** 9bm.C.1 (4.1.0): 'styles' is Like people with each computer given a play style (playstyles.ts). */
export type AiStyle = 'classic' | 'people' | 'styles';

export const AI_STYLES: readonly AiStyle[] = ['classic', 'people', 'styles'];

/** Anything that is not 'people' (old saves, bad values) is Classic (9az.1 item 4). */
export function normalizeStyle(v: unknown): AiStyle {
  return v === 'people' ? 'people' : v === 'styles' ? 'styles' : 'classic';
}

/** The three personalities only Like people gives (Normal and Hard). */
export const PEOPLE_PERSONALITIES: readonly Personality[] = ['bold', 'chancer', 'quitter'];

/**
 * One place to change every Like people number. Calibration (9az.2 item 5 and 7):
 * - Deal again's weak-hand line is per hand size (handDanger grows with the number of cards): see DANGER_TOP and
 *   DANGER_AVG below, made by testbed/danger_table.ts from 20,000 seeded random hands for each size.
 * - thinkScale, tailKnee, tailStretch, thinkCapMs: a model mix of forced and considered moves (see the DEVLOG
 *   for the numbers). The median is about 2.0 s and the 90th percentile about 5.7 s. The recordings file was not
 *   run through it (see CODE.md 9az.3); re-check with testbed/recording_stats.py when it is.
 */
export const PEOPLE_TUNING = {
  /** Mixed leads (9az.2 item 1): lead from the middle when the lead risk is under this and I hold enough cards. */
  midLeadRisk: 0.2,
  midLeadMinCards: 3,
  midLead: 0.15,
  /** The Chancer personality mixes its leads a little more (9az.2 item 4). */
  midLeadChancer: 0.25,
  /** Bold leads its highest card while the lead risk is under this (leads high early and often). */
  boldLeadRisk: 0.3,
  /** Gang up on the leader (9az.2 item 2): the player with the fewest cards counts this much of the rival's weight. */
  leaderWeight: 0.5,
  /** Joker as an escape (9az.2 item 3): with 3+ cards and every lead's risk over this, play a joker. */
  jokerEscapeRisk: 0.4,
  jokerEscapeMinCards: 3,
  /** Chancer asks for cards 1.5 times as often (9az.2 item 4). */
  askChanceMult: 1.5,
  /** Quick quitter forfeits a locked last two 1.5 times as often, capped at certain (9az.2 item 4). */
  quitterChanceMult: 1.5,
  /** 9bg.C (3.10.0): a computer that is out watches for 3 to 6 tricks: from the minimum a stop is a coin toss each trick, and the maximum always stops. */
  watchTricksMin: 3,
  watchTricksMax: 6,
  /** Watching (9az.2 item 6): agree to all, except a rival (grudge at least this) who is refused with this chance. */
  watchRivalGrudge: 2,
  watchRefuse: 0.5,
  /** Bold refuses an ask from a player it has slapped this often, with this chance (while it holds 3+ cards). */
  boldRefuseSlaps: 2,
  boldRefuseChance: 0.5,
  /** Human timing (9az.2 item 7): scale the 3.5.0 think time, stretch anything above the knee, cap at thinkCapMs. */
  thinkScale: 1.5,
  tailKnee: 2000,
  tailStretch: 2.4,
  thinkCapMs: 6000,
  /** 9bb.B: recorded people ask at a median of 5 cards in hand (computers 9). Asks only with this many cards or fewer. */
  askMaxCards: 6,
  /** 9bb.B: ...and only this many tricks after the ask gate (people ask at trick 18, computers 12.5). */
  askLateBy: 4,
  /** 9bb.C: an attack lead needs a player still to play who is likely (this share of deals) to hold a higher card of the suit. */
  attackHigherChance: 0.5,
  /** 9bb.C: chance of an attack lead when every condition holds (Chancer and Bold have their own). */
  attackLead: 0.12,
  attackLeadChancer: 0.2,
  attackLeadBold: 0.15,
  /** 9bb.C: the attacker holds at least this many cards (never the last two). */
  attackMinCards: 3,
  /** 9bb.D: from this trick on, lead from the middle more often (27 to 30% of later leads with 3+ of the suit). */
  midLateFrom: 8,
  midLeadLate: 0.27,
  midLeadLateChancer: 0.35,
} as const;

/** handDanger's 75th percentile for a hand of 1 to 27 cards (index n - 1). Made by testbed/danger_table.ts. */
export const DANGER_TOP: readonly number[] = [-0.24,0.55,1.23,1.86,2.44,3,3.53,4.06,4.55,5.04,5.54,6.01,6.49,6.94,7.42,7.88,8.35,8.79,9.28,9.73,10.16,10.62,11.08,11.5,11.97,12.42,12.88];

/** handDanger's mean for a hand of 1 to 27 cards (index n - 1). Made by testbed/danger_table.ts. */
export const DANGER_AVG: readonly number[] = [-0.45,0.22,0.84,1.43,1.97,2.49,2.99,3.47,3.95,4.42,4.89,5.34,5.81,6.25,6.71,7.16,7.6,8.04,8.52,8.95,9.39,9.83,10.29,10.71,11.18,11.62,12.08];

/** The weak-hand line for a hand of n cards: above it is in the top quarter of deals of that size. */
export function dangerTop(n: number): number {
  return DANGER_TOP[Math.min(Math.max(n, 1), DANGER_TOP.length) - 1] ?? 0;
}

/** The mean handDanger for a hand of n cards. */
export function dangerAverage(n: number): number {
  return DANGER_AVG[Math.min(Math.max(n, 1), DANGER_AVG.length) - 1] ?? 0;
}

/**
 * 9az.2 item 1: lead from the middle of a safe suit? `roll` is this decision's random draw.
 * 9bb.D: `trick` is the trick number this round (1 for the first); from midLateFrom on the chance is higher.
 */
export function leadsFromMiddle(personality: Personality, risk: number, cards: number, roll: number, trick = 0): boolean {
  if (risk >= PEOPLE_TUNING.midLeadRisk || cards < PEOPLE_TUNING.midLeadMinCards) return false;
  const late = trick >= PEOPLE_TUNING.midLateFrom;
  const chance = personality === 'chancer'
    ? (late ? PEOPLE_TUNING.midLeadLateChancer : PEOPLE_TUNING.midLeadChancer)
    : (late ? PEOPLE_TUNING.midLeadLate : PEOPLE_TUNING.midLead);
  return roll < chance;
}

/**
 * 9bb.B item 1: Like people asks for cards only with a small hand (askMaxCards or fewer) and late enough after
 * the ask gate (askLateBy tricks). It only ever makes asks rarer and later.
 */
export function peopleAskReady(handLen: number, trick: number, gate: number, maxCards: number = PEOPLE_TUNING.askMaxCards): boolean {
  return handLen <= maxCards && trick >= gate + PEOPLE_TUNING.askLateBy;
}

/** 9bb.C: the chance of an attack lead for this personality (see attackLead in moves.ts). */
export function attackLeadChance(personality: Personality): number {
  if (personality === 'chancer') return PEOPLE_TUNING.attackLeadChancer;
  if (personality === 'bold') return PEOPLE_TUNING.attackLeadBold;
  return PEOPLE_TUNING.attackLead;
}

/** 9az.2 item 4: Bold leads its highest card while the lead risk is low. */
export function boldLeadsHigh(personality: Personality, risk: number): boolean {
  return personality === 'bold' && risk < PEOPLE_TUNING.boldLeadRisk;
}

/** 9az.2 item 3: with 3+ cards and every lead's chance over the line, the joker is the escape. */
export function jokerEscapes(handLen: number, leadChances: readonly number[]): boolean {
  return handLen >= PEOPLE_TUNING.jokerEscapeMinCards && leadChances.every((c) => c > PEOPLE_TUNING.jokerEscapeRisk);
}

/** Like people applies to Normal and Hard only; Easy keeps its beginner play in both styles (9az.1 item 5). */
export function isPeoplePlay(style: AiStyle | undefined, level: string): boolean {
  return style === 'people' && level !== 'easy';
}
