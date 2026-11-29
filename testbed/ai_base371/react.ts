/**
 * Reactions from computer players (PROJECT.md 12c, CODE.md 9m.3). Computer
 * players are antagonists: they taunt people after the table events they see.
 *
 * `phrases` is the catch-phrase list from src/content/catch-phrases.md. The
 * app passes the list it already reads; tests and the arena read the file
 * themselves. Phrases are looked up by text, so editing the list does not
 * break this file: a phrase that is missing is simply not sent.
 */

import type { Rng } from '../../src/rules/rng.ts';
import type { PlayerId, SessionEvent } from '../../src/session/types.ts';
import { PERSONALITY_WEIGHTS, type Persona } from './persona.ts';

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
      // 2.22: slapping a person can also offer my cards ("Take my cards!").
      if (e.slapper === me) {
        const texts = ['You got slapped', 'You got slapped', 'You got slapped', 'You got slapped by a kiiid'];
        return roll(rate * 1.5, human(e.slapped) ? [...texts, 'Take my cards!'] : texts);
      }
      if (e.slapped === me) return roll(rate * 0.5, ['Revenge time!!']);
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
