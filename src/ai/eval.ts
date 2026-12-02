/**
 * Plain numbers the move rules use (CODE.md 9m.3). Everything here reads the
 * bot's memory and its `AiSeen`; nothing reads a hidden card.
 */

import { isJoker, isStandard, SUITS, type Card, type Suit } from '../rules/cards.ts';
import { betweenTricks } from '../rules/play.ts';
import type { PlayerId } from '../session/types.ts';
import type { AiSeen } from './seen.ts';
import { unknownPool, type Memory } from './memory.ts';
import type { Weighted } from './read.ts';

/** 2..14 for a standard card (Ace high), 0 for a joker. */
export function rankValue(c: Card): number {
  return isStandard(c) ? c.rank : 0;
}

function cardCountOf(seen: AiSeen, p: PlayerId): number {
  return seen.view.players.find((x) => x.id === p)?.cardCount ?? 0;
}

/** Players other than me who still hold cards. */
export function activeOthers(m: Memory, seen: AiSeen): PlayerId[] {
  return m.order.filter((p) => p !== m.me && cardCountOf(seen, p) > 0);
}

/**
 * Players still to play in the current trick: clockwise after me, holding
 * cards, and before the trick's leader (who has already acted). Empty when I
 * am last.
 */
export function yetToPlay(m: Memory, seen: AiSeen): PlayerId[] {
  const n = m.order.length;
  const me = m.order.indexOf(m.me);
  const out: PlayerId[] = [];
  for (let step = 1; step < n; step++) {
    const p = m.order[(me + step) % n] as PlayerId;
    if (m.leader !== null && p === m.leader) break;
    if (cardCountOf(seen, p) > 0) out.push(p);
  }
  return out;
}

/**
 * Chance that player p is out of `suit`. 1 if p is known void and holds no
 * known card of it; 0 if p is known to hold one; otherwise, with u unknown cards
 * of the suit out of U unknown cards, and k of p's cards unknown:
 * ((U - u) / U) ** k.
 */
export function pVoid(m: Memory, seen: AiSeen, p: PlayerId, suit: Suit): number {
  return pVoidWith(m, seen, p, suit, cardCountOf(seen, p));
}

/**
 * pVoid with the number of cards p held at some moment given (9av.A: a note written inside a batch of
 * events uses the count from before the later plays in that batch). `count` is the total, not the
 * unknown part: the known cards are taken off it here.
 */
export function pVoidWith(m: Memory, seen: AiSeen, p: PlayerId, suit: Suit, count: number): number {
  const known = m.known[p] ?? new Map();
  for (const c of known.values()) if (isStandard(c) && c.suit === suit) return 0;
  if (m.voids[p]?.has(suit)) return 1;
  const pool = unknownPool(m, seen);
  const total = pool.length;
  if (total === 0) return 0;
  const u = pool.filter((c) => isStandard(c) && c.suit === suit).length;
  const k = Math.max(0, count - known.size);
  if (k === 0) return 1;
  return ((total - u) / total) ** k;
}

/**
 * 9av.A (9at.2 step 1): the chance that someone still to play after player q cannot follow `suit`,
 * as memory stood just before q's card. Players are walked clockwise from q up to the trick's leader
 * (or all the way round when nobody has led yet). q and I are left out, so the figure uses only public
 * facts. `countOf` gives each player's card count at that moment. Returns the risk and whether q is the
 * last to play (nobody left to act after q).
 */
export function slapRiskAfterPlay(
  m: Memory,
  seen: AiSeen,
  q: PlayerId,
  suit: Suit,
  countOf: (p: PlayerId) => number,
): { risk: number; last: boolean } {
  const n = m.order.length;
  const qi = m.order.indexOf(q);
  let none = 1;
  let any = false;
  for (let step = 1; step < n; step++) {
    const p = m.order[(qi + step) % n] as PlayerId;
    if (m.leader !== null && p === m.leader) break;
    if (p === m.me || p === q) continue;
    const c = countOf(p);
    if (c <= 0) continue;
    any = true;
    none *= 1 - pVoidWith(m, seen, p, suit, c);
  }
  return { risk: 1 - none, last: !any };
}

/**
 * 12r / 9af.1: true if a player other than me who still holds cards is certainly out of `suit`:
 * a slap showed it (m.voids), or the public cards leave no way to hold one (pVoid is 1: no unknown
 * card of the suit is left, or all their cards are known and none is of it). Memory only.
 */
export function knownSlap(m: Memory, seen: AiSeen, suit: Suit): boolean {
  return activeOthers(m, seen).some((p) => pVoid(m, seen, p, suit) === 1);
}

/**
 * 9be.A (3.8.1, CODE.md 9be): true if p is certainly out of `suit`, from public facts only. Same as pVoid being 1,
 * except when no hidden card is left at all: pVoidWith gives 0 then, which would hide a lock.
 */
export function certainlyVoid(m: Memory, seen: AiSeen, p: PlayerId, suit: Suit): boolean {
  const known = m.known[p] ?? new Map();
  for (const c of known.values()) if (isStandard(c) && c.suit === suit) return false;
  if (m.voids[p]?.has(suit)) return true;
  const k = Math.max(0, cardCountOf(seen, p) - known.size);
  if (k === 0) return true;
  return !unknownPool(m, seen).some((c) => isStandard(c) && c.suit === suit);
}

/**
 * 9be.A (3.8.1, CODE.md 9be): the trapper. I am about to lead (between tricks, my turn), hold no joker, and at
 * least three players still hold cards. The next player (clockwise) who holds cards is then certainly out of
 * every suit I hold, so every card I could lead would be slapped by them. Returns that player, else null.
 * Public facts only (memory and what anyone at the table could see).
 */
export function lockedLead(m: Memory, seen: AiSeen): PlayerId | null {
  const play = seen.session.play;
  if (!play || !betweenTricks(play)) return null;
  if (seen.view.turn !== seen.me) return null;
  const hand = seen.view.myHand;
  if (hand.length === 0 || hand.some(isJoker)) return null;
  if (m.order.filter((p) => cardCountOf(seen, p) > 0).length < 3) return null;
  const i = m.order.indexOf(m.me);
  let trapper: PlayerId | null = null;
  for (let step = 1; step < m.order.length; step++) {
    const p = m.order[(i + step) % m.order.length] as PlayerId;
    if (cardCountOf(seen, p) > 0) { trapper = p; break; }
  }
  if (trapper === null || trapper === m.me) return null;
  const suits = new Set(hand.filter(isStandard).map((c) => c.suit));
  for (const suit of suits) if (!certainlyVoid(m, seen, trapper, suit)) return null;
  return trapper;
}

/** Chance that someone still to play in this trick cannot follow `suit` (a slap). */
export function pSlapAfterMe(m: Memory, seen: AiSeen, suit: Suit): number {
  let none = 1;
  for (const p of yetToPlay(m, seen)) none *= 1 - pVoid(m, seen, p, suit);
  return 1 - none;
}

/** Chance that anyone else still holding cards cannot follow `suit`, if I lead it. */
export function leadRisk(m: Memory, seen: AiSeen, suit: Suit): number {
  let none = 1;
  for (const p of activeOthers(m, seen)) none *= 1 - pVoid(m, seen, p, suit);
  return 1 - none;
}

/**
 * 9at.3 step 1: the weighted versions. Each is the share of imagined deals (with their weights) that fit,
 * for the same known facts as the plain versions: a known card means no void, a slap means a void.
 */
export function pVoidW(m: Memory, seen: AiSeen, w: Weighted, p: PlayerId, suit: Suit): number {
  const known = m.known[p] ?? new Map();
  for (const c of known.values()) if (isStandard(c) && c.suit === suit) return 0;
  if (m.voids[p]?.has(suit)) return 1;
  let total = 0;
  let none = 0;
  for (let i = 0; i < w.deals.length; i++) {
    const weight = w.weights[i] ?? 0;
    total += weight;
    const cards = w.deals[i]?.[p] ?? [];
    if (!cards.some((c) => isStandard(c) && c.suit === suit)) none += weight;
  }
  return total > 0 ? none / total : pVoid(m, seen, p, suit);
}

/** Weighted chance that anyone else still holding cards cannot follow `suit`, if I lead it. */
export function leadRiskW(m: Memory, seen: AiSeen, w: Weighted, suit: Suit): number {
  let none = 1;
  for (const p of activeOthers(m, seen)) none *= 1 - pVoidW(m, seen, w, p, suit);
  return 1 - none;
}

/** Weighted chance that someone still to play in this trick cannot follow `suit`. */
export function pSlapAfterMeW(m: Memory, seen: AiSeen, w: Weighted, suit: Suit): number {
  let none = 1;
  for (const p of yetToPlay(m, seen)) none *= 1 - pVoidW(m, seen, w, p, suit);
  return 1 - none;
}

/** Weighted chance that player p holds a standard card of `suit` ranked above `above` (9at.3: "will be beaten"). */
export function pHigherW(w: Weighted, p: PlayerId, suit: Suit, above: number): number {
  let total = 0;
  let higher = 0;
  for (let i = 0; i < w.deals.length; i++) {
    const weight = w.weights[i] ?? 0;
    total += weight;
    const cards = w.deals[i]?.[p] ?? [];
    if (cards.some((c) => isStandard(c) && c.suit === suit && c.rank > above)) higher += weight;
  }
  return total > 0 ? higher / total : 0;
}

/**
 * 3.4.1 (9at.3 decisions, item 1): weighted chance that ANY of `players` holds a standard card of `suit`
 * ranked above `above`. One joint figure over the deals, not one per player.
 */
export function pAnyHigherW(w: Weighted, players: readonly PlayerId[], suit: Suit, above: number): number {
  let total = 0;
  let higher = 0;
  for (let i = 0; i < w.deals.length; i++) {
    const weight = w.weights[i] ?? 0;
    total += weight;
    const hit = players.some((p) => (w.deals[i]?.[p] ?? []).some((c) => isStandard(c) && c.suit === suit && c.rank > above));
    if (hit) higher += weight;
  }
  return total > 0 ? higher / total : 0;
}

/**
 * How bad a hand is to keep (higher is worse): the average rank of its standard
 * cards, a little worse for each suit longer than five, better for each
 * missing suit and each joker.
 */
export function handBadness(hand: readonly Card[]): number {
  const standard = hand.filter(isStandard);
  const avg = standard.length === 0 ? 0 : standard.reduce((sum, c) => sum + (c.rank - 8) / 6, 0) / standard.length;
  let score = avg;
  for (const suit of SUITS) {
    const count = standard.filter((c) => c.suit === suit).length;
    if (count > 5) score += 0.15;
    if (count === 0) score -= 0.3;
  }
  score -= 0.4 * hand.filter((c) => !isStandard(c)).length;
  return score;
}

/**
 * How dangerous a hand is to be left holding (higher is worse), used by the
 * Hard search at the cut-off. A high card is a liability (it wins tricks and
 * gets slapped), a kept joker is an asset, and each suit I hold none of helps.
 * Per standard card: 0.1 + ((rank - 2) / 12) ** 2 (2 -> 0.1, 8 -> 0.35, Ace -> 1.1).
 * Per joker: -0.5. If any standard card is held: -0.3 per suit with none.
 * An empty hand is 0.
 */
export function handDanger(hand: readonly Card[]): number {
  if (hand.length === 0) return 0;
  const standard = hand.filter(isStandard);
  let score = 0;
  for (const c of standard) score += 0.1 + ((c.rank - 2) / 12) ** 2;
  score -= 0.5 * (hand.length - standard.length);
  if (standard.length > 0) {
    for (const suit of SUITS) if (!standard.some((c) => c.suit === suit)) score -= 0.3;
  }
  return score;
}
