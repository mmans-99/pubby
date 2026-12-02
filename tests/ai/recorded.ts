/**
 * 9bc.A (3.7.2): positions taken from a shared recording (testbed/recordings/*.json), so a computer decision
 * can be tested on a real table. Test helper only, never used by the app.
 *
 * A recording's log entries are turned back into public SessionEvents (cards from their ids), and the hands
 * come from handsAt (src/session/recording_replay.ts). Seat labels P1..Pn stand in for the player ids.
 */
import { readFileSync } from 'node:fs';
import type { PlayerId, SessionEvent } from '../../src/session/types.ts';
import type { Recording } from '../../src/session/recording.ts';
import { handsAt } from '../../src/session/recording_replay.ts';
import type { Card } from '../../src/rules/cards.ts';
import type { Level } from '../../src/ai/persona.ts';
import { card, position, standard, type Position } from './position.ts';

export interface SharedRecordings {
  format: number;
  games: Recording[];
}

export function loadRecordings(file: string): SharedRecordings {
  return JSON.parse(readFileSync(file, 'utf8')) as SharedRecordings;
}

/** A recorded log entry's event, with its card ids turned into cards where the event names one. */
function eventAt(rec: Recording, i: number): SessionEvent {
  const raw = (rec.log[i]?.entry as { event: Record<string, unknown> }).event;
  if (raw['type'] === 'cardPlayed') return { ...raw, card: standard(String(raw['card'])) } as unknown as SessionEvent;
  return raw as unknown as SessionEvent;
}

/**
 * The position for `seat` just before its decision at `logIndex` of game `gameIndex`: the hands, the waste
 * pile and the trick in progress as they were, with the public events of the round so far.
 */
export function positionFromRecording(
  rec: Recording,
  logIndex: number,
  seat: PlayerId,
  opts: { level?: Level; style?: 'classic' | 'people'; order?: PlayerId[] } = {},
): Position {
  const at = handsAt(rec, logIndex);
  const start = rec.log.findIndex((l) => (l.entry as { event: { type: string } }).event.type === 'gameStarted');
  const gameStarted = (rec.log[start]?.entry as { event: { players: PlayerId[] } }).event;
  // 9be.C (3.8.1): a game with random seats (CODE.md 9bd) draws its clockwise order at the start (seatsShuffled);
  // pass it as `order`. Without it the lobby order is used, as before.
  const order = opts.order ? opts.order.slice() : gameStarted.players.slice();

  const round = (rec.log[logIndex]?.entry as { round: number }).round;
  let roundStart = logIndex;
  while (roundStart > 0) {
    const ev = (rec.log[roundStart]?.entry as { event: { type: string; round?: number } }).event;
    if (ev.type === 'roundStarted' && ev.round === round) break;
    roundStart--;
  }
  const events: SessionEvent[] = [];
  for (let i = roundStart; i < logIndex; i++) events.push(eventAt(rec, i));
  const dealer = ((rec.log[roundStart]?.entry as { event: { dealer?: PlayerId } }).event.dealer ?? order[0]) as PlayerId;

  const hands: Record<PlayerId, Card[]> = {};
  for (const p of order) {
    const std = (at.hands[p] ?? []).map((id) => card(id));
    const jokers = Array.from({ length: at.jokers[p] ?? 0 }, (_, i) => card(`joker-${p}-${i}`));
    hands[p] = [...std, ...jokers];
  }
  const trick = at.trick.map((t) => ({ player: t.label as PlayerId, cardId: t.id }));
  const turn = seat;
  return position({
    order,
    me: seat,
    hands,
    leader: dealer,
    turn,
    plays: trick,
    events,
    waste: at.waste.map((id) => card(id)),
    jokers: rec.rules.jokerRuleEnabled,
    level: opts.level ?? 'normal',
    ...(opts.style === 'people' ? { style: 'people' as const } : {}),
  });
}
