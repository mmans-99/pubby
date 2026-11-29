/**
 * Replays a recording's log between its hands snapshots (CODE.md 9av.B, 3.2.4). Pure: used by
 * testbed/recordings_check.ts and the unit tests, never by the app.
 *
 * Starting from a snapshot at the start of a round (dealt, swapped or reshuffled), the card moves
 * in the log are applied one by one (plays, slaps, pick-ups, takes, discards). When the log reaches
 * the next snapshot, the replayed hands must equal that snapshot. A stretch that holds a random deal
 * or a swap (cards the log does not name) is not replayed: the next round start picks replay up
 * again. Jokers are not named in the log, so they are checked by count.
 */
import type { Recording, RecordedHands } from './recording.ts';

export interface ReplayReport {
  ok: boolean;
  /** The first mismatch, if any. */
  problem?: string;
  /** Stretches replayed and checked against a snapshot. */
  replayed: number;
  /** Stretches not replayed (a deal, a swap, a removed player), or that come after one. */
  skipped: number;
  rounds: number;
  tricks: number;
}

interface Hand { std: string[]; jokers: number }
type Hands = Record<string, Hand>;

/** Snapshots that start a round: no card has been played yet, so the waste pile is empty. */
const ROUND_START = new Set(['dealt', 'swapped', 'reshuffled']);
/** Log events that move cards in a way the log does not name, so the stretch is not replayed. */
const NOT_REPLAYABLE = new Set(['dealComplete', 'reshuffled', 'swapped', 'playerRemoved', 'roundStarted']);
// 9bd.B.6 (3.8.0): 'seatsShuffled' moves no cards, so it is not in NOT_REPLAYABLE; replay ignores it.

const isJoker = (id: string): boolean => id.startsWith('joker');

function fromSnapshot(s: RecordedHands): Hands {
  const out: Hands = {};
  for (const [label, ids] of Object.entries(s.hands)) {
    out[label] = {
      std: ids.filter((id) => !isJoker(id)),
      jokers: ids.filter(isJoker).length,
    };
  }
  return out;
}

function handOf(hands: Hands, label: string): Hand {
  let h = hands[label];
  if (!h) {
    h = { std: [], jokers: 0 };
    hands[label] = h;
  }
  return h;
}

function sameHands(a: Hands, b: Hands): string | null {
  const labels = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const label of labels) {
    const x = a[label] ?? { std: [], jokers: 0 };
    const y = b[label] ?? { std: [], jokers: 0 };
    const xs = [...x.std].sort().join(',');
    const ys = [...y.std].sort().join(',');
    if (xs !== ys) return `${label} holds [${xs}] but the snapshot says [${ys}]`;
    if (x.jokers !== y.jokers) return `${label} holds ${x.jokers} jokers but the snapshot says ${y.jokers}`;
  }
  return null;
}

/** Applies one log event to the replayed hands. Returns a problem, or null. */
function apply(
  event: { type: string; [k: string]: unknown },
  hands: Hands,
  trick: { label: string; id: string }[],
  waste: string[],
): { problem: string | null; resolved: boolean } {
  const cardId = (c: unknown): string => (typeof c === 'string' ? c : (c as { id: string }).id);
  switch (event.type) {
    case 'cardPlayed': {
      const label = String(event['player']);
      const id = cardId(event['card']);
      const hand = handOf(hands, label);
      const at = hand.std.indexOf(id);
      if (at < 0) return { problem: `${label} played ${id}, which is not in their hand`, resolved: false };
      hand.std.splice(at, 1);
      trick.push({ label, id });
      return { problem: null, resolved: false };
    }
    case 'jokerPlayed':
    case 'jokersDiscarded': {
      const label = String(event['player']);
      const n = event.type === 'jokerPlayed' ? 1 : Number(event['count']);
      const hand = handOf(hands, label);
      if (hand.jokers < n) return { problem: `${label} gives up ${n} joker(s) but holds ${hand.jokers}`, resolved: false };
      hand.jokers -= n;
      return { problem: null, resolved: false };
    }
    case 'slapped': {
      const slapped = String(event['slapped']);
      const picked = trick.map((t) => t.id);
      if (picked.length !== Number(event['cardsPickedUp'])) {
        return { problem: `slap picks up ${picked.length} cards but the log says ${event['cardsPickedUp']}`, resolved: false };
      }
      handOf(hands, slapped).std.push(...picked);
      trick.length = 0;
      return { problem: null, resolved: false };
    }
    case 'trickResolved':
      waste.push(...trick.map((t) => t.id));
      trick.length = 0;
      return { problem: null, resolved: true };
    case 'wastePilePickedUp': {
      const label = String(event['player']);
      const cards = [...waste, ...trick.map((t) => t.id)];
      if (cards.length !== Number(event['cards'])) {
        return { problem: `waste pile pick-up takes ${cards.length} cards but the log says ${event['cards']}`, resolved: false };
      }
      handOf(hands, label).std.push(...cards);
      waste.length = 0;
      trick.length = 0;
      return { problem: null, resolved: false };
    }
    case 'cardsTaken': {
      const requester = String(event['requester']);
      const target = String(event['target']);
      const from = handOf(hands, target);
      const moved = from.std.length + from.jokers;
      if (moved !== Number(event['count'])) {
        return { problem: `take moves ${moved} cards but the log says ${event['count']}`, resolved: false };
      }
      const to = handOf(hands, requester);
      to.std.push(...from.std);
      to.jokers += from.jokers;
      from.std = [];
      from.jokers = 0;
      return { problem: null, resolved: false };
    }
    default:
      return { problem: null, resolved: false };
  }
}

/** Replays one recording. A seat recording (no hands) has nothing to replay and passes. */
export function replayRecording(rec: Recording): ReplayReport {
  const report: ReplayReport = { ok: true, replayed: 0, skipped: 0, rounds: 0, tricks: 0 };
  const snaps = rec.hands;
  if (rec.view !== 'full' || snaps.length === 0) return report;
  report.rounds = new Set(rec.log.map((l) => (l.entry as { round: number }).round)).size;

  let hands: Hands = {};
  let trick: { label: string; id: string }[] = [];
  let waste: string[] = [];
  let replaying = false;

  for (let k = 0; k < snaps.length; k++) {
    const s = snaps[k] as RecordedHands;
    if (ROUND_START.has(s.reason)) {
      replaying = true;
      hands = fromSnapshot(s);
      trick = [];
      waste = [];
    }
    const next = snaps[k + 1];
    if (!next) break;
    if (!replaying) continue; // no start of a round to replay from: this stretch is skipped
    const entries = rec.log.slice(s.logAt, next.logAt).map((l) => (l.entry as { event: { type: string } }).event);
    if (next.round !== s.round || entries.some((e) => NOT_REPLAYABLE.has(e.type))) {
      replaying = false;
      report.skipped += 1;
      continue;
    }
    for (const e of entries) {
      const r = apply(e as { type: string }, hands, trick, waste);
      if (r.problem) return { ...report, ok: false, problem: `after the snapshot at log ${s.logAt} (round ${s.round}): ${r.problem}` };
      if (r.resolved) report.tricks += 1;
    }
    const diff = sameHands(hands, fromSnapshot(next));
    if (diff) {
      return { ...report, ok: false, problem: `at log ${next.logAt} (${next.reason}, round ${next.round}): ${diff}` };
    }
    report.replayed += 1;
  }
  return report;
}

/** What the table held just before one log entry (9bc.A, 3.7.2). Jokers are given by count only. */
export interface HandsAt {
  /** Standard card ids each seat holds. */
  readonly hands: Readonly<Record<string, readonly string[]>>;
  /** Jokers each seat holds (by count). */
  readonly jokers: Readonly<Record<string, number>>;
  /** Ids in the waste pile. */
  readonly waste: readonly string[];
  /** Cards already played to the trick in progress, in order. */
  readonly trick: readonly { label: string; id: string }[];
}

/**
 * The hands, waste pile and trick in progress just before `log[logIndex]` (state BEFORE that entry). Starts
 * from the latest round-start snapshot of the same round at or before that entry, then applies the log's card
 * moves, like replayRecording. Throws if the stretch cannot be replayed (a deal or a swap in between, or a
 * mismatch), so a bad position is never built silently.
 */
export function handsAt(rec: Recording, logIndex: number): HandsAt {
  const target = rec.log[logIndex];
  if (!target) throw new Error(`No log entry ${logIndex}`);
  const round = (target.entry as { round: number }).round;
  let start: RecordedHands | undefined;
  for (const s of rec.hands as RecordedHands[]) {
    if (ROUND_START.has(s.reason) && s.round === round && s.logAt <= logIndex && (!start || s.logAt > start.logAt)) start = s;
  }
  if (!start) throw new Error(`No round-start snapshot for round ${round} before log ${logIndex}`);
  const hands: Hands = fromSnapshot(start);
  const trick: { label: string; id: string }[] = [];
  const waste: string[] = [];
  for (let i = start.logAt; i < logIndex; i++) {
    const event = (rec.log[i]?.entry as { event: { type: string } }).event;
    if (NOT_REPLAYABLE.has(event.type)) throw new Error(`Log ${i} (${event.type}) cannot be replayed to log ${logIndex}`);
    const r = apply(event as { type: string }, hands, trick, waste);
    if (r.problem) throw new Error(`Log ${i}: ${r.problem}`);
  }
  const std: Record<string, string[]> = {};
  const jokers: Record<string, number> = {};
  for (const [label, h] of Object.entries(hands)) {
    std[label] = [...h.std];
    jokers[label] = h.jokers;
  }
  return { hands: std, jokers, waste: [...waste], trick: trick.map((t) => ({ ...t })) };
}
