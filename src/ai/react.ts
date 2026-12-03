/**
 * Reactions from computer players (PROJECT.md 12c, CODE.md 9m.3). Computer
 * players are antagonists: they taunt people after the table events they see.
 *
 * `phrases` is the catch-phrase list from src/content/catch-phrases.md. The
 * app passes the list it already reads; tests and the arena read the file
 * themselves. Phrases are looked up by text, so editing the list does not
 * break this file: a phrase that is missing is simply not sent.
 */

import type { Rng } from '../rules/rng.ts';
import type { PlayerId, SessionEvent } from '../session/types.ts';
import { PERSONALITY_WEIGHTS, type Persona } from './persona.ts';
import type { Mood } from './grudge.ts';

/** Returned for the 😂 button. Otherwise an index into the phrase list. */
export const LAUGH = -1;

function phraseIndex(phrases: readonly string[], text: string): number | null {
  const i = phrases.indexOf(text);
  return i === -1 ? null : i;
}

/**
 * What a computer player sends after an event, if anything: LAUGH, an index
 * into `phrases`, or null. Each event has a chance from the personality's
 * reactRate, scaled by who is involved:
 *  - slapped: I slapped (x1.5, "You got slapped" or the kiiid version, and
 *    "Take my cards!" when the one slapped is a person); I was
 *    slapped (x0.5, "Revenge time!!"); a person was slapped (always, 😂).
 *  - wastePilePickedUp: a person picked up (x1); I did (x0.5).
 *  - playerOut: a person went out (x1, "Too slow!!"); I went out (always, "Bye bye, losers!!").
 *  - roundEnded: I lost the round (x1, "Rigged, I tell you!!"); a person lost (x1, "Sit down, sweetheart!!");
 *    a person won (x1, "Beginner's luck!!").
 *  - cardsTaken: I took a person's cards (x1.5); a person took mine (x0.5).
 *  - roundEnded: a person lost the round (x1).
 *  - forfeited: a person forfeited (x1, "Coward!!").
 *  - roundStarted: any computer player (x0.5, "Let's go!!").
 *  - jokerPlayed: a person played a joker (x1, "Ooh, a joker!!").
 *  - takeRequested: a person asks me for cards (x1, "Not so easy, sweetheart!!").
 *  - takeAnswered: I refused a person's take-cards request (9an.2, always for windup, else reactRate):
 *    "Not a chance!!", "Keep picking up!!", "Nope, I'm having fun!!".
 *  - targetReached: a person reached the target (x1, "Ultimate time!!").
 */
export function reactionFor(
  e: SessionEvent,
  me: PlayerId,
  humanIds: readonly PlayerId[],
  persona: Persona,
  rng: Rng,
  phrases: readonly string[],
): number | null {
  const rate = PERSONALITY_WEIGHTS[persona.personality].reactRate;
  const human = (p: PlayerId | null | undefined): boolean => !!p && humanIds.includes(p);
  const roll = (chance: number, texts: readonly string[]): number | null => {
    if (rng() >= chance) return null;
    const text = texts[Math.floor(rng() * texts.length)] ?? texts[0];
    return text === undefined ? null : phraseIndex(phrases, text);
  };

  switch (e.type) {
    case 'slapped':
      // 9bf.B (3.9.0): a slap on a person is attitudeFor's (taunts, 0.6 x rate); a person's slap on me is its grudge line.
      if (e.slapper === me) {
        if (human(e.slapped)) return null;
        return roll(rate * 1.5, ['You got slapped', 'You got slapped', 'You got slapped', 'You got slapped by a kiiid']);
      }
      if (e.slapped === me) return human(e.slapper) ? null : roll(rate * 0.5, ['Revenge time!!']);
      // 2.21: a person slapped always gets 😂 (was a chance).
      if (human(e.slapped)) return LAUGH;
      return null;
    case 'wastePilePickedUp':
      if (e.player === me) return roll(rate * 0.5, ['Oofaa!!!!', 'Nooo, not again!!', 'Not done yet!!']);
      // 2.22: when a person picks up, I may offer my cards instead of taunting.
      return human(e.player) ? roll(rate, ['Pick them up!!', 'Enjoy the pile!!', 'I have the best cards, take mine!']) : null;
    case 'playerOut':
      if (e.player === me) return roll(1, ['Bye bye, losers!!']);
      return human(e.player) ? roll(rate, ['Too slow!!', 'Hurry up!!']) : null;
    case 'cardsTaken':
      if (e.requester === me) return human(e.target) ? roll(rate * 1.5, ['Ha! Caught you!!', 'Not so clever now!!']) : null;
      if (e.target === me) return human(e.requester) ? roll(rate * 0.5, ['Dirty move!!']) : null;
      return null;
    case 'roundEnded':
      if (e.loser === me) return roll(rate, ['Rigged, I tell you!!', 'Just a bad round!!']);
      if (human(e.loser)) return roll(rate, ['Sit down, sweetheart!!', 'Who dealt this?!']);
      return human(e.finishingOrder[0]) ? roll(rate, ["Beginner's luck!!", 'Enjoy it while it lasts!!']) : null;
    case 'forfeited':
      return human(e.player) ? roll(rate, ['Coward!!']) : null;
    case 'roundStarted':
      return roll(rate * 0.5, ["Let's go!!"]);
    case 'jokerPlayed':
      return human(e.player) ? roll(rate, ['Ooh, a joker!!']) : null;
    case 'takeRequested':
      return e.target === me && human(e.requester) ? roll(rate, ['Not so easy, sweetheart!!']) : null;
    case 'takeAnswered':
      // 9an.2 (2.38): a refusal to a person is a taunt; the windup personality always says something.
      if (e.target === me && !e.accepted && human(e.requester)) {
        return roll(persona.personality === 'windup' ? Math.max(rate, 0.6) : rate, ['Not a chance!!', 'Keep picking up!!', "Nope, I'm having fun!!"]);
      }
      return null;
    case 'targetReached':
      return e.players.some((p) => human(p)) ? roll(rate, ['Ultimate time!!']) : null;
    default:
      return null;
  }
}

/**
 * 3.5.0 (9at.4 step 1, 9ay.F item 4): the rival lines. `{name}` is filled on every phone with the rival's name
 * (game.ts), so the reaction carries the rival's id as well (netplay.ts). Two groups:
 *  - I refuse the rival's take-cards ask: "Not a chance, {name}!!", "Keep them, {name}" (9ay.F item 4);
 *  - the rival is slapped by me, picks up, loses the round, or refuses my ask: the five 9at.4 lines.
 * Used instead of the normal line with chance `0.4 + 0.1 × grudge` (max 0.8). Null means no rival line (use reactionFor).
 */
export const RIVAL_LINES: readonly string[] = [
  "That's for earlier, {name}!!",
  'Payback, {name}!!',
  'Remember me, {name}?',
  'Still angry, {name}!!',
  "Who's laughing now, {name}?",
];
export const RIVAL_REFUSE_LINES: readonly string[] = ['Not a chance, {name}!!', 'Keep them, {name}'];

export function rivalReactionFor(
  e: SessionEvent,
  me: PlayerId,
  humanIds: readonly PlayerId[],
  rng: Rng,
  phrases: readonly string[],
  rival: PlayerId | null,
  grudge: number,
): number | null {
  if (rival === null || !humanIds.includes(rival)) return null;
  let texts: readonly string[] | null = null;
  if (e.type === 'takeAnswered' && e.target === me && e.requester === rival && !e.accepted) texts = RIVAL_REFUSE_LINES;
  else if (
    (e.type === 'slapped' && e.slapper === me && e.slapped === rival) ||
    (e.type === 'wastePilePickedUp' && e.player === rival) ||
    (e.type === 'roundEnded' && e.loser === rival) ||
    (e.type === 'takeAnswered' && e.requester === me && e.target === rival && !e.accepted)
  ) {
    texts = RIVAL_LINES;
  }
  if (texts === null) return null;
  if (rng() >= Math.min(0.8, 0.4 + 0.1 * grudge)) return null;
  const text = texts[Math.floor(rng() * texts.length)] ?? texts[0];
  if (text === undefined) return null;
  return phraseIndex(phrases, text);
}

/** 3.5.0: fills a rival line's {name} with the rival's table name (game.ts shows it on every phone the same way). */
export function fillRivalName(text: string, name: string): string {
  return text.split('{name}').join(name);
}

/** 9bf.B (3.9.0): a line with an optional target player (`about` fills {name} on every phone, as 3.5.0's rival lines). */
export interface Taunt {
  readonly index: number;
  readonly about?: PlayerId;
}

/** 9bf.B: the lines (Computer players only list). Lines with {name} need a person to name. */
export const SLAP_TAUNTS: readonly string[] = ['Loser!!', 'Pick them up, loser!!', 'Get slapped, {name}!!', 'Too easy, {name}!!', 'Sit down, {name}!!'];
export const COCKY_LINES: readonly string[] = ['Too good!!', 'Bow down!!', 'Learn from the best!!', 'Easy game!!', 'Is that all you\'ve got?!', 'Read it and weep!!'];
export const SORE_LINES: readonly string[] = ['This game is broken!!', 'You all cheated!!', "I wasn't even trying!!", 'Lucky, {name}. Pure luck.', 'Shuffle properly next time!!', 'Whatever!!'];
export const GRUDGE_LINES: readonly string[] = ["You'll pay for that, {name}!!", "I won't forget that, {name}", 'Big mistake, {name}!!'];
export const DEAL_LINES: readonly string[] = ['Your turn to deal, {name}!!', 'Deal, {name}. Chop chop!!'];

/**
 * 9bf.B (3.9.0): the attitude lines (taunts for a slap on a person, mood lines, grudge lines, and the rival making
 * someone deal). `target` is the player a `{name}` line names (a person), or null when there is none.
 * Chances: slap on a person 0.6 × reactRate; grudge start 0.5 × reactRate; mood lines replace the normal line
 * with chance 0.5 when the mood matches; the deal line always when the rival is the one dealt. The windup
 * personality gets 1.3 × these chances (max 0.9).
 */
export function attitudeFor(
  e: SessionEvent,
  me: PlayerId,
  humanIds: readonly PlayerId[],
  persona: Persona,
  rng: Rng,
  phrases: readonly string[],
  ctx: { readonly mood: Mood; readonly rival: PlayerId | null },
): Taunt | null {
  const rate = PERSONALITY_WEIGHTS[persona.personality].reactRate;
  const human = (p: PlayerId | null | undefined): p is PlayerId => !!p && humanIds.includes(p);
  const scale = (c: number): number => (persona.personality === 'windup' ? Math.min(0.9, c * 1.3) : c);
  const pick = (chance: number, lines: readonly string[], target: PlayerId | null): Taunt | null => {
    if (rng() >= chance) return null;
    const usable = lines.filter((t) => !t.includes('{name}') || target !== null);
    if (usable.length === 0) return null;
    const text = usable[Math.floor(rng() * usable.length)] ?? usable[0];
    if (text === undefined) return null;
    const index = phraseIndex(phrases, text);
    if (index === null) return null;
    return text.includes('{name}') && target !== null ? { index, about: target } : { index };
  };

  switch (e.type) {
    case 'slapped': {
      if (e.slapper === me) {
        // I slap: cocky mood first (0.5), then the slap-on-a-person taunts (0.6 x rate, a person only).
        if (ctx.mood === 'cocky') {
          const cocky = pick(scale(0.5), COCKY_LINES, null);
          if (cocky) return cocky;
        }
        if (!human(e.slapped)) return null;
        return pick(scale(0.6 * rate), [...SLAP_TAUNTS, 'You got slapped', 'Take my cards!'], e.slapped);
      }
      if (e.slapped === me) {
        if (!human(e.slapper)) return null;
        // Sore: a person slapped me (0.5); a grudge starts (0.5 x rate).
        if (ctx.mood === 'sore') {
          const sore = pick(scale(0.5), SORE_LINES, e.slapper);
          if (sore) return sore;
        }
        return pick(scale(0.5 * rate), [...GRUDGE_LINES, 'Revenge time!!'], e.slapper);
      }
      return null;
    }
    case 'wastePilePickedUp':
      return e.player === me && ctx.mood === 'sore' ? pick(scale(0.5), SORE_LINES, null) : null;
    case 'playerOut':
      return e.player === me && e.place === 1 && ctx.mood === 'cocky' ? pick(scale(0.5), COCKY_LINES, null) : null;
    case 'roundEnded': {
      const winner = e.finishingOrder[0] ?? null;
      if (winner === me && ctx.mood === 'cocky') return pick(scale(0.5), COCKY_LINES, null);
      if (e.loser === me && ctx.mood === 'sore') return pick(scale(0.5), SORE_LINES, human(winner) ? winner : null);
      return null;
    }
    case 'dealerChosen':
      // 9bf.C item 3: the rival I made deal gets the deal line.
      return e.by === me && human(e.dealer) && ctx.rival === e.dealer ? pick(1, DEAL_LINES, e.dealer) : null;
    default:
      return null;
  }
}
