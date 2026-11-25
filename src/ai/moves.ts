/**
 * The rules of thumb (PROJECT.md 12c, CODE.md 9m.3). Each function looks at
 * one decision and returns the session action to send, or null. Every move
 * must pass the session rules; the arena and the tests check that.
 *
 * `w` below is the personality's weights. Nothing here reads a hidden card:
 * it works from the AiSeen and the bot's memory only.
 */

import { isJoker, isStandard, type Card, type StandardCard, type Suit, SUITS } from '../rules/cards.ts';
import { betweenTricks, takeAllowed, type PlayState } from '../rules/play.ts';
import type { Rng } from '../rules/rng.ts';
import type { PlayerId, SessionAction } from '../session/types.ts';
import { PERSONALITY_WEIGHTS, type Level, type Persona, type Personality } from './persona.ts';
import { handBadness, handDanger, knownSlap, leadRisk, leadRiskW, pAnyHigherW, pSlapAfterMe, pSlapAfterMeW, rankValue, yetToPlay } from './eval.ts';
import type { TrustMap } from './trust.ts';
import { situationScale } from './situation.ts';
import { unknownPool, type Memory } from './memory.ts';
import { HARD_POOL, HARD_SAMPLES, imagine, scoreRound, searchScores, wastePileFrom } from './search.ts';
import { sampleDeals } from './sample.ts';
import { weightedDeals, weightedSample, type Weighted } from './read.ts';
import type { AiSeen } from './seen.ts';

function pickRandom<T>(items: readonly T[], rng: Rng): T | undefined {
  return items[Math.floor(rng() * items.length)];
}

function byRankDesc(cards: readonly StandardCard[]): StandardCard[] {
  return [...cards].sort((a, b) => b.rank - a.rank);
}

function lowestOf(cards: readonly StandardCard[]): StandardCard | undefined {
  return [...cards].sort((a, b) => a.rank - b.rank)[0];
}

function jokerOf(hand: readonly Card[], legal: ReadonlySet<string>): string | undefined {
  const j = hand.find(isJoker);
  return j && legal.has(j.id) ? j.id : undefined;
}

/** Average rank of the standard cards that are still unknown to me. */
function avgUnknownRank(m: Memory, seen: AiSeen): number {
  const std = unknownPool(m, seen).filter(isStandard);
  if (std.length === 0) return 0;
  return std.reduce((sum, c) => sum + c.rank, 0) / std.length;
}

function unknownOfSuit(m: Memory, seen: AiSeen, suit: Suit): number {
  return unknownPool(m, seen).filter((c) => isStandard(c) && c.suit === suit).length;
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

/**
 * Hard's card (D2.3): Normal's card is the default. The imagined-deal search
 * (search.ts) replaces it only when its best card beats Normal's by at least
 * the switch margin. Tuning lives in HARD_TUNING so tests can change it.
 */
export const HARD_TUNING = { switchMargin: 0.3 };

function hardCard(seen: AiSeen, m: Memory, ruleCard: () => string | undefined, rng: Rng, trust: TrustMap): string | undefined {
  const normal = ruleCard();
  const scores = searchScores(seen, m, rng, HARD_SAMPLES, trust);
  if (scores.length === 0) return normal;
  const best = scores.reduce((a, b) => (b.avg > a.avg ? b : a));
  if (normal === undefined) return best.id;
  const mine = scores.find((x) => x.id === normal);
  if (!mine) return normal;
  if (best.avg - mine.avg < HARD_TUNING.switchMargin) return normal;
  // 12r (9af.2): on a lead, never switch from a safe suit to one someone is known to be missing.
  if (seen.view.ledSuit === null && leadsIntoKnownSlap(seen, m, best.id) && !leadsIntoKnownSlap(seen, m, normal)) {
    return normal;
  }
  return best.id;
}

/** 12r: true if the card with this id is a standard card of a suit someone is known to be missing. */
function leadsIntoKnownSlap(seen: AiSeen, m: Memory, cardId: string | undefined): boolean {
  const c = seen.view.myHand.find((x) => x.id === cardId);
  return c !== undefined && isStandard(c) && knownSlap(m, seen, c.suit);
}

/** 9at.3 (3.4.0): what the card rules read besides the bot's memory. */
interface CardContext {
  /** Normal and Hard: the imagined deals with their weights (read.ts). Null for Easy. */
  readonly deals: Weighted | null;
  /** The situation multiplier on the risk weight (situation.ts; 1 for Easy). */
  readonly scale: number;
}

/** How many imagined deals Normal weighs for a card (9at.3 step 1: n = 40, used with their weights). */
export const NORMAL_SAMPLES = 120;

/**
 * 9at.3 step 1 (3.4.0), fixed in 3.4.1 (9at.3 decisions 1 and 6): the trick counts as beaten when anyone
 * still to play holds a card of the led suit above MY highest card of that suit, in this share of deals.
 */
export const BEATEN_TUNING = { sureAt: 0.7 };

/**
 * My card on my turn (not a final-two choice). `trust` is what I think of each person's plays (trust.ts);
 * Easy ignores it, Normal and Hard use it through their imagined deals (9at.3).
 */
export function chooseCard(
  seen: AiSeen,
  m: Memory,
  persona: Persona,
  rng: Rng,
  trust: TrustMap = {},
): SessionAction | null {
  const v = seen.view;
  if (v.turn !== seen.me || v.pendingFinalTwo !== null) return null;
  const legal = v.legalCardIds;
  if (legal.length === 0) return null;
  const legalSet = new Set(legal);

  // Normal and Hard read the table the same way for their rule card (Hard's search then replaces it, see hardCard).
  const normalDeals = persona.level === 'easy' ? null : weightedSample(m, seen, NORMAL_SAMPLES, rng, trust);
  const ctx: CardContext = {
    deals: normalDeals,
    scale: persona.level === 'easy' ? 1 : situationScale(seen),
  };
  const ruleCard = (): string | undefined =>
    v.ledSuit === null
      ? leadCard(seen, m, persona, legalSet, ctx)
      : followCard(seen, m, persona, legalSet, ctx);

  let cardId: string | undefined;
  if (persona.level === 'hard') {
    cardId = hardCard(seen, m, ruleCard, rng, trust);
  } else if (persona.level === 'easy' && rng() < 0.2) {
    cardId = pickRandom(legal, rng);
  } else {
    cardId = ruleCard();
  }
  // Every choice above is a legal card; falling back to the first legal one keeps the game moving.
  const chosen = cardId !== undefined && legalSet.has(cardId) ? cardId : legal[0];
  return chosen === undefined ? null : { type: 'playCard', by: seen.me, cardId: chosen };
}

/** Leading (nothing led yet, or only a joker has been played). */
function leadCard(
  seen: AiSeen,
  m: Memory,
  persona: Persona,
  legal: ReadonlySet<string>,
  ctx: CardContext,
): string | undefined {
  const base = PERSONALITY_WEIGHTS[persona.personality];
  const w = { ...base, risk: base.risk * ctx.scale };
  const hand = seen.view.myHand;
  const std = hand.filter(isStandard);
  const jokerId = jokerOf(hand, legal);
  if (std.length === 0) return jokerId;

  // Final two, and the other player has one card left: lead my lowest card,
  // unless a joker lead is safer (my lowest card is above what they probably hold).
  const holders = seen.view.players.filter((p) => p.cardCount > 0);
  const other = holders.filter((p) => p.id !== seen.me);
  if (holders.length === 2 && other.length === 1 && other[0]?.cardCount === 1) {
    // 12r (9af.3): prefer a suit the other player is not known to be missing.
    const safe = std.filter((c) => !knownSlap(m, seen, c.suit));
    const low = lowestOf(safe.length > 0 ? safe : std);
    // 9ar.2 (K): the pick-up is gone, so a higher last card ends the round for me. A joker never does.
    if (seen.view.finalTwoPickUpUsed && jokerId) return jokerId;
    if (low && jokerId && low.rank > avgUnknownRank(m, seen)) return jokerId;
    return low?.id;
  }

  const options = SUITS.filter((s) => std.some((c) => c.suit === s)).map((suit) => {
    const cards = byRankDesc(std.filter((c) => c.suit === suit));
    const chance = ctx.deals ? leadRiskW(m, seen, ctx.deals, suit) : leadRisk(m, seen, suit);
    return { cards, risk: chance * w.risk, unknown: unknownOfSuit(m, seen, suit), len: cards.length };
  });
  options.sort((a, b) => a.risk - b.risk || b.unknown - a.unknown || b.len - a.len);
  const best = options[0];
  if (!best) return jokerId;
  if (jokerId && options.every((o) => o.risk > 0.7)) return jokerId;
  // Low risk: lead my highest card of the suit. Otherwise my lowest.
  return best.risk < 0.15 ? best.cards[0]?.id : lowestOf(best.cards)?.id;
}

/** Following the led suit, or slapping when I have none of it. */
function followCard(
  seen: AiSeen,
  m: Memory,
  persona: Persona,
  legal: ReadonlySet<string>,
  ctx: CardContext,
): string | undefined {
  const base = PERSONALITY_WEIGHTS[persona.personality];
  const w = { ...base, risk: base.risk * ctx.scale };
  const led = seen.view.ledSuit;
  if (led === null) return undefined;
  const hand = seen.view.myHand;
  const sameSuit = byRankDesc(hand.filter(isStandard).filter((c) => c.suit === led));
  if (sameSuit.length === 0) return slapCard(seen, legal);

  const top = Math.max(...seen.view.trick.filter((t) => t.card.suit === led).map((t) => t.card.rank), 0);
  const chance = ctx.deals ? pSlapAfterMeW(m, seen, ctx.deals, led) : pSlapAfterMe(m, seen, led);
  const d = chance * w.risk;
  const last = yetToPlay(m, seen).length === 0;
  if (d < 0.25 || last) return sameSuit[0]?.id;
  // 9at.3 step 1: someone still to play is very likely to hold a higher card of the led suit, so the
  // trick will be beaten: dump my highest card rather than go over a card that is about to be beaten.
  // 3.4.1: "beaten" = a later player holds a led-suit card above MY highest of the suit (not the current top).
  // Hard only (user 2026-11-25 18:46, option 2): the arena showed this rule costs Normal about 0.02 places.
  if (persona.level === 'hard' && ctx.deals && pAnyHigherW(ctx.deals, yetToPlay(m, seen), led, sameSuit[0]!.rank) > BEATEN_TUNING.sureAt) return sameSuit[0]?.id;
  const under = sameSuit.find((c) => c.rank < top);
  if (under) return under.id;
  const jokerId = jokerOf(hand, legal);
  if (jokerId && d > 0.6 / w.jokerSave) return jokerId;
  return lowestOf(sameSuit)?.id;
}

/** A slap: the card I most want rid of. Never a joker while I have a standard card. */
function slapCard(seen: AiSeen, legal: ReadonlySet<string>): string | undefined {
  const hand = seen.view.myHand;
  const std = hand.filter(isStandard);
  if (std.length === 0) return jokerOf(hand, legal);
  let best: { id: string; score: number } | undefined;
  for (const c of std) {
    const alone = std.filter((x) => x.suit === c.suit).length === 1;
    const score = rankValue(c) + (alone ? 6 : 0);
    if (!best || score > best.score) best = { id: c.id, score };
  }
  return best?.id;
}

/** Final two, when I must pick up the waste pile or forfeit. */
export function chooseFinalTwo(seen: AiSeen, persona: Persona, rng: Rng): SessionAction {
  const pile = seen.view.wastePileCount;
  let pickUp: boolean;
  if (pile < 12) pickUp = true;
  else if (pile > 25) pickUp = false;
  else {
    const mult = persona.personality === 'careful' ? 1.2 : persona.personality === 'reckless' ? 0.8 : 1;
    pickUp = rng() < Math.min(1, ((25 - pile) / 13) * mult);
  }
  return pickUp ? { type: 'pickUpWastePile', by: seen.me } : { type: 'forfeit', by: seen.me };
}

// ---------------------------------------------------------------------------
// Round start
// ---------------------------------------------------------------------------

/** The hidden swap: which of my cards to give up (an empty list keeps my hand). */
export function chooseSwap(seen: AiSeen, persona: Persona, rng: Rng): SessionAction {
  const std = byRankDesc(seen.view.myHand.filter(isStandard));
  let cardIds: string[] = [];
  if (persona.level === 'easy') {
    const count = Math.floor(rng() * 3); // 0, 1 or 2 of my highest cards
    cardIds = std.slice(0, count).map((c) => c.id);
  } else {
    // My shortest suit (1 to 4 cards): if its top card is 9 or more, give all of it away, so I become void.
    const shorts = SUITS.map((s) => std.filter((c) => c.suit === s))
      .filter((cs) => cs.length >= 1 && cs.length <= 4)
      .sort((a, b) => a.length - b.length || (b[0]?.rank ?? 0) - (a[0]?.rank ?? 0));
    const short = shorts[0];
    if (short && (short[0]?.rank ?? 0) >= 9) cardIds = short.map((c) => c.id);
    // Fill the rest with my Q, K and A, highest first.
    for (const c of std) {
      if (cardIds.length >= 4) break;
      if (c.rank >= 12 && !cardIds.includes(c.id)) cardIds.push(c.id);
    }
  }
  return { type: 'swap', by: seen.me, cardIds };
}

// ---------------------------------------------------------------------------
// Votes
// ---------------------------------------------------------------------------

/** My ballot on the open vote (the caller checks that I have not voted). */
export function chooseVote(seen: AiSeen, persona: Persona, rng: Rng): SessionAction | null {
  const v = seen.view;
  const vote = v.vote;
  if (!vote) return null;
  const me = seen.me;
  const n = v.players.length;
  const myScore = v.players.find((p) => p.id === me)?.score ?? 0;
  let yes: boolean;
  if (vote.kind === 'reshuffle') {
    // 9ap.D item 2 (2.38.2): yes for a worse-than-average hand (was above 0.35 × the bar, which nearly never passed).
    yes = handBadness(v.myHand) > 0;
  } else if (vote.kind === 'target') {
    // Yes if my score is in the top half of the table.
    const place = 1 + v.players.filter((p) => p.id !== me && p.score > myScore).length;
    yes = place * 2 <= n;
  } else if (seen.session.vote?.draw) {
    // The top score is drawn: the players on it are for an Ultimate Round; the rest flip a coin.
    const top = Math.max(...v.players.map((p) => p.score));
    const drawn = v.players.filter((p) => p.score === top).map((p) => p.id);
    yes = drawn.includes(me) ? true : rng() < 0.5;
  } else {
    // Ultimate: yes unless I am alone in the lead; then reckless and wind-up players sometimes say yes.
    const top = Math.max(...v.players.map((p) => p.score));
    const leaders = v.players.filter((p) => p.score === top);
    const alone = leaders.length === 1 && leaders[0]?.id === me;
    yes = !alone || ((persona.personality === 'reckless' || persona.personality === 'windup') && rng() < 0.5);
  }
  return { type: 'castVote', by: me, ballot: yes ? 'yes' : 'no' };
}

/** During the reshuffle window: call a reshuffle vote if my hand is bad. */
export function chooseCallVote(seen: AiSeen, persona: Persona, rng: Rng): SessionAction | null {
  if (!seen.view.canCallReshuffle) return null;
  const w = PERSONALITY_WEIGHTS[persona.personality];
  // 9ap.D item 1 (2.38.2): a rubbish hand calls (was above 0.5 × the bar, about 1 deal in 1,000). Easy also needs a coin toss.
  if (handBadness(seen.view.myHand) > 0.25 * w.reshuffleBar) {
    if (persona.level === 'easy' && rng() >= 0.5) return null;
    return { type: 'callVote', by: seen.me, kind: 'reshuffle' };
  }
  return null;
}

/**
 * 9an.4 (2.38): a computer player that is not calling a reshuffle keeps its cards, so the round
 * never waits for it. Only while keeping is on and it has not chosen yet.
 */
export function chooseKeep(seen: AiSeen): SessionAction | null {
  const v = seen.view;
  if (!v.keepOn || v.kept.includes(seen.me)) return null;
  return { type: 'keepCards', by: seen.me };
}

// ---------------------------------------------------------------------------
// Take-cards requests
// ---------------------------------------------------------------------------

/**
 * 9an.2 (2.38): how often a computer player says no, just to annoy a person who keeps slapping it.
 * Only for a person (never a computer), after they have slapped me twice, and only while I still hold 3 cards.
 */
export const REFUSE_RATE: Record<Personality, number> = { windup: 0.7, reckless: 0.5, counter: 0.4, careful: 0.25 };

/**
 * 9an.2 (2.38), 9ap.C (2.38.2): the score a player must reach before a computer player asks for their cards
 * (see chooseTakeAsk). Raised in 2.38.2 so the asks are rarer.
 */
export const ASK_BAR: Record<Level, number> = { easy: 4.0, normal: 3.0, hard: 2.5 };
/**
 * 9ap.C item 4 (2.38.2): once the stuck test and the gap pass, a computer asks only this often (a failed roll
 * means it plays a card this trick and can try again on a later lead). Was Easy 0.3 only.
 */
export const ASK_CHANCE: Record<Level, number> = { easy: 0.15, normal: 0.4, hard: 0.6 };

/**
 * 9as.3 (3.2.2): tuning for the take-cards ask of Normal and Hard (askForHelp). One place to change.
 * Normal's gain is in handDanger units; Hard's is in search score units (scoreRound), so they are not the same scale.
 */
export const TAKE_TUNING = {
  /** Normal: imagined deals per decision. */
  normalSamples: 20,
  /** Normal: cost per card taken (a bigger hand counts against asking). */
  sizeCost: 0.15,
  /** Normal: the best gain must be above this to ask at all. */
  normalMinGain: 0.3,
  /** Hard: imagined deals per decision (the same count as the search). */
  hardSamples: HARD_SAMPLES,
  /** Hard: the best gain must be above this to ask at all. */
  hardMinGain: 0.05,
};

/**
 * Answer a take-cards request waiting for me (9an.2 item 7). Computer players agree, except now and then
 * they refuse a person who keeps slapping them, to annoy them: never for a computer asker.
 */
export function chooseTakeAnswer(seen: AiSeen, m: Memory, persona: Persona, rng: Rng): SessionAction | null {
  const askers = seen.session.takeRequests.filter((r) => r.target === seen.me && !r.agreed).map((r) => r.requester);
  const requester = seen.session.order.find((p) => askers.includes(p));
  if (!requester) return null;
  const asker = seen.session.players.find((p) => p.id === requester);
  const askerIsPerson = !!asker && !asker.computer;
  const myCards = seen.view.players.find((p) => p.id === seen.me)?.cardCount ?? 0;
  if (askerIsPerson && (m.iSlapped[requester] ?? 0) >= 2 && myCards >= 3) {
    const rate = REFUSE_RATE[persona.personality] * (persona.level === 'easy' ? 0.5 : 1);
    if (rng() < rate) return { type: 'answerTake', by: seen.me, requester, accept: false };
  }
  return { type: 'answerTake', by: seen.me, requester, accept: true };
}

/**
 * 9an.3 item 7 (2.38): a person asks to watch my hand (I am out). Usually I agree (chance 0.75; windup 0.5).
 * Computer players never ask, so this is only ever answered for a person.
 */
export function choosePeekAnswer(seen: AiSeen, persona: Persona, rng: Rng): SessionAction | null {
  const peek = seen.session.peeks.find((p) => p.target === seen.me && !p.showing);
  if (!peek) return null;
  const agree = persona.personality === 'windup' ? 0.5 : 0.75;
  return { type: 'answerPeek', by: seen.me, viewer: peek.viewer, accept: rng() < agree };
}

/**
 * 9as.3 (3.2.2), Normal: how much taking this player's cards would help my hand, averaged over imagined deals
 * (fair: only unseen cards, as the seat knows them). Positive when my hand's danger falls, less the size cost.
 */
function normalTakeGain(mine: readonly Card[], before: number, deals: readonly Record<PlayerId, Card[]>[], t: { id: PlayerId; cardCount: number }): number {
  let total = 0;
  for (const deal of deals) total += before - handDanger([...mine, ...(deal[t.id] ?? [])]);
  return total / Math.max(1, deals.length) - TAKE_TUNING.sizeCost * t.cardCount;
}

/**
 * 9as.3 (3.2.2), Hard: per imagined deal, two rollouts with the search's own scoring (scoreRound): (a) I lead from my
 * hand; (b) their cards join my hand and they are out. The gain is the average of (b) - (a). Null if no deal could be scored.
 */
function hardTakeGain(seen: AiSeen, m: Memory, play: PlayState, deals: readonly Record<PlayerId, Card[]>[], target: PlayerId): number | null {
  const pile = wastePileFrom(m);
  let total = 0;
  let n = 0;
  for (const deal of deals) {
    const start = imagine(play, deal, pile, seen.me);
    const alone = scoreRound(start, seen.me, []);
    const joined: PlayState = {
      ...start,
      hands: { ...start.hands, [seen.me]: [...(start.hands[seen.me] ?? []), ...(deal[target] ?? [])], [target]: [] },
      finished: [...start.finished, target],
    };
    const withThem = scoreRound(joined, seen.me, []);
    if (alone === null || withThem === null) continue;
    total += withThem - alone;
    n++;
  }
  return n > 0 ? total / n : null;
}

/**
 * 9as.3 (3.2.2): Normal and Hard ask only the player whose cards would help me, judged on imagined hands, not on who
 * slapped me. The best player asks only above the level's minimum gain; equal gains go to the player who keeps
 * slapping me (the old tie-break). Easy keeps the old score (chooseTakeAsk).
 */
function askForHelp(seen: AiSeen, m: Memory, play: PlayState, others: readonly { id: PlayerId; cardCount: number }[], rng: Rng): SessionAction | null {
  const candidates = others.filter((t) => takeAllowed(play, seen.me, t.id) === null);
  if (candidates.length === 0) return null;
  const hard = m.level === 'hard';
  // 3.3.0 (9at.2): Hard judges the asks on the same weighted deals as its cards; Normal keeps plain deals until 3.4.0.
  const deals = hard
    ? weightedDeals(m, seen, HARD_POOL, TAKE_TUNING.hardSamples, rng)
    : sampleDeals(m, seen, TAKE_TUNING.normalSamples, rng);
  const mine = seen.view.myHand;
  const before = handDanger(mine);
  let best: { id: PlayerId; gain: number; slaps: number } | null = null;
  for (const t of candidates) {
    const gain = hard ? hardTakeGain(seen, m, play, deals, t.id) : normalTakeGain(mine, before, deals, t);
    if (gain === null) continue;
    const slaps = m.slappedMe[t.id] ?? 0;
    const tie = best !== null && Math.abs(gain - best.gain) <= 1e-9;
    if (!best || gain > best.gain + 1e-9 || (tie && slaps > best.slaps)) best = { id: t.id, gain, slaps };
  }
  const minGain = hard ? TAKE_TUNING.hardMinGain : TAKE_TUNING.normalMinGain;
  if (!best || best.gain <= minGain) return null;
  return { type: 'requestTake', by: seen.me, target: best.id };
}

/**
 * Ask a player for their cards (9an.2 items 1 to 4, 9an.1; 9ap.C, 2.38.2). Only the player about to lead asks,
 * between tricks, and only when they are really stuck: a few tricks in (trick 6 or later), at least three
 * pick-ups this round, and either slapped twice by one player or holding at least twice the others' average
 * (and at least 8 cards). After an ask, a computer waits 5 tricks and two more pick-ups before asking again,
 * so a refused computer never asks a second player straight away. The target is the player they can't get past
 * (or whose hand is missing suits), using only what anyone at the table could know.
 */
export function chooseTakeAsk(seen: AiSeen, m: Memory, rng: Rng): SessionAction | null {
  const play = seen.session.play;
  if (!play || !betweenTricks(play)) return null;
  if (seen.view.turn !== seen.me) return null;
  // Hard may ask twice a round; Normal and Easy once.
  if (m.asks >= (m.level === 'hard' ? 2 : 1)) return null;
  if (m.trickCount < 6) return null;
  if (seen.session.takeRequests.some((r) => !r.agreed || r.requester === seen.me)) return null;
  const holders = seen.view.players.filter((p) => p.cardCount > 0);
  if (holders.length < 3) return null;
  const mine = holders.find((p) => p.id === seen.me);
  if (!mine) return null;
  const others = holders.filter((p) => p.id !== seen.me);
  const avg = others.reduce((sum, p) => sum + p.cardCount, 0) / others.length;

  // Stuck test (all levels): three pick-ups, and slapped twice by someone or far behind (2 × average, 8+ cards).
  const slappedTwice = m.order.some((p) => (m.slappedMe[p] ?? 0) >= 2);
  const stuck = m.pickups >= 3 && (slappedTwice || (mine.cardCount >= 2 * avg && mine.cardCount >= 8));
  if (!stuck) return null;
  // Gap between asks: 5 tricks since the last ask, and after an earlier ask this round, 2 more pick-ups.
  if (m.trickCount - m.lastAskTrick < 5) return null;
  if (m.asks > 0 && m.pickupsSinceAsk < 2) return null;
  // Not every chance: when everything above passes, the computer asks with its chance for its level.
  if (rng() >= ASK_CHANCE[m.level]) return null;

  // 9as.3 (3.2.2): Normal and Hard ask only when the player's cards would help me (askForHelp).
  if (m.level !== 'easy') return askForHelp(seen, m, play, others, rng);

  // Easy, as before: score each player I may ask: the one who keeps slapping me, the one with suits missing, the small hand.
  let best: PlayerId[] = [];
  let bestScore = -Infinity;
  for (const t of others) {
    if (takeAllowed(play, seen.me, t.id) !== null) continue;
    const score = 2 * (m.slappedMe[t.id] ?? 0)
      + 1.5 * (m.voids[t.id]?.size ?? 0)
      + (avg - t.cardCount) / avg;
    if (score > bestScore) { bestScore = score; best = [t.id]; }
    else if (score === bestScore) best.push(t.id);
  }
  if (best.length === 0 || bestScore < ASK_BAR[m.level]) return null;
  const target = pickRandom(best, rng);
  return target ? { type: 'requestTake', by: seen.me, target } : null;
}

// ---------------------------------------------------------------------------
// Round setup, reaction tap, results
// ---------------------------------------------------------------------------

/** As last round's winner: usually the previous loser (chance 0.6), else a random other player still holding cards. */
export function chooseLeader(seen: AiSeen, rng: Rng): SessionAction {
  const holding = seen.view.players.filter((p) => p.cardCount > 0 && p.id !== seen.me).map((p) => p.id);
  const loser = seen.session.previous?.loser;
  let leader: PlayerId = seen.me;
  if (loser && loser !== seen.me && holding.includes(loser) && rng() < 0.6) leader = loser;
  else leader = pickRandom(holding, rng) ?? seen.me;
  return { type: 'chooseLeader', by: seen.me, leader };
}

/**
 * 9ar.2 (L): as last round's winner, who deals. A random other player, weighted to whoever is ahead
 * (weight = 1 + total score). Never myself: the computer deals only when no one else is left.
 */
export function chooseDealer(seen: AiSeen, rng: Rng): SessionAction {
  const others = seen.session.order.filter((p) => p !== seen.me);
  const weights = others.map((p) => 1 + Math.max(0, seen.session.scores[p] ?? 0));
  const total = weights.reduce((a, b) => a + b, 0);
  let x = rng() * total;
  let dealer: PlayerId = seen.me;
  for (let i = 0; i < others.length; i++) {
    x -= weights[i] ?? 0;
    if (x < 0) { dealer = others[i] as PlayerId; break; }
  }
  return { type: 'chooseDealer', by: seen.me, dealer };
}

/** As dealer: switch to auto deal and start it from a random seat (the app animates the rest). */
export function chooseDeal(seen: AiSeen, rng: Rng): SessionAction[] {
  const first = pickRandom(seen.session.order, rng) ?? seen.me;
  return [
    { type: 'setDealMode', by: seen.me, mode: 'auto' },
    { type: 'autoDealStart', by: seen.me, firstSeat: first },
  ];
}

/** Reaction Tap: a human-sized reaction time (normal curve), sometimes a false start. */
export function chooseTap(persona: Persona, rng: Rng, me: PlayerId): SessionAction {
  const u1 = Math.max(rng(), 1e-12);
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const ms = Math.min(650, Math.max(190, Math.round(310 + 60 * z)));
  const falseStart = rng() < (persona.level === 'easy' ? 0.06 : 0.03);
  return { type: 'reactionTap', by: me, ms, falseStart };
}

/** 2.20: after the swap, a computer player says it has seen its new hand (at once). */
export function chooseSeenHand(seen: AiSeen): SessionAction | null {
  const cc = seen.view.cardCheck;
  if (!cc || cc.seen.includes(seen.me)) return null;
  return { type: 'seenHand', by: seen.me };
}

/** On the results screen: ready up, if I am not already. */
export function chooseReady(seen: AiSeen): SessionAction | null {
  const me = seen.view.players.find((p) => p.id === seen.me);
  if (seen.view.phase !== 'results' || !me || me.ready) return null;
  return { type: 'readyUp', by: seen.me };
}
