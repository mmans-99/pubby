/**
 * One decision for one computer player (CODE.md 9m.3). Given only what the
 * player may see (AiSeen) and what it remembers (Memory), return the move to
 * send, or null if it has nothing to do now.
 *
 * Order of checks (the first that applies wins):
 *   paused or game over -> nothing; an open vote -> my ballot (or nothing while
 *   others vote); I am the dealer and the deal has not started -> deal;
 *   swap; Reaction Tap; I choose the leader; a take-cards request to me -> agree;
 *   final two -> pick up or forfeit; my turn -> a card; between tricks -> maybe
 *   ask for cards; reshuffle window -> maybe call a reshuffle; results -> ready up.
 *
 * `think` says how long the player should look like it is thinking (persona.ts
 * thinkMs): 'forced' when there was only one legal card, 'hard' for a
 * considered choice (a card with several options, final two, swap, leader,
 * asking for cards), 'easy' for the rest (votes, deals, answers, taps, ready-up).
 *
 * Pure: decide() never changes its inputs, so the same position always gives
 * the same answer for the same rng.
 */

import type { Rng } from '../../src/rules/rng.ts';
import { betweenTricks } from '../../src/rules/play.ts';
import type { SessionAction } from '../../src/session/types.ts';
import {
  chooseCallVote,
  chooseKeep,
  chooseCard,
  chooseDeal,
  chooseFinalTwo,
  chooseLeader,
  chooseDealer,
  choosePeekAnswer,
  chooseReady,
  chooseSeenHand,
  chooseSwap,
  chooseTakeAnswer,
  chooseTakeAsk,
  chooseTap,
  chooseVote,
} from './moves.ts';
import type { Habits } from './learn.ts';
import type { Memory } from './memory.ts';
import type { Persona, ThinkKind } from './persona.ts';
import type { AiSeen } from './seen.ts';

export interface Decision {
  readonly actions: SessionAction[];
  readonly think: ThinkKind;
}

/**
 * `habits` is the game's learned table (CODE.md 9z), or null for learning off (the default, and
 * every game before 2.35.0). Only the card on my turn reads it; votes, swaps and the rest do not.
 */
export function decide(seen: AiSeen, m: Memory, persona: Persona, rng: Rng, habits: Habits | null = null): Decision | null {
  const v = seen.view;
  const s = seen.session;
  const me = seen.me;
  if (v.paused || v.phase === 'gameOver') return null;

  const one = (action: SessionAction | null, think: ThinkKind): Decision | null =>
    action ? { actions: [action], think } : null;

  // Votes come before anything else: nothing else moves while one is open.
  if (v.vote) {
    if (v.vote.awaitingHost || v.vote.myBallot !== null) return null;
    return one(chooseVote(seen, persona, rng), 'easy');
  }

  if (v.dealer === me && v.phase === 'dealing' && v.deal && v.deal.nextSeat === null) {
    return { actions: chooseDeal(seen, rng), think: 'easy' };
  }

  if (v.canSwap) return one(chooseSwap(seen, persona, rng), 'hard');
  // 2.20: after the swap, nobody leads before every player has seen their hand.
  if (v.cardCheck && !v.cardCheck.seen.includes(me)) return one(chooseSeenHand(seen), 'easy');

  if (v.reactionTap && v.reactionTap.players.includes(me) && !v.reactionTap.tapped.includes(me)) {
    return one(chooseTap(persona, rng, me), 'forced');
  }

  // 9ar.2 (L): the winner picks who deals, before the deal.
  if (v.phase === 'chooseDealer' && v.chooser === me) return one(chooseDealer(seen, rng), 'hard');
  if (v.chooser === me) return one(chooseLeader(seen, rng), 'hard');

  if (v.phase === 'playing') {
    const answer = chooseTakeAnswer(seen, m, persona, rng);
    if (answer) return one(answer, 'easy');
    // 9an.3 (2.38): a person out of the round asked to watch my hand.
    const peekAnswer = choosePeekAnswer(seen, persona, rng);
    if (peekAnswer) return one(peekAnswer, 'easy');
  }

  if (v.pendingFinalTwo === me) return one(chooseFinalTwo(seen, persona, rng), 'hard');

  if (v.turn === me) {
    // A take-cards request is waiting: the trick waits for it.
    if (s.takeRequests.some((r) => !r.agreed)) return null;
    // 9an.2 (2.38): the player about to lead may ask instead of playing their first card.
    if (s.play && betweenTricks(s.play)) {
      const ask = chooseTakeAsk(seen, m, rng);
      if (ask) return one(ask, 'hard');
    }
    const card = chooseCard(seen, m, persona, rng, habits);
    return one(card, v.legalCardIds.length === 1 ? 'forced' : 'hard');
  }

  if (v.phase === 'reshuffle') {
    // 9an.4 (2.38): a reshuffle call, or else keep the cards (so a network round never waits for a computer).
    return one(chooseCallVote(seen, persona, rng) ?? chooseKeep(seen), 'easy');
  }

  if (v.phase === 'results') return one(chooseReady(seen), 'easy');

  return null;
}
