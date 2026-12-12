/**
 * What one computer player remembers this round (CODE.md 9m.3). It is updated
 * only from public events, so it holds no more than a person at the table
 * would know. Easy forgets some of it after each trick; Normal and Hard don't.
 *
 * Two things the plan's table does not list, added so the bot can work out
 * who is still to play in a trick (eval.ts `yetToPlay`) and how often it has
 * asked for cards this round:
 *   - `leader`: the player who started the current trick (the first to act).
 *   - `asks`: take-cards requests this bot has made this round.
 */

import { isJoker, isStandard, SUITS, standardCards, type Card, type StandardCard, type Suit } from '../rules/cards.ts';
import type { Rng } from '../rules/rng.ts';
import type { PlayerId, Session, SessionEvent } from '../session/types.ts';
import type { AiSeen } from './seen.ts';
import type { Level } from './persona.ts';
import { slapRiskAfterPlay } from './eval.ts';

export interface TrickEntry {
  readonly player: PlayerId;
  readonly cardId: string;
  readonly card: StandardCard;
}

/**
 * 9at.2 step 1 (3.3.0): one standard card another player played this round, with the table as it was
 * just before it. Written only for Normal and Hard (and only when the bot has its view `seen`).
 */
export interface PlayNote {
  readonly player: PlayerId;
  readonly card: StandardCard;
  /** Trick number this round (0-based, the count of tricks resolved so far). */
  readonly trick: number;
  /** True when this card was the first standard card of the trick (a lead). */
  readonly lead: boolean;
  /** Plays before it in the trick. */
  readonly position: number;
  /** Highest rank of the led suit before it, 0 if none. */
  readonly topBefore: number;
  /** Chance that someone still to play after it cannot follow its suit (eval.ts slapRiskAfterPlay). */
  readonly slapRiskAfter: number;
  /** Nobody is left to act after it in this trick. */
  readonly lastToPlay: boolean;
  /** It followed the led suit (a lead always does). A slap off the suit says nothing about ranks. */
  readonly sameSuit: boolean;
  /** Order of the note in this round (see `resetSuit`). */
  readonly seq: number;
}

export interface Memory {
  readonly me: PlayerId;
  readonly level: Level;
  /** Players still in the game, clockwise. 9an.8 (2.38): a removed player leaves it. */
  order: readonly PlayerId[];
  round: number;
  /** Current trick so far (from cardPlayed). */
  trick: TrickEntry[];
  /** Suit of the led card, once a standard card has been played this trick. */
  ledSuit: Suit | null;
  /** First player to act in the current trick (see the file comment). */
  leader: PlayerId | null;
  /** Cards seen played this round and still remembered. */
  played: Map<string, Card>;
  /** Ids of seen cards that went to the waste pile. */
  waste: Set<string>;
  /** Cards known to be in a player's hand. */
  known: Record<PlayerId, Map<string, Card>>;
  /** Suits a player is known to have none of. */
  voids: Record<PlayerId, Set<Suit>>;
  /** Jokers gone from the game: played, or thrown away with the last normal card. */
  jokersPlayed: number;
  trickCount: number;
  /** Take-cards requests this bot has made this round. */
  asks: number;
  /** 9bm.B.2 (4.1.0): my hand size after the deal this round (0 before the deal). */
  startSize: number;
  /** 9an.2 (2.38): times a slap by that player made ME pick up the trick this round. */
  slappedMe: Record<PlayerId, number>;
  /** 9an.2 (2.38): times MY slap made that player pick up the trick this round. */
  iSlapped: Record<PlayerId, number>;
  /** 9an.2 (2.38): times I picked up a trick this round (a slap or the waste pile). */
  pickups: number;
  /** 9ap.C (2.38.2): the trick count when I last asked for cards this round (-99 at round start). */
  lastAskTrick: number;
  /** 9ap.C (2.38.2): pick-ups since my last ask (reset by the ask; only counts when I have asked before). */
  pickupsSinceAsk: number;
  /** 9bg.C (3.10.0): players I have asked to watch this round (a refusal is not asked again). Cleared at round start. */
  watchAsked: PlayerId[];
  /** 9bg.C (3.10.0): the trick count when my watch started, or -1 when I am not watching. */
  watchStart: number;
  /** 9at.2 (3.3.0): this round's play notes, Normal and Hard only (cleared at round start). */
  history: PlayNote[];
  /** 9at.2: counts every note and every reset, so their order is known. */
  seq: number;
  /**
   * 9at.2: for each player and suit, the seq of their last pick-up of that suit (or swap, or take). A note
   * before it no longer says anything about the hand they hold now (a hint ends, see read.ts).
   */
  resetSuit: Record<PlayerId, Partial<Record<Suit, number>>>;
  /** 9bc.B (3.7.2): players who have announced a missing suit this round. */
  declared: Set<PlayerId>;
  /** 9bc.B: the suit of every standard card each player has played this round (lead, follow or slap). */
  shownSuits: Record<PlayerId, Set<Suit>>;
  /** 9bc.B: suits that came into each player's hand this round (pick-ups, takes, swaps). */
  gotSuits: Record<PlayerId, Set<Suit>>;
  /** 9bc.B: players whose missing suit has already been worked out this round. */
  deduced: Set<PlayerId>;
  /**
   * 9bn.A (4.1.0): suits my own lead has got me slapped on this round (a slap on my lead, with me leading). Cleared
   * at round start. Read by slapGuard (moves.ts): a repeat lead into a known missing suit is not allowed.
   */
  slappedLeads: Set<Suit>;
  /**
   * 9bn.A (4.1.0): the suit of the card that slapped me most recently this round (the slapper's standard card in the
   * trick). Null when that card was a joker or I was not slapped. Cleared at round start.
   */
  lastSlapSuit: Suit | null;
}

function emptyRound(m: Memory): void {
  m.trick = [];
  m.ledSuit = null;
  m.leader = null;
  m.played = new Map();
  m.waste = new Set();
  m.jokersPlayed = 0;
  m.trickCount = 0;
  m.asks = 0;
  m.startSize = 0;
  m.pickups = 0;
  m.lastAskTrick = -99;
  m.pickupsSinceAsk = 0;
  m.watchAsked = [];
  m.watchStart = -1;
  m.slappedMe = {};
  m.iSlapped = {};
  m.history = [];
  m.resetSuit = {};
  m.declared = new Set();
  m.deduced = new Set();
  m.slappedLeads = new Set();
  m.lastSlapSuit = null;
  m.shownSuits = {};
  m.gotSuits = {};
  for (const p of m.order) {
    m.slappedMe[p] = 0;
    m.iSlapped[p] = 0;
    m.resetSuit[p] = {};
    m.shownSuits[p] = new Set();
    m.gotSuits[p] = new Set();
  }
  clearKnowledge(m);
}

function clearKnowledge(m: Memory): void {
  for (const p of m.order) {
    m.known[p] = new Map();
    m.voids[p] = new Set();
  }
}

export function newMemory(me: PlayerId, level: Level, order: readonly PlayerId[]): Memory {
  const m: Memory = {
    me,
    level,
    order: order.slice(),
    round: 0,
    trick: [],
    ledSuit: null,
    leader: null,
    played: new Map(),
    waste: new Set(),
    known: {},
    voids: {},
    jokersPlayed: 0,
    trickCount: 0,
    asks: 0,
    startSize: 0,
    pickups: 0,
    lastAskTrick: -99,
    pickupsSinceAsk: 0,
    watchAsked: [],
    watchStart: -1,
    slappedMe: {},
    iSlapped: {},
    history: [],
    seq: 0,
    resetSuit: {},
    declared: new Set(),
    shownSuits: {},
    gotSuits: {},
    deduced: new Set(),
    slappedLeads: new Set(),
    lastSlapSuit: null,
  };
  for (const p of order) {
    m.resetSuit[p] = {};
    m.shownSuits[p] = new Set();
    m.gotSuits[p] = new Set();
  }
  clearKnowledge(m);
  return m;
}

/**
 * 9bc.B (3.7.2): a player who announced a missing suit and has shown three different suits since has
 * no cards of the fourth. Only public events feed this (declaration and the cards played), never the
 * hidden hands. Easy does not do this (it learns voids from slaps only).
 */
function deduceVoids(m: Memory): void {
  if (m.level === 'easy') return;
  for (const p of m.declared) {
    if (m.deduced.has(p)) continue;
    const shown = m.shownSuits[p];
    if (!shown || shown.size < 3) continue;
    m.deduced.add(p);
    const missing = SUITS.find((s) => !shown.has(s));
    if (missing !== undefined && !m.gotSuits[p]?.has(missing)) m.voids[p]?.add(missing);
  }
}

/** 9at.2: this player's hints about these suits (all suits when `suits` is 'all') no longer hold. */
function dropHints(m: Memory, p: PlayerId, suits: readonly Suit[] | 'all'): void {
  const mark = ++m.seq;
  const table = m.resetSuit[p] ?? (m.resetSuit[p] = {});
  for (const suit of suits === 'all' ? SUITS : suits) table[suit] = mark;
}

/** Plays by each player later in the same batch (added back when a note takes a player's count). */
function laterPlays(events: readonly SessionEvent[], i: number): Map<PlayerId, number> {
  const out = new Map<PlayerId, number>();
  for (let j = i + 1; j < events.length; j++) {
    const e = events[j];
    if (e && (e.type === 'cardPlayed' || e.type === 'jokerPlayed')) out.set(e.player, (out.get(e.player) ?? 0) + 1);
  }
  return out;
}

/**
 * 9av.A: the note for a standard card another player is playing now, written before the card changes
 * memory. A player's count at that moment is the count now plus the plays by them later in the same batch
 * (slaps and pick-ups inside one batch are ignored: rare, and a note that is only slightly off).
 */
function noteFor(m: Memory, seen: AiSeen, e: { player: PlayerId; card: StandardCard }, events: readonly SessionEvent[], i: number): PlayNote {
  const later = laterPlays(events, i);
  const countOf = (p: PlayerId): number => (seen.view.players.find((x) => x.id === p)?.cardCount ?? 0) + (later.get(p) ?? 0);
  const suit = m.ledSuit ?? e.card.suit;
  const { risk, last } = slapRiskAfterPlay(m, seen, e.player, suit, countOf);
  return {
    player: e.player,
    card: e.card,
    trick: m.trickCount,
    lead: m.ledSuit === null,
    position: m.trick.length,
    topBefore: Math.max(0, ...m.trick.filter((t) => t.card.suit === m.ledSuit).map((t) => t.card.rank)),
    slapRiskAfter: risk,
    lastToPlay: last,
    sameSuit: e.card.suit === suit,
    seq: ++m.seq,
  };
}

/**
 * Take the public events in order. `rng` is only used by Easy's forgetting. `seen` (the bot's view) is
 * needed for the play history of Normal and Hard (9at.2); without it, or for Easy, no notes are written.
 */
export function remember(m: Memory, events: readonly SessionEvent[], rng: Rng, seen?: AiSeen): void {
  for (let i = 0; i < events.length; i++) {
    const e = events[i] as SessionEvent;
    switch (e.type) {
      case 'roundStarted':
        emptyRound(m);
        m.round = e.round;
        break;
      case 'seatsShuffled':
        // 9bd.B.5 (3.8.0): the new clockwise order (random seats). Turns and neighbours follow it.
        m.order = e.order.slice();
        break;
      case 'reshuffled':
        clearKnowledge(m);
        break;
      case 'dealComplete':
        // 9bm.B.2 (4.1.0): my hand size after the deal (the style layer's early and late phases use it).
        m.startSize = e.handSizes[m.me] ?? 0;
        break;
      case 'missingSuitDeclared':
        // The declaration is public (9bc.B): the player has none of one suit. It is not said which one.
        // Secret (PROJECT.md 5, 2026-11-13): the suit itself is never learned here.
        m.declared.add(e.player);
        deduceVoids(m);
        break;
      case 'swapped':
        m.known[e.player]?.clear();
        dropHints(m, e.player, 'all');
        // 9bc.B: a swap can bring in any suit.
        for (const suit of SUITS) m.gotSuits[e.player]?.add(suit);
        deduceVoids(m);
        break;
      case 'playerRemoved':
        // 9an.8 (H-g): a removed player leaves the turn order. What we knew about their hand is forgotten;
        // their cards stay in the unknown pool (a pool bigger than the slots is already normal).
        m.order = m.order.filter((p) => p !== e.player);
        m.known[e.player] = new Map();
        m.voids[e.player] = new Set();
        break;
      case 'cardPlayed': {
        // 9av.A: the note is written first, so it describes the table just before this card.
        if (seen && m.level !== 'easy' && e.player !== m.me) m.history.push(noteFor(m, seen, { player: e.player, card: e.card }, events, i));
        const before = m.ledSuit;
        if (m.leader === null) m.leader = e.player;
        m.trick.push({ player: e.player, cardId: e.card.id, card: e.card });
        m.played.set(e.card.id, e.card);
        m.known[e.player]?.delete(e.card.id);
        // Off-suit card: a slap, so this player has none of the led suit.
        if (before !== null && e.card.suit !== before) m.voids[e.player]?.add(before);
        if (before === null) m.ledSuit = e.card.suit;
        m.shownSuits[e.player]?.add(e.card.suit);
        deduceVoids(m);
        break;
      }
      case 'jokerPlayed':
        m.jokersPlayed++;
        if (m.leader === null) m.leader = e.player;
        break;
      case 'jokersDiscarded':
        // Thrown away with the last normal card: out of the game, like a played joker.
        m.jokersPlayed += e.count;
        break;
      case 'slapped': {
        // 9bn.A (4.1.0): read before the trick is cleared below. A slap on my own lead, and the suit that slapped me.
        if (e.slapped === m.me) {
          if (m.leader === m.me && m.ledSuit !== null) m.slappedLeads.add(m.ledSuit);
          const slapCard = m.trick.find((t) => t.player === e.slapper);
          m.lastSlapSuit = slapCard ? slapCard.card.suit : null;
        }
        // 9an.2: who slapped whom, from the public event only.
        if (e.slapped === m.me) {
          m.slappedMe[e.slapper] = (m.slappedMe[e.slapper] ?? 0) + 1;
          m.pickups++;
          m.pickupsSinceAsk++;
        }
        if (e.slapper === m.me) m.iSlapped[e.slapped] = (m.iSlapped[e.slapped] ?? 0) + 1;
        // The trick goes face up into the slapped player's hand.
        for (const t of m.trick) {
          m.known[e.slapped]?.set(t.cardId, t.card);
          m.voids[e.slapped]?.delete(t.card.suit);
          m.played.delete(t.cardId);
          m.gotSuits[e.slapped]?.add(t.card.suit);
        }
        dropHints(m, e.slapped, [...new Set(m.trick.map((t) => t.card.suit))]);
        m.trick = [];
        deduceVoids(m);
        break;
      }
      case 'trickResolved':
        if (m.trick.length > 0) for (const t of m.trick) m.waste.add(t.cardId);
        m.trick = [];
        m.ledSuit = null;
        m.leader = null;
        m.trickCount++;
        if (m.level === 'easy') forget(m, rng);
        break;
      case 'wastePilePickedUp': {
        if (e.player === m.me) {
          m.pickups++;
          m.pickupsSinceAsk++;
        }
        const suits = new Set<Suit>();
        for (const id of m.waste) {
          const card = m.played.get(id);
          if (!card) continue;
          m.known[e.player]?.set(id, card);
          m.played.delete(id);
          if (isStandard(card)) suits.add(card.suit);
        }
        m.waste.clear();
        for (const suit of suits) m.voids[e.player]?.delete(suit);
        for (const suit of suits) m.gotSuits[e.player]?.add(suit);
        dropHints(m, e.player, [...suits]);
        deduceVoids(m);
        break;
      }
      case 'cardsTaken': {
        // The requester takes the whole hand: what we knew about the target is now theirs.
        const target = m.known[e.target];
        const requester = m.known[e.requester];
        if (target && requester) {
          for (const [id, card] of target) requester.set(id, card);
          target.clear();
        }
        dropHints(m, e.requester, 'all');
        const rv = m.voids[e.requester];
        const tv = m.voids[e.target];
        if (rv && tv) for (const suit of [...rv]) if (!tv.has(suit)) rv.delete(suit);
        // 9bc.B: the requester takes the whole hand, so every suit comes to them.
        for (const suit of SUITS) m.gotSuits[e.requester]?.add(suit);
        deduceVoids(m);
        break;
      }
      case 'takeRequested':
        if (e.requester === m.me) {
          m.asks++;
          m.lastAskTrick = m.trickCount;
          m.pickupsSinceAsk = 0;
        }
        break;
      case 'peekRequested':
        // 9bg.C (3.10.0): my own watch: who I asked, and when it began. The watched hand itself is never read.
        if (e.viewer === m.me) {
          m.watchAsked.push(e.target);
          m.watchStart = m.trickCount;
        }
        break;
      case 'peekStopped':
        if (e.viewer === m.me) m.watchStart = -1;
        break;
      default:
        // Nothing to remember from the other events.
        break;
    }
  }
}

/** Easy only: after each trick, some of what it remembers is lost. */
function forget(m: Memory, rng: Rng): void {
  for (const id of [...m.played.keys()]) {
    if (rng() < 0.5) {
      m.played.delete(id);
      m.waste.delete(id);
    }
  }
  for (const p of m.order) {
    for (const id of [...(m.known[p]?.keys() ?? [])]) {
      if (rng() < 0.3) m.known[p]?.delete(id);
    }
    for (const suit of [...(m.voids[p] ?? [])]) {
      if (rng() < 0.15) m.voids[p]?.delete(suit);
    }
  }
}

/**
 * Rebuild the memory for the round in progress from the log (Carry on, when
 * a saved game is opened). Replays from the last roundStarted entry.
 */
export function rebuild(me: PlayerId, level: Level, s: Pick<Session, 'log' | 'order'>, rng: Rng, seen?: AiSeen): Memory {
  let start = 0;
  for (let i = s.log.length - 1; i >= 0; i--) {
    if (s.log[i]?.event.type === 'roundStarted') {
      start = i;
      break;
    }
  }
  const m = newMemory(me, level, s.order);
  remember(m, s.log.slice(start).map((entry) => entry.event), rng, seen);
  return m;
}

/**
 * Cards this bot cannot place: the full deck (52 cards plus the jokers in play)
 * minus its own hand, minus cards seen played, minus cards known to be in
 * someone's hand, minus jokers gone. Jokers are counted, not named.
 */
export function unknownPool(m: Memory, seen: AiSeen): Card[] {
  const out: Card[] = [];
  const excluded = new Set<string>(m.played.keys());
  for (const p of m.order) for (const id of m.known[p]?.keys() ?? []) excluded.add(id);
  const hand = seen.view.myHand;
  for (const c of hand) excluded.add(c.id);
  for (const c of standardCards()) if (!excluded.has(c.id)) out.push(c);

  const total = seen.session.jokerRuleEnabled ? seen.session.jokerTotal : 0;
  const myJokers = hand.filter(isJoker).length;
  const jokersLeft = Math.max(0, total - myJokers - m.jokersPlayed);
  for (let i = 0; i < jokersLeft; i++) out.push({ kind: 'joker', id: `unknown-joker-${i}` });
  return out;
}
