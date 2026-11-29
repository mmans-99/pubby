/**
 * 9bc.C (3.7.2): "proven lost" for the last two. A computer forfeits a last two only when the round is lost
 * for certain from what it can see (PROJECT.md 6, 12s). Before 3.7.2 it used `lockedLastTwo` (a void check),
 * which forfeited rounds that were still winnable (recording 2026-11-28, log 256).
 *
 * Pure. It reads only public facts: my own hand, the public card counts, the cards seen played (memory),
 * and the rules. The other player's hand is never read: it is rebuilt from the cards I know are theirs plus the
 * cards I can place (`unknownPool`), which is their exact hand when that adds up to their card count.
 */

import type { Card } from '../rules/cards.ts';
import { betweenTricks, legalCards, playCard, type PlayState } from '../rules/play.ts';
import type { PlayerId } from '../session/types.ts';
import { unknownPool, type Memory } from './memory.ts';
import type { AiSeen } from './seen.ts';
import { imagine, wastePileFrom } from './search.ts';

/** Positions the exact search may visit before it gives up (then the answer is "not proven"). */
export const FINAL_TWO_PROOF = { nodeCap: 20000 };

class NodeCapHit extends Error {}

/**
 * True only when I am the last two, it is my lead between tricks, the other player's hand is known exactly
 * from public facts, and an exact search of every line shows I lose whatever either player plays (9bc.J, 3.7.2:
 * a line where the other player plays badly and I win means not proven). Anything else (a pool that is too big,
 * a pick-up or forfeit choice still to make, the node cap hit) is false: the computer plays on.
 */
export function provenLost(seen: AiSeen, m: Memory): boolean {
  const s = seen.session.play;
  if (!s || s.over || s.turn !== seen.me || !betweenTricks(s)) return false;
  // Public card counts decide who is still holding cards (never the hidden hands).
  const holders = seen.view.players.filter((p) => p.cardCount > 0 && !s.finished.includes(p.id));
  if (holders.length !== 2 || !holders.some((p) => p.id === seen.me)) return false;
  const oppView = holders.find((p) => p.id !== seen.me);
  if (!oppView) return false;
  const opp: PlayerId = oppView.id;
  // Their hand is the cards I know are theirs (slaps, pick-ups, takes) plus the unknown pool. Exact only when
  // that adds up to their public card count.
  const knownTheirs = [...(m.known[opp]?.values() ?? [])] as Card[];
  const pool = unknownPool(m, seen);
  const deal = [...knownTheirs, ...pool];
  if (deal.length === 0 || deal.length !== oppView.cardCount) return false;

  const start = imagine(s, { [opp]: deal }, wastePileFrom(m), seen.me);
  const memo = new Map<string, boolean>();
  let nodes = 0;

  const key = (st: PlayState): string => {
    const hands = st.order.map((p) => `${p}:${(st.hands[p] ?? []).map((c) => c.id).sort().join(',')}`).join('|');
    const plays = st.trick.plays.map((t) => `${t.player}=${t.card.id}`).join(',');
    const aside = Object.entries(st.asideJokers ?? {}).map(([p, cs]) => `${p}:${cs.map((c) => c.id).join(',')}`).join('|');
    return [hands, st.turn, st.trick.ledSuit, plays, st.trick.acted.join(','), st.finished.join(','), st.pendingFinalTwo, st.finalTwoPickUpUsed ? 1 : 0, aside].join('#');
  };

  // Is the round lost for me from here, whatever either player plays? My moves: I lose if every one of mine loses.
  // The other player's moves: I lose only if every one of theirs loses (so a line that wins for me is not a loss).
  // A pending pick-up or forfeit is never a loss.
  const lost = (st: PlayState): boolean => {
    if (st.over) return st.loser === seen.me;
    if (st.pendingFinalTwo !== null || st.turn === null) return false;
    const k = key(st);
    const known = memo.get(k);
    if (known !== undefined) return known;
    nodes++;
    if (nodes > FINAL_TWO_PROOF.nodeCap) throw new NodeCapHit();
    const turn = st.turn;
    const cards = legalCards(st, turn);
    let out: boolean;
    if (cards.length === 0) out = false;
    else if (turn === seen.me) out = cards.every((c) => lost(playCard(st, turn, c.id).state));
    else out = cards.every((c) => lost(playCard(st, turn, c.id).state));
    memo.set(k, out);
    return out;
  };

  try {
    return lost(start);
  } catch {
    // Node cap or an engine refusal: not proven, so play on.
    return false;
  }
}
