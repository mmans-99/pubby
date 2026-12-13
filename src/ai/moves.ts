/**
 * The rules of thumb (PROJECT.md 12c, CODE.md 9m.3). Each function looks at
 * one decision and returns the session action to send, or null. Every move
 * must pass the session rules; the arena and the tests check that.
 *
 * `w` below is the personality's weights. Nothing here reads a hidden card:
 * it works from the AiSeen and the bot's memory only.
 */

import { isJoker, isStandard, type Card, type StandardCard, type Suit, SUITS } from '../rules/cards.ts';
import { betweenTricks, canForfeit, takeAllowed, type PlayState } from '../rules/play.ts';
import { seededRng, type Rng } from '../rules/rng.ts';
import type { PlayerId, Session, SessionAction } from '../session/types.ts';
import { PERSONALITY_WEIGHTS, type Level, type Persona, type Personality } from './persona.ts';
import { provenLost } from './lasttwo.ts';
import { attackLeadChance, boldLeadsHigh, dangerAverage, dangerTop, isPeoplePlay, jokerEscapes, leadsFromMiddle, peopleAskReady, PEOPLE_TUNING } from './people.ts';
import { activeOthers, handBadness, handDanger, knownSlap, leadRisk, leadRiskW, lockedLead, pAnyHigherW, pHigherW, pSlapAfterMe, pSlapAfterMeW, pVoid, rankValue, yetToPlay } from './eval.ts';
import type { TrustMap } from './trust.ts';
import { situationScale } from './situation.ts';
import { unknownPool, type Memory } from './memory.ts';
import { HARD_POOL, HARD_SAMPLES, imagine, pickUpShare, scoreRound, searchScores, wastePileFrom } from './search.ts';
import { sampleDeals } from './sample.ts';
import { weightedDeals, weightedSample, type Weighted } from './read.ts';
import { GRUDGE_TUNING, moodOf, rivalOf, type GrudgeMap } from './grudge.ts';
import type { AiSeen } from './seen.ts';
import { ASK_CHANCE_MULT, playStyle, type PlayStyleId } from './playstyles.ts';
import { styleCallOk, styleCard, styleVoteYes, watchRoll } from './stylelayer.ts';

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

/**
 * 9bp.M / 9bp.N: how a slap (a card played when I hold no card of the led suit) is chosen by a Hard computer.
 * 'topTwo' (the game's default for every Hard computer, Classic Hard included, 9bp.N) drops search candidates
 * that have two or more higher cards of their own suit in my hand (then the rule card if none is left).
 * 'search' is the old code path and 'rule' plays the rule card without the search; both are test-only options.
 */
export type SlapMode = 'search' | 'topTwo' | 'rule';

let slapTest: { mode: SlapMode; plays: ReadonlySet<PlayStyleId> | undefined } = { mode: 'topTwo', plays: undefined };

/**
 * Testbed only (ai_arena --slap-mode); the game never calls it. The mode applies to the styled seats in `plays`
 * (all styled seats if omitted). Every other Hard seat, Classic Hard included, keeps the default 'topTwo'.
 */
export function setSlapModeForTest(mode: SlapMode, plays?: ReadonlySet<PlayStyleId>): void {
  slapTest = { mode, plays };
}

function slapModeFor(persona: Persona): SlapMode {
  if (persona.play === undefined) return 'topTwo';
  if (slapTest.plays !== undefined && !slapTest.plays.has(persona.play)) return 'topTwo';
  return slapTest.mode;
}

/** 9bp.M: true if this standard card has two or more higher cards of its own suit in my hand. */
function hasTwoHigherOwn(seen: AiSeen, cardId: string): boolean {
  const hand = seen.view.myHand;
  const c = hand.find((x) => x.id === cardId);
  if (!c || !isStandard(c)) return false;
  return hand.filter((x): x is StandardCard => isStandard(x) && x.suit === c.suit && x.rank > c.rank).length >= 2;
}

function hardCard(seen: AiSeen, m: Memory, ruleCard: () => string | undefined, rng: Rng, trust: TrustMap, ctx: CardContext, slap: SlapMode): string | undefined {
  const normal = ruleCard();
  const led = seen.view.ledSuit;
  const isSlap = led !== null && !seen.view.myHand.some((c) => isStandard(c) && c.suit === led);
  if (isSlap && slap === 'rule') return normal;
  let scores = searchScores(seen, m, rng, HARD_SAMPLES, trust);
  if (isSlap && slap === 'topTwo') {
    scores = scores.filter((x) => !hasTwoHigherOwn(seen, x.id));
    if (scores.length === 0) return normal;
  }
  if (scores.length === 0) return normal;
  const best = scores.reduce((a, b) => (b.avg > a.avg ? b : a));
  const second = scores.filter((x) => x.id !== best.id).reduce<number | null>((a, b) => (a === null || b.avg > a ? b.avg : a), null);
  ctx.gap = second === null ? null : best.avg - second;
  // 3.5.0 (9at.4 step 1): between close choices on a lead, lead the card whose suit the rival holds high.
  const rivalPick = rivalLeadChoice(seen, m, rng, trust, ctx, scores.map((x) => ({ id: x.id, value: x.avg })), best.avg);
  if (rivalPick !== undefined) return rivalPick;
  if (normal === undefined) return best.id;
  const mine = scores.find((x) => x.id === normal);
  if (!mine) return normal;
  if (best.avg - mine.avg < HARD_TUNING.switchMargin) return normal;
  // 12r (9af.2, 9bc.H.2 in 3.7.2): on a lead, the search may never switch *to* a suit someone is known to be
  // missing. Before 3.7.2 this was skipped when the rule card was itself a known-void lead (the Like people attack).
  if (seen.view.ledSuit === null && leadsIntoKnownSlap(seen, m, best.id)) {
    return normal;
  }
  return best.id;
}

/**
 * 3.5.0 (9at.4 step 1): on a lead, when the rival is known to hold the led-suit cards I could lead, choose
 * among the close choices (within `closeMargin` of the best) the card whose suit the rival holds highest.
 * Only Hard's and Normal's leads, only with a rival, and never a card that is a known slap risk (12r).
 * Null when there is nothing close to choose between (the caller then keeps its own choice).
 */
function rivalLeadChoice(
  seen: AiSeen,
  m: Memory,
  rng: Rng,
  trust: TrustMap,
  ctx: CardContext,
  options: readonly { id: string; value: number }[],
  best: number,
): string | undefined {
  if (seen.view.ledSuit !== null || ctx.rival === null) return undefined;
  const close = options.filter((o) => o.value >= best - ctx.rivalMargin);
  if (close.length < 2) return undefined;
  const weighted = ctx.deals ?? weightedSample(m, seen, NORMAL_SAMPLES, rng, trust);
  let pick: { id: string; hurt: number } | undefined;
  for (const o of close) {
    const card = seen.view.myHand.find((c) => c.id === o.id);
    if (!card || !isStandard(card) || leadsIntoKnownSlap(seen, m, o.id)) continue;
    const hurt = pHigherW(weighted, ctx.rival, card.suit, GRUDGE_TUNING.highAbove);
    if (!pick || hurt > pick.hurt + 1e-9) pick = { id: o.id, hurt };
  }
  // Nothing the rival holds high in: keep the search's own choice.
  return pick && pick.hurt > 0 ? pick.id : undefined;
}

/** 12r: true if the card with this id is a standard card of a suit someone is known to be missing. */
function leadsIntoKnownSlap(seen: AiSeen, m: Memory, cardId: string | undefined): boolean {
  const c = seen.view.myHand.find((x) => x.id === cardId);
  return c !== undefined && isStandard(c) && knownSlap(m, seen, c.suit);
}

/**
 * 9at.3 (3.4.0): what the card rules read besides the bot's memory. 3.5.0 adds the rival (grudge.ts, Normal and
 * Hard only; null for Easy) and what the timing needs: the risk Normal judged and the gap Hard's search found.
 */
interface CardContext {
  /** Normal and Hard: the imagined deals with their weights (read.ts). Null for Easy. */
  readonly deals: Weighted | null;
  /** The situation multiplier on the risk weight (situation.ts; 1 for Easy). */
  readonly scale: number;
  /** 9az: the random draws of the Like people rules (the same generator as the decision). */
  readonly rng: Rng;
  /** 3.5.0: the rival (grudge.ts), or null. Never set for Easy. */
  readonly rival: PlayerId | null;
  /** 9bf.C item 2 (3.9.0): the rival's grudge (0 with no rival), for the attack and the close margin. */
  readonly rivalGrudge: number;
  /** 9bf.C item 2 (3.9.0): how close two lead choices must be: wider against a rival who is a person. */
  readonly rivalMargin: number;
  /** Set by the rule that decides: Normal's risk for the card it chose (for the timing effort). */
  risk: number | null;
  /** Set by Hard's search: the gap between its best and second-best card (for the timing effort). */
  gap: number | null;
}

/** 3.5.0: a card decision with how much there was to weigh (effort, 0 to 1) and whether it is a stake. */
export interface CardChoice {
  readonly action: SessionAction | null;
  readonly effort: number;
  readonly stakes: boolean;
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
  grudges: GrudgeMap = {},
): SessionAction | null {
  return chooseCardDetail(seen, m, persona, rng, trust, grudges).action;
}

/**
 * 9bn.B (4.1.0, PROJECT.md 12al), changed 4.5.0 (9bt.A, PROJECT.md 12ao): the known-slap guard, leads only, Normal and Hard.
 * 1. The chosen card is not a standard card of a known slap: keep it.
 * 2. Only the last two, and the other player has one card: keep it (the final-two lead rule applies).
 * 3. A safe suit is held: always lead it (the suit that last slapped me if safe, else the lowest lead risk, then more
 *    cards, then SUITS order), with its lowest card. No "first lead is allowed" exception any more.
 * 4. No safe suit, three or more players still in: pass the slap. Lead the suit where a player between me and the
 *    missing player (clockwise) is most likely to hold a higher card, with my lowest card of it (9bt.A.4).
 * Reads only public events, memory and my own hand (the weighted deals are built from the same public facts).
 */
export function slapGuard(seen: AiSeen, m: Memory, chosen: string, legalSet: ReadonlySet<string>, deals: Weighted | null = null): string {
  const v = seen.view;
  const card = v.myHand.find((c) => c.id === chosen);
  if (!card || !isStandard(card)) return chosen;
  if (!knownSlap(m, seen, card.suit)) return chosen;
  const legalStd = v.myHand.filter((c): c is StandardCard => isStandard(c) && legalSet.has(c.id));
  const safe = SUITS.filter((s) => legalStd.some((c) => c.suit === s) && !knownSlap(m, seen, s));

  const holders = v.players.filter((p) => p.cardCount > 0);
  if (holders.length === 2) {
    const other = holders.find((p) => p.id !== seen.me);
    if (other !== undefined && other.cardCount === 1) return chosen;
  }

  if (safe.length > 0) {
    let target: Suit;
    if (m.lastSlapSuit !== null && safe.includes(m.lastSlapSuit)) {
      target = m.lastSlapSuit;
    } else {
      const held = (s: Suit): number => legalStd.filter((c) => c.suit === s).length;
      target = [...safe].sort((a, b) => leadRisk(m, seen, a) - leadRisk(m, seen, b) || held(b) - held(a) || SUITS.indexOf(a) - SUITS.indexOf(b))[0] as Suit;
    }
    const low = legalStd.filter((c) => c.suit === target).sort((a, b) => a.rank - b.rank)[0];
    return low ? low.id : chosen;
  }

  // 9bt.A.4: no safe suit. Two players left: the last-two rule above and the old guard keep the choice.
  if (holders.length < 3) return chosen;
  const i = m.order.indexOf(m.me);
  const after: PlayerId[] = [];
  for (let step = 1; step < m.order.length; step++) {
    const p = m.order[(i + step) % m.order.length] as PlayerId;
    if ((seen.view.players.find((x) => x.id === p)?.cardCount ?? 0) > 0) after.push(p);
  }
  let best: SuitPick | undefined;
  for (const s of SUITS) {
    const mine = legalStd.filter((c) => c.suit === s);
    if (mine.length === 0) continue;
    const low = [...mine].sort((a, b) => a.rank - b.rank)[0] as StandardCard;
    // z: the first player clockwise after me who is known to be out of the suit. Between = those before z (all, if none).
    const zIndex = after.findIndex((p) => pVoid(m, seen, p, s) === 1);
    const between = zIndex === -1 ? after : after.slice(0, zIndex);
    let none = 1;
    for (const p of between) {
      const h = deals
        ? pHigherW(deals, p, s, low.rank)
        : [...(m.known[p]?.values() ?? [])].some((c) => isStandard(c) && c.suit === s && c.rank > low.rank) ? 1 : 0.5;
      none *= 1 - h;
    }
    const cand: SuitPick = { suit: s, score: between.length === 0 ? 0 : 1 - none, between: between.length, held: mine.length };
    if (best === undefined || betterSuit(cand, best, m)) best = cand;
  }
  if (best === undefined) return chosen;
  const lowest = legalStd.filter((c) => c.suit === best.suit).sort((a, b) => a.rank - b.rank)[0];
  return lowest ? lowest.id : chosen;
}

/** 9bt.A.4: one candidate suit for a passed slap. */
interface SuitPick { readonly suit: Suit; readonly score: number; readonly between: number; readonly held: number }

/** 9bt.A.4 order: score (to 0.1) high first, then a suit not already slapped on, then more players between, then more cards, then SUITS order. */
function betterSuit(a: SuitPick, b: SuitPick, m: Memory): boolean {
  const sa = Math.round(a.score * 10);
  const sb = Math.round(b.score * 10);
  if (sa !== sb) return sa > sb;
  const fa = m.slappedLeads.has(a.suit) ? 1 : 0;
  const fb = m.slappedLeads.has(b.suit) ? 1 : 0;
  if (fa !== fb) return fa < fb;
  if (a.between !== b.between) return a.between > b.between;
  if (a.held !== b.held) return a.held > b.held;
  return SUITS.indexOf(a.suit) < SUITS.indexOf(b.suit);
}

/** 9bt.B (4.5.0, PROJECT.md 12ao): a joker lead by someone else, this trick, with no standard card played yet. */
function jokerLedThisTrick(seen: AiSeen, m: Memory): boolean {
  return seen.view.ledSuit === null && m.leader !== null && m.leader !== seen.me && m.trick.length === 0;
}

/**
 * 9bt.B (4.5.0, PROJECT.md 12ao, Normal and Hard, every style; Easy is not called): the card rules after the guard.
 * 1. Joker answering a joker lead: keep the joker only when every suit I hold looks likely to be slapped (3+ still in).
 * 2. Joker over a safe card: when I hold a card of the led suit under the top card, play my highest of those.
 * 3. Nothing at risk (standard cards only): (a) last after a joker lead: my highest card; (b) last, following suit,
 *    every card of the suit above the top: my highest of the suit.
 * Reads only the view, memory and my own hand.
 */
export function cardRules(seen: AiSeen, m: Memory, chosen: string, legalSet: ReadonlySet<string>, deals: Weighted | null): string {
  const v = seen.view;
  const hand = v.myHand;
  const led = v.ledSuit;
  const legalStd = hand.filter((c): c is StandardCard => isStandard(c) && legalSet.has(c.id));
  const top = Math.max(...v.trick.filter((t) => t.card.suit === led).map((t) => t.card.rank), 0);
  const jokerLed = jokerLedThisTrick(seen, m);
  const isJokerId = (id: string): boolean => {
    const c = hand.find((x) => x.id === id);
    return c !== undefined && isJoker(c);
  };
  const byRankThenSuit = (a: StandardCard, b: StandardCard): number => b.rank - a.rank || SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
  let id = chosen;

  // Rule 1 (4a): a joker answering a joker lead.
  if (isJokerId(id) && jokerLed && v.players.filter((p) => p.cardCount > 0).length >= 3 && legalStd.length > 0) {
    const suits = SUITS.filter((s) => legalStd.some((c) => c.suit === s));
    const chance = (s: Suit): number => (deals ? leadRiskW(m, seen, deals, s) : leadRisk(m, seen, s));
    if (!suits.every((s) => chance(s) > PEOPLE_TUNING.jokerEscapeRisk)) {
      const held = (s: Suit): number => legalStd.filter((c) => c.suit === s).length;
      const pick = [...suits].sort((a, b) => chance(a) - chance(b) || held(b) - held(a) || SUITS.indexOf(a) - SUITS.indexOf(b))[0] as Suit;
      const low = legalStd.filter((c) => c.suit === pick).sort((a, b) => a.rank - b.rank)[0];
      if (low) id = slapGuard(seen, m, low.id, legalSet, deals);
    }
  }

  // Rule 2 (4b): no joker over a card that is safe under the top.
  if (isJokerId(id) && led !== null) {
    const under = legalStd.filter((c) => c.suit === led && c.rank < top).sort(byRankThenSuit);
    if (under[0]) id = under[0].id;
  }

  // Rule 3 (only for a standard card).
  const cur = hand.find((c) => c.id === id);
  if (cur && isStandard(cur) && yetToPlay(m, seen).length === 0) {
    if (jokerLed && legalStd.length > 0) {
      id = [...legalStd].sort(byRankThenSuit)[0]?.id ?? id;
    } else if (led !== null && cur.suit === led) {
      const ofLed = legalStd.filter((c) => c.suit === led);
      if (ofLed.length > 0 && ofLed.every((c) => c.rank > top)) id = [...ofLed].sort(byRankThenSuit)[0]?.id ?? id;
    }
  }
  return id;
}

/**
 * 3.5.0: the card and how much there was to weigh (Normal: its risk; Hard: the search gap), plus the stakes
 * (my last card, the final two, a lead into a suit someone is known to be out of). Easy's effort is not used
 * (its times are unchanged). Fair: the effort reads only what the card rules read.
 */
export function chooseCardDetail(
  seen: AiSeen,
  m: Memory,
  persona: Persona,
  rng: Rng,
  trust: TrustMap = {},
  grudges: GrudgeMap = {},
): CardChoice {
  const v = seen.view;
  lastLeadTag = null;
  if (v.turn !== seen.me || v.pendingFinalTwo !== null) return { action: null, effort: 0, stakes: false };
  const legal = v.legalCardIds;
  if (legal.length === 0) return { action: null, effort: 0, stakes: false };
  const legalSet = new Set(legal);

  // Normal and Hard read the table the same way for their rule card (Hard's search then replaces it, see hardCard).
  const normalDeals = persona.level === 'easy' ? null : weightedSample(m, seen, NORMAL_SAMPLES, rng, trust);
  // 3.5.0: the rival only changes Normal and Hard; Easy never reads grudges.
  const rival = persona.level === 'easy' ? null : rivalOf(grudges, seen.session.order);
  const rivalGrudge = rival === null ? 0 : (grudges[rival] ?? 0);
  const rivalIsPerson = rival !== null && seen.session.players.find((p) => p.id === rival)?.computer === false;
  const ctx: CardContext = {
    deals: normalDeals,
    scale: persona.level === 'easy' ? 1 : situationScale(seen),
    rng,
    rival,
    rivalGrudge,
    rivalMargin: rivalIsPerson ? Math.min(0.12, 0.05 + 0.02 * rivalGrudge) : GRUDGE_TUNING.closeMargin,
    risk: null,
    gap: null,
  };
  const ruleCard = (): string | undefined =>
    v.ledSuit === null
      ? leadCard(seen, m, persona, legalSet, ctx)
      : followCard(seen, m, persona, legalSet, ctx);

  let cardId: string | undefined;
  if (persona.level === 'hard') {
    cardId = hardCard(seen, m, ruleCard, rng, trust, ctx, slapModeFor(persona));
  } else if (persona.level === 'easy' && rng() < 0.2) {
    cardId = pickRandom(legal, rng);
  } else {
    cardId = ruleCard();
  }
  // Every choice above is a legal card; falling back to the first legal one keeps the game moving.
  let chosen = cardId !== undefined && legalSet.has(cardId) ? cardId : legal[0];
  // 9bm.B.3 (4.1.0): a styled computer's play style may change the card (the style layer; it returns a legal card).
  if (persona.play && legal.length > 1 && chosen !== undefined) {
    chosen = styleCard(seen, m, playStyle(persona.play), chosen, legalSet, ctx.risk ?? 0, rng);
  }
  // 9bn.B (4.1.0): the known-slap guard, after the style layer, Normal and Hard only; leads only; standard cards only.
  if (persona.level !== 'easy' && v.ledSuit === null && chosen !== undefined) chosen = slapGuard(seen, m, chosen, legalSet, ctx.deals);
  // 9bt.B (4.5.0): the card rules after the guard (Normal and Hard, every style).
  if (persona.level !== 'easy' && chosen !== undefined) chosen = cardRules(seen, m, chosen, legalSet, ctx.deals);
  const action: SessionAction | null = chosen === undefined ? null : { type: 'playCard', by: seen.me, cardId: chosen };
  return { action, effort: cardEffort(persona, ctx), stakes: cardStakes(seen, m, v.ledSuit === null) };
}

/**
 * 9bb (testbed only, does not change any choice): why the last card decision was a Like people lead, read by
 * testbed/ai_arena.ts through takeLeadTag() right after the decision. Cleared at the start of each card decision.
 */
export interface LeadTag { readonly cardId: string; readonly kind: 'attack' | 'middle' }
let lastLeadTag: LeadTag | null = null;
export function takeLeadTag(): LeadTag | null {
  const t = lastLeadTag;
  lastLeadTag = null;
  return t;
}

/**
 * 3.5.0 (9at.4 step 2): how much a card choice weighs, 0 to 1. Hard: 1 − min(1, gap / 0.3), so a clear best card is quick.
 * Normal: 0.8 when the risk it judged is a real judgement (0.15 to 0.6), else 0.3. No judgement: 0.3.
 */
function cardEffort(persona: Persona, ctx: CardContext): number {
  if (persona.level === 'hard') return ctx.gap === null ? 0.3 : 1 - Math.min(1, ctx.gap / 0.3);
  if (ctx.risk === null) return 0.3;
  return ctx.risk > 0.15 && ctx.risk < 0.6 ? 0.8 : 0.3;
}

/** 3.5.0: my last card, the final two, or a lead into a suit someone is known to be out of (every suit I hold). */
function cardStakes(seen: AiSeen, m: Memory, leading: boolean): boolean {
  const hand = seen.view.myHand;
  if (hand.length === 1) return true;
  if (seen.view.players.filter((p) => p.cardCount > 0).length === 2) return true;
  if (!leading) return false;
  const suits = [...new Set(hand.filter(isStandard).map((c) => c.suit))];
  return suits.length > 0 && suits.every((s) => knownSlap(m, seen, s));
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
    return { suit, cards, risk: chance * w.risk, chance, unknown: unknownOfSuit(m, seen, suit), len: cards.length };
  });
  options.sort((a, b) => a.risk - b.risk || b.unknown - a.unknown || b.len - a.len);
  let best = options[0];
  if (!best) return jokerId;
  if (jokerId && options.every((o) => o.risk > 0.7)) return jokerId;
  // 9az.2 item 3 (Like people): with 3+ cards and every lead risky, play the joker now as the escape.
  const people = isPeoplePlay(persona.style, persona.level);
  if (people && jokerId && jokerEscapes(hand.length, options.map((o) => o.chance))) return jokerId;
  // 9bb.C (Like people): before the normal lead, attack a suit someone still holding cards is known to be missing.
  // 9bf.C item 4 (3.9.0): Classic also attacks, but only its rival, only with grudge 3 or more, at chance 0.15.
  if (people || (ctx.rival !== null && ctx.rivalGrudge >= 3)) {
    const attack = attackLead(seen, m, persona, options, ctx, !people);
    if (attack !== undefined) {
      lastLeadTag = { cardId: attack, kind: 'attack' };
      return attack;
    }
  }
  // 3.5.0 (9at.4 step 1): Normal, between suits that are about equally safe, leads the suit the rival holds high in.
  if (persona.level === 'normal' && ctx.rival !== null && ctx.deals && !people) {
    const rival = ctx.rival;
    const close = options.filter((o) => o.risk <= best!.risk + ctx.rivalMargin);
    if (close.length > 1) {
      const hurt = (o: { suit: Suit }): number => pHigherW(ctx.deals!, rival, o.suit, GRUDGE_TUNING.highAbove);
      const pick = close.reduce((a, b) => (hurt(b) > hurt(a) + 1e-9 ? b : a));
      if (hurt(pick) > 0) best = pick;
    }
  }
  // 9az.2 item 2 (Like people, Normal): between close suits, hurt the rival and the player with the fewest cards.
  if (people && persona.level === 'normal' && ctx.deals) {
    const rival = ctx.rival;
    const leader = fewestCardsOther(seen);
    const close = options.filter((o) => o.risk <= best!.risk + ctx.rivalMargin);
    if (close.length > 1) {
      const hurt = (o: { suit: Suit }): number =>
        (rival !== null ? pHigherW(ctx.deals!, rival, o.suit, GRUDGE_TUNING.highAbove) : 0) +
        (leader !== null && leader !== rival ? PEOPLE_TUNING.leaderWeight * pHigherW(ctx.deals!, leader, o.suit, GRUDGE_TUNING.highAbove) : 0);
      const pick = close.reduce((a, b) => (hurt(b) > hurt(a) + 1e-9 ? b : a));
      if (hurt(pick) > 0) best = pick;
    }
  }
  // 9az.2 item 4 (Like people): Bold leads its highest card while the lead risk is low.
  if (people && boldLeadsHigh(persona.personality, best.risk)) {
    ctx.risk = best.risk;
    return best.cards[0]?.id;
  }
  // 9az.2 item 1 (Like people): with a safe suit of 3+ cards, sometimes lead from the middle (hides what I hold).
  if (people && leadsFromMiddle(persona.personality, best.risk, best.cards.length, ctx.rng(), m.trickCount + 1)) {
    ctx.risk = best.risk;
    const middle = best.cards[Math.floor(best.cards.length / 2)]?.id;
    if (middle !== undefined) lastLeadTag = { cardId: middle, kind: 'middle' };
    return middle;
  }
  ctx.risk = best.risk;
  // Low risk: lead my highest card of the suit. Otherwise my lowest.
  return best.risk < 0.15 ? best.cards[0]?.id : lowestOf(best.cards)?.id;
}

/**
 * 9bb.C (Like people, Normal and Hard): lead my lowest card of a suit that a player still holding cards (Z) is known to
 * be missing, when someone who plays after me and before Z is likely to hold a higher card of that suit. Only from the
 * deals I can see (ctx.deals). Never in the last two, never with 3 cards or fewer, and never a joker (a standard card
 * is always chosen). Undefined when it does not apply or the chance does not come up.
 */
function attackLead(
  seen: AiSeen,
  m: Memory,
  persona: Persona,
  options: readonly { suit: Suit; cards: readonly StandardCard[] }[],
  ctx: CardContext,
  classic = false,
): string | undefined {
  const deals = ctx.deals;
  if (!deals || seen.view.myHand.length < PEOPLE_TUNING.attackMinCards) return undefined;
  if (seen.view.players.filter((p) => p.cardCount > 0).length < 3) return undefined;
  const myIdx = m.order.indexOf(m.me);
  if (myIdx < 0) return undefined;
  for (const o of options) {
    const low = lowestOf(o.cards);
    if (!low) continue;
    const z = activeOthers(m, seen).find((p) => pVoid(m, seen, p, o.suit) === 1);
    if (z === undefined) continue;
    // 9bf.C item 4 (3.9.0): the player who would be slapped is my rival.
    const atRival = ctx.rival !== null && z === ctx.rival;
    if (classic && !(atRival && ctx.rivalGrudge >= 3)) continue;
    // The players who play after me and before Z in this trick (Z itself is the one who would be slapped).
    const between: PlayerId[] = [];
    for (let step = 1; step < m.order.length; step++) {
      const p = m.order[(myIdx + step) % m.order.length] as PlayerId;
      if (p === z) break;
      if ((seen.view.players.find((x) => x.id === p)?.cardCount ?? 0) > 0) between.push(p);
    }
    const higher = between.some((p) => pHigherW(deals, p, o.suit, low.rank) >= PEOPLE_TUNING.attackHigherChance);
    // 9bc.B.4 (3.7.2): no higher card in this suit, so try the next suit (was `return undefined`).
    if (!higher) continue;
    // 9bf.C item 4: Like people's attack at the rival is more likely with grudge: chance x (1 + 0.5 × grudge), max 0.5.
    const chance = classic
      ? 0.15
      : atRival
        ? Math.min(0.5, attackLeadChance(persona.personality) * (1 + 0.5 * ctx.rivalGrudge))
        : attackLeadChance(persona.personality);
    return ctx.rng() < chance ? low.id : undefined;
  }
  return undefined;
}

/** 9az.2 item 2: the other player still holding cards with the fewest of them (public counts), or null. */
function fewestCardsOther(seen: AiSeen): PlayerId | null {
  const others = seen.view.players.filter((p) => p.id !== seen.me && p.cardCount > 0);
  if (others.length === 0) return null;
  return others.reduce((a, b) => (b.cardCount < a.cardCount ? b : a)).id;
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
  ctx.risk = d;
  const last = yetToPlay(m, seen).length === 0;
  // 3.6.0 (CODE.md 9ay.G): Normal flushes a card out when the next player is known to hold a higher card of the
  // suit and the player after is a known void. Hard's search already sees this (checked in the unit tests).
  if (persona.level === 'normal' && !last) {
    const flush = flushOutCard(seen, m, top, sameSuit);
    if (flush !== undefined) return flush;
  }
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

/**
 * 3.6.0 (CODE.md 9ay.G): the next player to play is known to hold a led-suit card above the top card, and the one
 * after is a known void in the suit: play my highest card still under their lowest known higher card, so they
 * must go over it and get slapped. If every card I hold is over it, play my lowest. Null when the spot does not apply.
 * Only public facts (known cards from pick-ups, void from slaps) and my own hand are read.
 */
export function flushOutCard(seen: AiSeen, m: Memory, top: number, sameSuit: readonly StandardCard[]): string | undefined {
  const led = seen.view.ledSuit;
  if (led === null || sameSuit.length === 0) return undefined;
  const after = yetToPlay(m, seen);
  const next = after[0];
  const following = after[1];
  if (next === undefined || following === undefined) return undefined;
  const higher = [...(m.known[next]?.values() ?? [])]
    .filter((c): c is StandardCard => isStandard(c) && c.suit === led && c.rank > top)
    .map((c) => c.rank);
  if (higher.length === 0) return undefined;
  const followingVoid = m.voids[following]?.has(led) === true || pVoid(m, seen, following, led) === 1;
  if (!followingVoid) return undefined;
  const cap = Math.min(...higher);
  return (sameSuit.find((c) => c.rank < cap) ?? lowestOf(sameSuit))?.id;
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

/**
 * 3.6.0 (CODE.md 9ay.D): Normal and Hard pick up the waste pile when they go out first in at least this share of
 * imagined rounds. `shift` is added to the bar for each personality (careful waits longer, reckless goes sooner).
 * Easy keeps the pile-size rule.
 */
export const FINAL_TWO_TUNING = {
  normalSamples: 30,
  hardSamples: 60,
  pickUp: { normal: 0.4, hard: 0.35 },
  shift: { careful: 0.05, reckless: -0.08, counter: 0, windup: 0, bold: -0.04, chancer: 0, quitter: 0.04 } as Record<Personality, number>,
};

/**
 * Final two, when I must pick up the waste pile or forfeit. With `m` (Normal and Hard, 9ay.D) the choice comes from
 * rollouts over imagined hands of the other player; without it, or for Easy, or when no deals can be imagined, the
 * old pile-size rule applies.
 */
export function chooseFinalTwo(seen: AiSeen, persona: Persona, rng: Rng, m?: Memory, trust: TrustMap = {}): SessionAction {
  if (m && persona.level !== 'easy') {
    const hard = persona.level === 'hard';
    const share = pickUpShare(seen, m, rng, hard ? FINAL_TWO_TUNING.hardSamples : FINAL_TWO_TUNING.normalSamples, trust);
    if (share !== null) {
      // 9bm.B.7 (4.1.0): the Wildcard (id folder)'s bar is 0.15 higher (it gives up more); 9bp.K.1: now forfeitExtra.
      const folderBar = persona.play !== undefined ? playStyle(persona.play).forfeitExtra : 0;
      const bar = (hard ? FINAL_TWO_TUNING.pickUp.hard : FINAL_TWO_TUNING.pickUp.normal) + FINAL_TWO_TUNING.shift[persona.personality] + folderBar;
      return share > bar ? { type: 'pickUpWastePile', by: seen.me } : { type: 'forfeit', by: seen.me };
    }
  }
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

/**
 * 3.6.0 (CODE.md 9ay.E, amended by the user 2026-11-26 "only truly lost"): the last two may forfeit at any time
 * (PROJECT.md 6, 12s). A forfeit is last place for sure, so it can only lose places: computers forfeit only a last
 * two that is lost for certain from public facts, the proof (see provenLost in lasttwo.ts, 3.7.2). Checked between tricks only (after a
 * trick or a slap). Normal and Hard: on the lock, with chance `chance` (not every time). Easy never forfeits.
 * Rollouts are not used here: their simple rule plays high cards in the last two, so they lose rounds real play wins
 * (fair arena: Hard forfeited 61% of its last twos with "no win in 120 rollouts").
 */
export const LAST_TWO_TUNING = { chance: 0.7 };

export function chooseLastTwoForfeit(seen: AiSeen, m: Memory, persona: Persona, rng: Rng): SessionAction | null {
  if (persona.level === 'easy') return null;
  const s = seen.session.play;
  if (!s || s.over || s.pendingFinalTwo !== null || !canForfeit(s, seen.me)) return null;
  // 9ay.E: checked after each trick (and slap) only, so between tricks, not at every move.
  if (!betweenTricks(s)) return null;
  // 9az.2 item 4 (Like people): a quick quitter gives up a locked last two more often (capped at certain).
  // 9bm.B.7 (4.1.0): the Wildcard (id folder) always gives up a proven-lost last two.
  const folder = persona.play !== undefined && playStyle(persona.play).forfeitExtra > 0;
  const chance = folder
    ? 1
    : isPeoplePlay(persona.style, persona.level) && persona.personality === 'quitter'
      ? Math.min(1, LAST_TWO_TUNING.chance * PEOPLE_TUNING.quitterChanceMult)
      : LAST_TWO_TUNING.chance;
  // 9bc.C (3.7.2): only a last two that is proven lost (lasttwo.ts), not the void check.
  return provenLost(seen, m) && rng() < chance ? { type: 'forfeit', by: seen.me } : null;
}

/** 9ay.E (a): I lead, hold no joker, and the other player is known to be void in every suit I hold. Public facts only. */
export function lockedLastTwo(seen: AiSeen, m: Memory): boolean {
  const s = seen.session.play;
  if (!s || s.turn !== seen.me || !betweenTricks(s)) return false;
  const opp = s.order.find((p) => p !== seen.me && !s.finished.includes(p));
  if (opp === undefined) return false;
  const hand = s.hands[seen.me] ?? [];
  if (hand.length === 0 || hand.some(isJoker)) return false;
  const suits = [...new Set(hand.filter(isStandard).map((c) => c.suit))];
  return suits.every((suit) => m.voids[opp]?.has(suit) || pVoid(m, seen, opp, suit) === 1);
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
  if (vote.kind === 'reshuffle' && persona.play) {
    // 9bm.B.6 (4.1.0): a styled computer's Deal again line replaces the other rules for its seat.
    const handN = v.myHand.length;
    yes = styleVoteYes(playStyle(persona.play), dangerAverage(handN), dangerTop(handN), handDanger(v.myHand));
  } else if (vote.kind === 'reshuffle') {
    // 9ap.D item 2 (2.38.2): yes for a worse-than-average hand (was above 0.35 × the bar, which nearly never passed).
    // 9bg.A (3.10.0): by the cards only. Like people: a hand below average (handDanger) says yes too; no random roll.
    yes = handBadness(v.myHand) > 0;
    if (!yes && persona.style === 'people' && handDanger(v.myHand) > dangerAverage(v.myHand.length)) yes = true;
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
  if (persona.play) {
    // 9bm.B.6 (4.1.0): the call line for a styled computer (no random roll).
    const n = seen.view.myHand.length;
    return styleCallOk(playStyle(persona.play), dangerAverage(n), dangerTop(n), handDanger(seen.view.myHand))
      ? { type: 'callVote', by: seen.me, kind: 'reshuffle' }
      : null;
  }
  const w = PERSONALITY_WEIGHTS[persona.personality];
  // 9ap.D item 1 (2.38.2): a rubbish hand calls (was above 0.5 × the bar, about 1 deal in 1,000). Easy also needs a coin toss.
  if (handBadness(seen.view.myHand) > 0.25 * w.reshuffleBar) {
    if (persona.level === 'easy' && rng() >= 0.5) return null;
    return { type: 'callVote', by: seen.me, kind: 'reshuffle' };
  }
  // 9bg.A (3.10.0): Like people, a weak hand (top quarter of deals) always calls. No random roll.
  if (persona.style === 'people' && handDanger(seen.view.myHand) > dangerTop(seen.view.myHand.length)) {
    return { type: 'callVote', by: seen.me, kind: 'reshuffle' };
  }
  return null;
}

/**
 * Mirrors session.ts peeksOn (watching is for games with exactly one person, or the network wait-for-all
 * setting). The AI may not import the session logic (tests/ai/imports.test.ts), so the rule is copied here.
 */
function watchingOn(s: Session): boolean {
  if (s.waitForAll) return true;
  const persons = s.players.filter((p) => !p.computer).length;
  return s.players.length > persons && persons === 1;
}

/**
 * 9bg.C (3.10.0, Like people, every level): a computer that is out asks to watch one player still holding
 * cards: its rival if that player is still in, otherwise the one with the fewest cards. One ask per player
 * each round. Its view of a watched hand is only the redacted copy, and no decision reads it.
 */
export function chooseWatch(seen: AiSeen, m: Memory, persona: Persona, grudges: GrudgeMap = {}): SessionAction | null {
  const s = seen.session;
  const me = seen.me;
  if (persona.style !== 'people' || seen.view.phase !== 'playing' || !s.play) return null;
  if (seen.view.myHand.length > 0 || !watchingOn(s) || s.peeks.some((p) => p.viewer === me)) return null;
  // During play the hands are in play.hands (session.ts handOf); counts are all the AI sees of other hands.
  const count = (id: PlayerId): number => (s.play?.hands[id] ?? s.hands[id])?.length ?? 0;
  const holders = s.players.map((p) => p.id).filter((id) => id !== me && count(id) > 0);
  if (holders.length < 2) return null;
  // 9bm.B.8 (4.1.0): a styled computer asks to watch in only some rounds (a fixed hash of me and the round).
  if (persona.play && watchRoll(me, m.round) >= playStyle(persona.play).watchChance) return null;
  const open = holders.filter((id) => !m.watchAsked.includes(id));
  if (open.length === 0) return null;
  const rival = rivalOf(grudges, m.order);
  let target: PlayerId | undefined = rival && open.includes(rival) ? rival : undefined;
  if (!target) {
    target = open.reduce((best, id) => (count(id) < count(best) ? id : best));
  }
  return { type: 'requestPeek', by: me, target };
}

/**
 * 9bg.C (3.10.0): a computer's watch ends after 3 to 6 tricks. From the minimum, each decision is a coin toss
 * to stop; at the maximum it always stops. (A watch that ends by going out is tidied by the session.)
 */
export function chooseWatchStop(seen: AiSeen, m: Memory, rng: Rng): SessionAction | null {
  const peek = seen.session.peeks.find((p) => p.viewer === seen.me);
  if (!peek || !peek.showing || m.watchStart < 0) return null;
  const tricks = m.trickCount - m.watchStart;
  if (tricks < PEOPLE_TUNING.watchTricksMin) return null;
  if (tricks >= PEOPLE_TUNING.watchTricksMax || rng() < 0.5) return { type: 'stopPeek', by: seen.me, other: peek.target };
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
export const REFUSE_RATE: Record<Personality, number> = { windup: 0.7, reckless: 0.5, counter: 0.4, careful: 0.25, bold: 0.6, chancer: 0.4, quitter: 0.4 };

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
  /** 3.6.0 (CODE.md 9ay.H): the trick the asks may start at is drawn per round from this range (inclusive). */
  gateFrom: 6,
  gateTo: 14,
  /** 3.6.0 (9ay.H): added to the gain when the target has 1 or 2 cards (taking them gives me the lead). */
  leadBonus: 0.2,
};

/**
 * 3.6.0 (CODE.md 9ay.H): the trick from which this computer may ask for cards this round. Drawn from a seed made
 * of my id and the round number, so it is the same for the whole round and reveals nothing hidden.
 */
export function takeGateTrick(me: PlayerId, round: number, level: Level = 'normal'): number {
  // Easy keeps its old gate (trick 6), so its golden decisions do not change (9ay.H, "Easy golden unchanged").
  if (level === 'easy') return TAKE_TUNING.gateFrom;
  let seed = round * 1000003;
  for (const ch of me) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  const span = TAKE_TUNING.gateTo - TAKE_TUNING.gateFrom + 1;
  return TAKE_TUNING.gateFrom + Math.floor(seededRng(seed)() * span);
}

/**
 * Answer a take-cards request waiting for me (9an.2 item 7). Computer players agree, except now and then
 * they refuse a person who keeps slapping them, to annoy them: never for a computer asker.
 */
export function chooseTakeAnswer(
  seen: AiSeen,
  m: Memory,
  persona: Persona,
  rng: Rng,
  trust: TrustMap = {},
  grudges: GrudgeMap = {},
): SessionAction | null {
  const askers = seen.session.takeRequests.filter((r) => r.target === seen.me && !r.agreed).map((r) => r.requester);
  const requester = seen.session.order.find((p) => askers.includes(p));
  if (!requester) return null;
  const asker = seen.session.players.find((p) => p.id === requester);
  const askerIsPerson = !!asker && !asker.computer;
  const myCards = seen.view.players.find((p) => p.id === seen.me)?.cardCount ?? 0;
  const yes: SessionAction = { type: 'answerTake', by: seen.me, requester, accept: true };
  if (persona.level === 'easy') {
    // Easy keeps the 9an.2 rule: refuse a person who has slapped me twice, while I still hold 3 cards.
    if (askerIsPerson && (m.iSlapped[requester] ?? 0) >= 2 && myCards >= 3) {
      const rate = REFUSE_RATE[persona.personality] * 0.5;
      if (rng() < rate) return { type: 'answerTake', by: seen.me, requester, accept: false };
    }
    return yes;
  }
  // 3.5.0 (9ay.F, replaces the 9an.2 rule for Normal and Hard): refuse only a person, only with a reason, and only
  // when refusing costs me nothing. Computers accept every computer's ask.
  if (!askerIsPerson) return yes;
  // 9az.2 item 4 (Like people): a Bold computer refuses a person it has slapped twice, while it holds 3+ cards.
  if (isPeoplePlay(persona.style, persona.level) && persona.personality === 'bold' && (m.iSlapped[requester] ?? 0) >= PEOPLE_TUNING.boldRefuseSlaps && myCards >= 3 && rng() < PEOPLE_TUNING.boldRefuseChance) {
    return { type: 'answerTake', by: seen.me, requester, accept: false };
  }
  if (!refuseHasReason(seen, m, requester, grudges)) return yes;
  if (!refuseCostsNothing(seen, m, persona, requester, rng, trust)) return yes;
  if (rng() < refuseChance(seen, persona, requester, grudges)) return { type: 'answerTake', by: seen.me, requester, accept: false };
  return yes;
}

/**
 * 9bf.C item 5 (3.9.0): the refusal chance. With a grudge against the asker it is at least 0.5 + 0.1 × grudge (max 0.8),
 * and while I am sore (mood, grudge.ts) it is 0.1 higher, never above 0.8.
 */
export function refuseChance(seen: AiSeen, persona: Persona, requester: PlayerId, grudges: GrudgeMap): number {
  const base = REFUSE_CHANCE[persona.personality];
  const grudge = grudges[requester] ?? 0;
  const sore = moodOf(seen.session, seen.me) === 'sore' ? 0.1 : 0;
  const withGrudge = grudge > 0 ? Math.max(base, 0.5 + 0.1 * grudge) : base;
  return Math.min(0.8, withGrudge + sore);
}

/** 9ay.F (3.5.0): a refusal chance by personality (Normal and Hard). Windup refuses most often, careful least. */
export const REFUSE_CHANCE: Record<Personality, number> = { windup: 0.8, reckless: 0.6, counter: 0.6, careful: 0.4, bold: 0.7, chancer: 0.5, quitter: 0.6 };

/** 9ay.F (3.5.0): Hard's refusal may cost at most `slack` search score over going out now; `samples` imagined deals. */
export const REFUSE_TUNING = { slack: 0.15, samples: 20 };

/** I sit right after the asker in seat order (the asker plays just before me). */
function sitsAfter(seen: AiSeen, requester: PlayerId): boolean {
  const order = seen.session.order;
  const n = order.length;
  return (order.indexOf(seen.me) - order.indexOf(requester) + n) % n === 1;
}

/** I hold no card of some suit that the asker is not known to be missing: I can keep slapping them on it. */
function canKeepSlapping(seen: AiSeen, m: Memory, requester: PlayerId): boolean {
  const std = seen.view.myHand.filter(isStandard);
  return SUITS.some((s) => !std.some((c) => c.suit === s) && !(m.voids[requester]?.has(s) ?? false));
}

/**
 * 9ay.F item 2 (3.5.0): a reason to refuse. The asker is my rival (grudge at least `rivalAt`); or I sit right after
 * them and can keep slapping them; or the asker is close to me in the game score (refusing keeps them stuck).
 */
function refuseHasReason(seen: AiSeen, m: Memory, requester: PlayerId, grudges: GrudgeMap): boolean {
  const grudge = grudges[requester] ?? 0;
  if (grudge >= GRUDGE_TUNING.rivalAt) return true;
  if (sitsAfter(seen, requester) && canKeepSlapping(seen, m, requester)) return true;
  const scores = seen.session.scores;
  return Math.abs((scores[seen.me] ?? 0) - (scores[requester] ?? 0)) <= 2;
}

/**
 * 9ay.F item 1 (3.5.0): refusing costs me nothing. Normal: I hold a joker and at most 2 cards, or 1 card that is the
 * highest left of its suit, or I can keep slapping them as they go before me. Hard: rollouts of "refuse and play on"
 * against "go out now" (their cards to the asker), refusing only when it is no worse than slack below. Hard also
 * never refuses in the Ultimate Round once three or fewer players hold cards (a conservative stand-in for losing the
 * Ultimate Winner; the rule is not modelled in full).
 */
function refuseCostsNothing(seen: AiSeen, m: Memory, persona: Persona, requester: PlayerId, rng: Rng, trust: TrustMap): boolean {
  if (persona.level === 'normal') {
    const hand = seen.view.myHand;
    const cards = seen.view.players.find((p) => p.id === seen.me)?.cardCount ?? 0;
    const hasJoker = hand.some(isJoker);
    const std = hand.filter(isStandard);
    const single = cards === 1 && std.length === 1 ? std[0] : undefined;
    const highestLeft = single !== undefined && !unknownPool(m, seen).some((c) => isStandard(c) && c.suit === single.suit && c.rank > single.rank);
    if (hasJoker && cards <= 2) return true;
    if (highestLeft) return true;
    return sitsAfter(seen, requester) && canKeepSlapping(seen, m, requester);
  }
  if (seen.view.ultimateRound && seen.view.players.filter((p) => p.cardCount > 0).length <= 3) return false;
  const play = seen.session.play;
  if (!play) return false;
  const deals = weightedDeals(m, seen, HARD_POOL, REFUSE_TUNING.samples, rng, trust);
  const pile = wastePileFrom(m);
  let refuseTotal = 0;
  let outTotal = 0;
  let n = 0;
  for (const deal of deals) {
    const start = imagine(play, deal, pile, seen.me);
    const refuse = scoreRound(start, seen.me, []);
    // Going out now: my cards go to the asker and I am finished.
    const out: PlayState = {
      ...start,
      hands: { ...start.hands, [seen.me]: [], [requester]: [...(start.hands[requester] ?? []), ...(start.hands[seen.me] ?? [])] },
      finished: [...start.finished.filter((p) => p !== seen.me), seen.me],
    };
    const now = scoreRound(out, seen.me, []);
    if (refuse === null || now === null) continue;
    refuseTotal += refuse;
    outTotal += now;
    n++;
  }
  if (n === 0) return false;
  return refuseTotal / n >= outTotal / n - REFUSE_TUNING.slack;
}

/**
 * 9an.3 item 7 (2.38): a person asks to watch my hand (I am out). Usually I agree (chance 0.75; windup 0.5).
 * Computer players never ask, so this is only ever answered for a person.
 */
export function choosePeekAnswer(seen: AiSeen, persona: Persona, rng: Rng, grudges: GrudgeMap = {}): SessionAction | null {
  const peek = seen.session.peeks.find((p) => p.target === seen.me && !p.showing);
  if (!peek) return null;
  // 9bm.B.8 (4.1.0): a styled computer agrees with its style's chance.
  if (persona.play) return { type: 'answerPeek', by: seen.me, viewer: peek.viewer, accept: rng() < playStyle(persona.play).agreeWatch };
  // 9az.2 item 6 (Like people, every level): agree to every watch request, except a rival, who is refused half the time.
  if (persona.style === 'people') {
    const rival = (grudges[peek.viewer] ?? 0) >= PEOPLE_TUNING.watchRivalGrudge;
    return { type: 'answerPeek', by: seen.me, viewer: peek.viewer, accept: !rival || rng() >= PEOPLE_TUNING.watchRefuse };
  }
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
    const raw = hard ? hardTakeGain(seen, m, play, deals, t.id) : normalTakeGain(mine, before, deals, t);
    if (raw === null) continue;
    // 3.6.0 (9ay.H): taking a 1 or 2 card hand gives me the lead as well.
    const gain = raw + (t.cardCount <= 2 ? TAKE_TUNING.leadBonus : 0);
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
export function chooseTakeAsk(seen: AiSeen, m: Memory, rng: Rng, persona?: Persona): SessionAction | null {
  const play = seen.session.play;
  if (!play || !betweenTricks(play)) return null;
  if (seen.view.turn !== seen.me) return null;
  // Hard may ask twice a round; Normal and Easy once.
  if (m.asks >= (m.level === 'hard' ? 2 : 1)) return null;
  if (seen.session.takeRequests.some((r) => !r.agreed || r.requester === seen.me)) return null;
  const holders = seen.view.players.filter((p) => p.cardCount > 0);
  if (holders.length < 3) return null;
  const mine = holders.find((p) => p.id === seen.me);
  if (!mine) return null;

  // 9be.B (3.8.1, CODE.md 9be): a computer trapped by the next player asks that player for their cards. Normal and
  // Hard only, both styles. It skips the trick gate, the stuck test, the gap between asks, the chance roll and
  // askForHelp. It does not ask again in the same between-tricks window (a refused ask would repeat at once).
  if (m.level !== 'easy' && m.lastAskTrick !== m.trickCount) {
    const trapper = lockedLead(m, seen);
    if (trapper !== null && takeAllowed(play, seen.me, trapper) === null) {
      return { type: 'requestTake', by: seen.me, target: trapper };
    }
  }

  if (m.trickCount < takeGateTrick(m.me, m.round, m.level)) return null;
  const others = holders.filter((p) => p.id !== seen.me);
  const avg = others.reduce((sum, p) => sum + p.cardCount, 0) / others.length;

  // Stuck test (all levels): three pick-ups, and slapped twice by someone or far behind (2 × average, 8+ cards).
  const slappedTwice = m.order.some((p) => (m.slappedMe[p] ?? 0) >= 2);
  // 9bb.B (Like people): the stuck test is the slapped-twice branch only, and the hand must be small (peopleAskReady).
  const peopleAsk = persona !== undefined && isPeoplePlay(persona.style, persona.level);
  // 9bm.B.5 (4.1.0): a styled computer asks for cards with its style's hand size.
  const style = persona?.play ? playStyle(persona.play) : undefined;
  const stuck = peopleAsk
    ? m.pickups >= 3 && slappedTwice && peopleAskReady(mine.cardCount, m.trickCount, takeGateTrick(m.me, m.round, m.level), style?.askMaxCards)
    : m.pickups >= 3 && (slappedTwice || (mine.cardCount >= 2 * avg && mine.cardCount >= 8));
  if (!stuck) return null;
  // Gap between asks: 5 tricks since the last ask, and after an earlier ask this round, 2 more pick-ups.
  if (m.trickCount - m.lastAskTrick < 5) return null;
  if (m.asks > 0 && m.pickupsSinceAsk < 2) return null;
  // Not every chance: when everything above passes, the computer asks with its chance for its level.
  // 9az.2 item 4 (Like people): a Chancer asks 1.5 times as often.
  const askChance = style
    ? Math.min(1, ASK_CHANCE[m.level] * ASK_CHANCE_MULT)
    : persona && isPeoplePlay(persona.style, persona.level) && persona.personality === 'chancer'
      ? Math.min(1, ASK_CHANCE[m.level] * PEOPLE_TUNING.askChanceMult)
      : ASK_CHANCE[m.level];
  if (rng() >= askChance) return null;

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
export function chooseDealer(seen: AiSeen, rng: Rng, grudges: GrudgeMap = {}): SessionAction {
  // 9bf.C item 3 (3.9.0): as round winner, usually make my rival (grudge at least rivalAt) deal.
  const rival = rivalOf(grudges, seen.session.order);
  if (rival !== null && rival !== seen.me && rng() < 0.7) return { type: 'chooseDealer', by: seen.me, dealer: rival };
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
