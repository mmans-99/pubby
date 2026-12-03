/**
 * Grudges (CODE.md 9at.4 step 1, 3.5.0). A computer player keeps a score against each player for what
 * they did to it: slaps that made it pick up, refusals of its take-cards asks, and takes of its cards when
 * it had few. The score comes from the whole game log, like trust (trust.ts), so it survives Carry on: the
 * driver replays the log (bots.ts) and caches the result by log length.
 *
 * Rules: +1 each time that player's slap made me pick up; +2 each time they refused my take-cards ask;
 * +0.5 each time they took my cards when I had at most 2 (the take carries no hand size, so "few" is
 * judged by the cards taken). At each new round every grudge fades to `fade` of its value.
 *
 * Fairness: the replay reads only public events (slaps, takes, refusals), so no hidden card feeds it.
 * The rival is the player with the highest grudge, if it is at least `rivalAt`.
 */

import type { PlayerId, Session, SessionEvent } from '../session/types.ts';

/** Grudge per player; a missing player counts as 0. */
export type GrudgeMap = Readonly<Partial<Record<PlayerId, number>>>;

/** 3.5.0 tuning: one place to change. `closeMargin` is how close two choices must be to count as close. */
export const GRUDGE_TUNING = {
  slap: 1,
  /** 9bf.C item 1 (3.9.0): a slap that makes me pick up this many cards or more counts `slapBig`. */
  bigPickup: 4,
  slapBig: 1.5,
  refuse: 2,
  takeMine: 0.5,
  /** A take of my cards counts only when I had this many cards or fewer (see the file comment). */
  fewCards: 2,
  /** 9bf.C item 1 (3.9.0): was 0.7; grudges last longer. */
  fade: 0.85,
  /** The rival is the highest grudge if it is at least this. */
  rivalAt: 2,
  /** Close choices: within this much of the best (search average for Hard, lead risk for Normal). */
  closeMargin: 0.05,
  /** "High" for a rival's holdings: a card above this rank in the suit. */
  highAbove: 10,
};

/** Grudges for the computer player `me`, replayed from the whole log. Public events only. */
export function grudgesFrom(events: readonly SessionEvent[], me: PlayerId, order: readonly PlayerId[]): Record<PlayerId, number> {
  const grudge: Record<PlayerId, number> = {};
  for (const p of order) grudge[p] = 0;
  const add = (p: PlayerId, n: number): void => {
    grudge[p] = (grudge[p] ?? 0) + n;
  };
  for (const e of events) {
    if (e.type === 'roundStarted') {
      for (const p of order) grudge[p] = (grudge[p] ?? 0) * GRUDGE_TUNING.fade;
    } else if (e.type === 'slapped' && e.slapped === me && e.slapper !== me) {
      add(e.slapper, e.cardsPickedUp >= GRUDGE_TUNING.bigPickup ? GRUDGE_TUNING.slapBig : GRUDGE_TUNING.slap);
    } else if (e.type === 'takeAnswered' && e.requester === me && e.target !== me && !e.accepted) {
      add(e.target, GRUDGE_TUNING.refuse);
    } else if (e.type === 'cardsTaken' && e.target === me && e.requester !== me && e.count <= GRUDGE_TUNING.fewCards) {
      add(e.requester, GRUDGE_TUNING.takeMine);
    }
  }
  return grudge;
}

/** The rival: the player with the highest grudge, if it is at least `rivalAt`. Ties go to the earlier seat. */
export function rivalOf(grudges: GrudgeMap, order: readonly PlayerId[]): PlayerId | null {
  let best: PlayerId | null = null;
  let bestValue = -Infinity;
  for (const p of order) {
    const g = grudges[p] ?? 0;
    if (g > bestValue) {
      best = p;
      bestValue = g;
    }
  }
  return best !== null && bestValue >= GRUDGE_TUNING.rivalAt ? best : null;
}

/**
 * 9bf.A (3.9.0): the mood a computer player shows in its lines. Public scores and the last round only; it never
 * changes votes or card play. Cocky: I won the last round, or I am first on points alone after 2 or more rounds.
 * Sore: I lost the last round, or I am last on points alone after 2 or more rounds. If both apply, the last round decides.
 */
export type Mood = 'cocky' | 'sore' | 'level';

export function moodOf(session: Session, me: PlayerId): Mood {
  if (session.previous?.winner === me) return 'cocky';
  if (session.previous?.loser === me) return 'sore';
  // Completed rounds (session.rounds): points count only after two or more.
  if (session.rounds.length < 2) return 'level';
  const mine = session.scores[me] ?? 0;
  const others = session.order.filter((p) => p !== me).map((p) => session.scores[p] ?? 0);
  if (others.length === 0) return 'level';
  if (others.every((o) => mine > o)) return 'cocky';
  if (others.every((o) => mine < o)) return 'sore';
  return 'level';
}
