/**
 * What one player may see. See PROJECT.md section 12 and CODE.md sections 5 and 5a.
 *
 * A player view holds the player's own hand and public information only.
 * Other players' hands are card counts. Hidden decks are never included in any
 * form: no cards, no count. The waste pile is a count.
 */

import type { Card, StandardCard, Suit } from '../rules/cards.ts';
import type { DealMode } from '../rules/deal.ts';
import { canForfeit, legalCards } from '../rules/play.ts';
import { swapAllowed } from '../rules/round.ts';
import { handOf, keepOn, targetVoteAllowed } from './session.ts';
import type { LeadNotice, Peek, PlayerId, RoundRecord, Session, SessionEnd, SessionPhase, UltimateLabels, VoteKind } from './types.ts';

export interface PlayerSummary {
  readonly id: PlayerId;
  readonly sessionName: string;
  readonly profileName: string;
  readonly cardCount: number;
  readonly isHost: boolean;
  /** Place this round if out (1-based), else null. */
  readonly place: number | null;
  readonly score: number;
  readonly ready: boolean;
}

export interface PlayerView {
  readonly me: PlayerId;
  /** 2.30: the notice on screen (phase leadNotice) and who has tapped OK on it. Public. */
  readonly notice: LeadNotice | null;
  readonly noticeSeen: readonly PlayerId[];
  readonly isHost: boolean;
  readonly phase: SessionPhase;
  readonly round: number;
  readonly ultimateRound: boolean;
  readonly hostId: PlayerId;
  readonly dealer: PlayerId;
  readonly jokerRuleEnabled: boolean;
  readonly jokerTotal: number;
  readonly players: readonly PlayerSummary[];
  readonly myHand: readonly Card[];
  /** 3.3.2 (9ay.B): my jokers set aside with my last normal card: still mine until the trick settles. */
  readonly myAside: readonly Card[];
  /** 3.3.2: my hand plus my set-aside jokers (what the table counts for me). */
  readonly myCount: number;
  readonly deal: { readonly remaining: number; readonly mode: DealMode; readonly nextSeat: PlayerId | null } | null;
  readonly canCallReshuffle: boolean;
  /** A target score vote can be proposed now. */
  readonly canProposeTarget: boolean;
  readonly canSwap: boolean;
  /** 2.20: after the swap, who has pressed Done on their new hand (null outside cardCheck). */
  readonly cardCheck: { readonly seen: readonly PlayerId[] } | null;
  readonly reactionTap: { readonly players: readonly PlayerId[]; readonly tapped: readonly PlayerId[] } | null;
  readonly chooser: PlayerId | null;
  readonly turn: PlayerId | null;
  readonly legalCardIds: readonly string[];
  readonly ledSuit: Suit | null;
  readonly trick: readonly { readonly player: PlayerId; readonly card: StandardCard }[];
  readonly wastePileCount: number;
  readonly pendingFinalTwo: PlayerId | null;
  /** 9ar.2 (K): the one pick-up of the round is used; a higher last card now ends the round. */
  readonly finalTwoPickUpUsed: boolean;
  readonly canForfeit: boolean;
  /** Take-cards requests involving this player only. */
  readonly myTakeRequests: readonly { readonly requester: PlayerId; readonly target: PlayerId; readonly agreed: boolean }[];
  /** 9an.3 (2.38): every watch this round, public (who watches whom; no cards). */
  readonly peeks: readonly Peek[];
  /** 9an.3: the watches I am part of (I asked, or I am being asked). */
  readonly myPeeks: readonly Peek[];
  /** 9an.4 (2.38): Keep my cards is on (network games). */
  readonly keepOn: boolean;
  /** 9an.4: the people who have kept (or voted on) this deal. */
  readonly kept: readonly PlayerId[];
  /** 9an.4: the people (not computers, not the host, whose Start counts as their keep) still to keep before the round can start. */
  readonly keepWaiting: readonly PlayerId[];
  /** 9an.3: the hand I am watching right now (I am the viewer of a showing watch), else null. Only my copy has the cards. */
  readonly watching: { readonly target: PlayerId; readonly cards: readonly Card[] } | null;
  readonly vote: {
    readonly kind: VoteKind;
    readonly calledBy: PlayerId | null;
    readonly value: number | null;
    readonly voted: readonly PlayerId[];
    readonly myBallot: 'yes' | 'no' | null;
    readonly awaitingHost: boolean;
  } | null;
  readonly paused: boolean;
  readonly pauseTimeLimitSec: number | null;
  /** Pause requests waiting for the host (shown to the host). */
  readonly pauseRequests: readonly PlayerId[];
  readonly target: number | null;
  readonly rounds: readonly RoundRecord[];
  readonly ultimateLabels: UltimateLabels | null;
  readonly ended: SessionEnd | null;
}

export function playerView(s: Session, me: PlayerId): PlayerView {
  if (!s.order.includes(me)) throw new Error(`Unknown player: ${me}`);
  const play = s.phase === 'playing' ? s.play : null;
  const placeOf = (p: PlayerId): number | null => {
    if (!play) return null;
    const i = play.finished.indexOf(p);
    return i === -1 ? null : i + 1;
  };
  const players: PlayerSummary[] = s.players.map((p) => ({
    id: p.id,
    sessionName: p.sessionName,
    profileName: p.profileName,
    // 3.3.2 (9ay.B): a joker set aside with the last normal card still counts (the table sees the same number).
    cardCount: handOf(s, p.id).length + (s.play?.asideJokers?.[p.id]?.length ?? 0),
    isHost: p.id === s.hostId,
    place: placeOf(p.id),
    score: s.scores[p.id] ?? 0,
    ready: s.ready.includes(p.id),
  }));
  const v = s.vote;
  return {
    me,
    isHost: me === s.hostId,
    phase: s.phase,
    round: s.round,
    ultimateRound: s.ultimateRound,
    hostId: s.hostId,
    dealer: s.dealer,
    jokerRuleEnabled: s.jokerRuleEnabled,
    jokerTotal: s.jokerTotal,
    players,
    myHand: handOf(s, me).slice(),
    // 3.3.2 (9ay.B): my jokers set aside with my last normal card (shown dimmed, never playable).
    myAside: (s.play?.asideJokers?.[me] ?? []).slice(),
    myCount: handOf(s, me).length + (s.play?.asideJokers?.[me]?.length ?? 0),
    deal:
      s.phase === 'dealing' && s.deal
        ? { remaining: s.deal.remaining.length, mode: s.deal.mode, nextSeat: s.deal.nextSeat }
        : null,
    canCallReshuffle: s.phase === 'reshuffle' && !s.reshuffleUsed && !s.vote && !s.paused && !s.ultimateRound,
    canProposeTarget: targetVoteAllowed(s),
    canSwap: s.phase === 'swap' && swapAllowed(s.order.length) && !s.swapDone.includes(me),
    cardCheck: s.phase === 'cardCheck' ? { seen: s.handSeen } : null,
    reactionTap:
      s.phase === 'reactionTap' && s.tap ? { players: s.tap.players, tapped: Object.keys(s.tap.results) } : null,
    chooser: s.phase === 'chooseLeader' || s.phase === 'chooseDealer' ? (s.previous?.winner ?? null) : null,
    notice: s.phase === 'leadNotice' ? s.notice : null,
    noticeSeen: s.phase === 'leadNotice' ? s.noticeSeen : [],
    turn: play?.turn ?? null,
    legalCardIds: play && !s.paused ? legalCards(play, me).map((c) => c.id) : [],
    ledSuit: play?.trick.ledSuit ?? null,
    trick: play ? play.trick.plays.map((t) => ({ player: t.player, card: t.card })) : [],
    wastePileCount: play?.wastePile.length ?? 0,
    pendingFinalTwo: play?.pendingFinalTwo ?? null,
    finalTwoPickUpUsed: play?.finalTwoPickUpUsed ?? false,
    myTakeRequests: s.takeRequests.filter((r) => r.requester === me || r.target === me),
    peeks: s.peeks,
    keepOn: keepOn(s),
    kept: s.phase === 'reshuffle' ? s.kept : [],
    keepWaiting: keepOn(s) && s.phase === 'reshuffle'
      ? s.order.filter((p) => p !== s.hostId && !s.players.find((x) => x.id === p)?.computer && !s.kept.includes(p))
      : [],
    myPeeks: s.peeks.filter((p) => p.viewer === me || p.target === me),
    watching: (() => {
      const mine = s.peeks.find((p) => p.viewer === me && p.showing);
      return mine ? { target: mine.target, cards: handOf(s, mine.target).slice() } : null;
    })(),
    canForfeit: !!play && canForfeit(play, me),
    vote: v
      ? {
          kind: v.kind,
          calledBy: v.calledBy,
          value: v.value,
          voted: Object.keys(v.ballots),
          myBallot: v.ballots[me] ?? null,
          awaitingHost: v.awaitingHost,
        }
      : null,
    paused: s.paused,
    pauseTimeLimitSec: s.pauseTimeLimitSec,
    pauseRequests: me === s.hostId ? s.pauseRequests : s.pauseRequests.filter((p) => p === me),
    target: s.target,
    rounds: s.rounds,
    ultimateLabels: s.ultimateLabels,
    ended: s.ended,
  };
}
