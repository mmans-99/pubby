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

import type { Rng } from '../rules/rng.ts';
import { isStandard } from '../rules/cards.ts';
import { betweenTricks } from '../rules/play.ts';
import type { SessionAction } from '../session/types.ts';
import {
  chooseCallVote,
  chooseKeep,
  chooseCardDetail,
  chooseDeal,
  chooseFinalTwo,
  chooseLastTwoForfeit,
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
  chooseWatchStop,
} from './moves.ts';
import type { TrustMap } from './trust.ts';
import type { GrudgeMap } from './grudge.ts';
import type { Memory } from './memory.ts';
import type { Persona, ThinkKind } from './persona.ts';
import type { AiSeen } from './seen.ts';

export interface Decision {
  readonly actions: SessionAction[];
  readonly think: ThinkKind;
  /** 3.5.0 (9at.4 step 2): how much there was to weigh, 0 to 1. Undefined keeps the old timing (taps). */
  readonly effort?: number;
  /** 3.5.0: a stake (my last card, the final two, an ask, a pick-up choice). */
  readonly stakes?: boolean;
  /** 9bg.B (3.10.0): the least time to show thinking, in ms (Like people following suit with a choice: 900). */
  readonly minMs?: number;
  /** 9bm.B.4 (4.1.0): the kind of card move (lead, follow or slap), for a styled seat's think time. */
  readonly move?: 'lead' | 'follow' | 'slap';
}

/**
 * `trust` is what this computer player thinks of each person's plays (trust.ts, 9at.3). Only the card
 * on my turn reads it; votes, swaps and the rest do not.
 */
export function decide(
  seen: AiSeen,
  m: Memory,
  persona: Persona,
  rng: Rng,
  trust: TrustMap = {},
  grudges: GrudgeMap = {},
): Decision | null {
  const v = seen.view;
  const s = seen.session;
  const me = seen.me;
  if (v.paused || v.phase === 'gameOver') return null;

  const one = (action: SessionAction | null, think: ThinkKind, effort?: number, stakes = false): Decision | null =>
    action ? { actions: [action], think, effort, stakes } : null;

  // Votes come before anything else: nothing else moves while one is open.
  if (v.vote) {
    if (v.vote.awaitingHost || v.vote.myBallot !== null) return null;
    return one(chooseVote(seen, persona, rng), 'easy', 0.2);
  }

  if (v.dealer === me && v.phase === 'dealing' && v.deal && v.deal.nextSeat === null) {
    return { actions: chooseDeal(seen, rng), think: 'easy', effort: 0.2, stakes: false };
  }

  if (v.canSwap) return one(chooseSwap(seen, persona, rng), 'hard', 0.5);
  // 2.20: after the swap, nobody leads before every player has seen their hand.
  if (v.cardCheck && !v.cardCheck.seen.includes(me)) return one(chooseSeenHand(seen), 'easy', 0.2);

  if (v.reactionTap && v.reactionTap.players.includes(me) && !v.reactionTap.tapped.includes(me)) {
    return one(chooseTap(persona, rng, me), 'forced');
  }

  // 9ar.2 (L): the winner picks who deals, before the deal.
  if (v.phase === 'chooseDealer' && v.chooser === me) return one(chooseDealer(seen, rng, persona.level === 'easy' ? {} : grudges), 'hard', 0.5);
  if (v.chooser === me) return one(chooseLeader(seen, rng), 'hard', 0.5);

  if (v.phase === 'playing') {
    const answer = chooseTakeAnswer(seen, m, persona, rng, trust, grudges);
    if (answer) return one(answer, 'easy', 0.2);
    // 9an.3 (2.38): a person out of the round asked to watch my hand.
    const peekAnswer = choosePeekAnswer(seen, persona, rng, grudges);
    if (peekAnswer) return one(peekAnswer, 'easy', 0.2);
    // 9bg.C (3.10.0): a Like people computer that is out stops its watch, or asks to watch someone.
    const watchStop = chooseWatchStop(seen, m, rng);
    if (watchStop) return one(watchStop, 'easy', 0.2);
    // 9bn.C (4.1.0): computers never ask to watch (user 2026-12-12). chooseWatch is no longer called here.
  }

  if (v.pendingFinalTwo === me) return one(chooseFinalTwo(seen, persona, rng, m, trust), 'hard', 0.6, true);

  // 3.6.0 (CODE.md 9ay.E): the last two may forfeit at any time; a computer does so only when it cannot win.
  if (v.phase === 'playing' && s.play && !s.takeRequests.some((r) => !r.agreed)) {
    const forfeit = chooseLastTwoForfeit(seen, m, persona, rng);
    if (forfeit) return one(forfeit, 'hard', 0.9, true);
  }

  if (v.turn === me) {
    // A take-cards request is waiting: the trick waits for it.
    if (s.takeRequests.some((r) => !r.agreed)) return null;
    // 9an.2 (2.38): the player about to lead may ask instead of playing their first card.
    if (s.play && betweenTricks(s.play)) {
      const ask = chooseTakeAsk(seen, m, rng, persona);
      if (ask) return one(ask, 'hard', 0.5, true);
    }
    const choice = chooseCardDetail(seen, m, persona, rng, trust, grudges);
    if (choice.action === null) return null;
    // 9bg.B (3.10.0): Like people following suit with a real choice takes at least 0.9 s (leads are not held up).
    const follow = persona.style === 'people' && v.legalCardIds.length > 1 && !!s.play && !betweenTricks(s.play);
    const think: ThinkKind = v.legalCardIds.length === 1 ? 'forced' : 'hard';
    // 9bm.B.4 (4.1.0): which card move this is (lead, follow or slap), for a styled seat's think time.
    const chosenAction = choice.action;
    const played = chosenAction.type === 'playCard' ? v.myHand.find((c) => c.id === chosenAction.cardId) : undefined;
    const move: 'lead' | 'follow' | 'slap' | undefined = !played
      ? undefined
      : v.ledSuit === null ? 'lead' : isStandard(played) && played.suit === v.ledSuit ? 'follow' : 'slap';
    return { actions: [choice.action], think, effort: choice.effort, stakes: choice.stakes, minMs: follow ? 900 : undefined, move };
  }

  if (v.phase === 'reshuffle') {
    // 9an.4 (2.38): a reshuffle call, or else keep the cards (so a network round never waits for a computer).
    return one(chooseCallVote(seen, persona, rng) ?? chooseKeep(seen), 'easy', 0.2);
  }

  if (v.phase === 'results') return one(chooseReady(seen), 'easy', 0.2);

  return null;
}
