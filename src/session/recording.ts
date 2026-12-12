/**
 * Recording games for AI tuning (CODE.md 9au.2, 3.2.3). Pure: no DOM, no storage.
 *
 * A recording is one JSON object per game. Every player id, profile name and session name
 * is replaced by P1..Pn (table order); typed message text is dropped. Only the phone that
 * runs the session writes a `full` recording (every hand); a joined phone writes a `seat`
 * recording (its own hand and the public log).
 */
import type { LogEntry, Session, SessionEvent, SessionPlayer } from './types.ts';

export const RECORDING_FORMAT = 1;
/** Shared files are split so each part stays under this many bytes. */
export const SHARE_PART_LIMIT = 10 * 1024 * 1024;
/** A game with fewer people than this is not recorded (single player against computers). */
export const MIN_PEOPLE = 2;

export type RecordingMode = 'online' | 'nearby' | 'local';
/** 9av.B: a snapshot only where the cards change in a way the log cannot show, plus the end of a round that still holds cards. */
export type HandsReason = 'dealt' | 'swapped' | 'reshuffled' | 'taken' | 'pickedUp' | 'roundEnd';

export interface RecordedSeat {
  seat: string;
  kind: 'person' | 'computer';
  level?: string;
  /** 9bc.D.4 (3.7.2): the computer-player style of this seat ('people' = Like people; Classic has none). */
  style?: string;
  /** 9bm.C.5 (4.1.0): the play style of a styled computer seat (playstyles.ts id). Format stays 1. */
  play?: string;
  /** 9bc.D.5 (3.7.2): anonymous tag of a person seat (the same friend has the same tag in every game). */
  tag?: string;
  me?: true;
}

export interface RecordedHands {
  at: number;
  /** 9av.B: how many log entries the recording holds when this snapshot is taken (its place in the log). */
  logAt: number;
  round: number;
  reason: HandsReason;
  hands: Record<string, string[]>;
  hidden?: Record<string, string[]>;
}

export interface RecordedLog {
  at: number;
  entry: unknown;
}

export interface Recording {
  format: typeof RECORDING_FORMAT;
  app: string;
  view: 'full' | 'seat';
  ended: boolean;
  mode: RecordingMode;
  recordedAt: string;
  seats: RecordedSeat[];
  rules: { jokerRuleEnabled: boolean; jokerTotal: number; target: number | null; dealMode: string };
  log: RecordedLog[];
  hands: RecordedHands[];
}

export interface RecordingState {
  view: 'full' | 'seat';
  mode: RecordingMode;
  app: string;
  recordedAt: string;
  startMs: number;
  /** Real player id (and each name) -> "P1".."Pn". */
  labels: Map<string, string>;
  seats: RecordedSeat[];
  rules: Recording['rules'];
  log: RecordedLog[];
  hands: RecordedHands[];
  /** How many session log entries have been taken so far. */
  seen: number;
  /** Trick count seen so far (a trickResolved event adds one). */
  tricksDone: number;
  /** The id of the recording phone's own player, if it has a seat. */
  me?: string;
}

export interface StartOptions {
  view: 'full' | 'seat';
  mode: RecordingMode;
  app: string;
  nowMs: number;
  me?: string;
  /** Computer level per player id (only the host knows these). */
  levels?: Record<string, string>;
  /** 9bc.D.4: computer style per player id ('people' for Like people). */
  styles?: Record<string, string>;
  /** 9bm.C.5 (4.1.0): play style per computer player id (styled games only). */
  plays?: Record<string, string>;
}

/** The people in a session: anyone not a computer seat. */
export function peopleCount(players: readonly SessionPlayer[]): number {
  return players.filter((p) => !p.computer).length;
}

/**
 * Starts a recording, or returns null when the game should not be recorded
 * (fewer than MIN_PEOPLE people at the table).
 */
export function startRecording(session: Session, opts: StartOptions): RecordingState | null {
  if (peopleCount(session.players) < MIN_PEOPLE) return null;
  const byId = new Map(session.players.map((p) => [p.id, p] as const));
  const order = session.order.length ? session.order : session.players.map((p) => p.id);
  const labels = new Map<string, string>();
  const seats: RecordedSeat[] = [];
  order.forEach((id, i) => {
    const p = byId.get(id);
    const label = `P${i + 1}`;
    labels.set(id, label);
    if (p) {
      // Names are never written: map them to the same label, so no name reaches the file.
      labels.set(p.profileName, label);
      labels.set(p.sessionName, label);
    }
    const seat: RecordedSeat = { seat: label, kind: p?.computer ? 'computer' : 'person' };
    const level = opts.levels?.[id];
    if (seat.kind === 'computer' && level) seat.level = level;
    const style = opts.styles?.[id];
    if (seat.kind === 'computer' && style) seat.style = style;
    const play = opts.plays?.[id];
    if (seat.kind === 'computer' && play) seat.play = play;
    if (seat.kind === 'person' && p?.tag) seat.tag = p.tag;
    if (opts.me === id) seat.me = true;
    seats.push(seat);
  });
  return {
    view: opts.view,
    mode: opts.mode,
    app: opts.app,
    recordedAt: new Date(opts.nowMs).toISOString(),
    startMs: opts.nowMs,
    labels,
    seats,
    rules: {
      jokerRuleEnabled: session.jokerRuleEnabled,
      jokerTotal: session.jokerTotal,
      target: session.target,
      dealMode: session.dealMode,
    },
    log: [],
    hands: [],
    seen: 0,
    tricksDone: 0,
    me: opts.me,
  };
}

const MESSAGE_KEYS = new Set(['text', 'message', 'voice', 'profileName', 'sessionName', 'name']);

/** Replaces player ids and names with labels, and drops message text, anywhere in a value. */
export function scrub(value: unknown, labels: ReadonlyMap<string, string>): unknown {
  if (typeof value === 'string') return labels.get(value) ?? value;
  if (Array.isArray(value)) return value.map((v) => scrub(v, labels));
  if (value && typeof value === 'object') {
    // 9av.B: a card (kind + id) is written as its id string only ("clubs-10", "joker-0").
    const card = value as { kind?: unknown; id?: unknown };
    if ((card.kind === 'standard' || card.kind === 'joker') && typeof card.id === 'string') return card.id;
    const out: Record<string, unknown> = {};
    const isMessage = typeof (value as { type?: unknown }).type === 'string'
      && /message|chat/i.test((value as { type: string }).type);
    for (const [k, v] of Object.entries(value)) {
      if (MESSAGE_KEYS.has(k) && (isMessage || typeof v === 'string')) {
        if (isMessage && k === 'text') out[k] = '[message]';
        continue;
      }
      // 9av.B: a round's ultimate flag is written only when it is true (round events carry it too).
      if (k === 'ultimate' && v === false) continue;
      out[labels.get(k) ?? k] = scrub(v, labels);
    }
    return out;
  }
  return value;
}

function labelHands(
  hands: Readonly<Record<string, readonly { readonly id: string }[]>>,
  labels: ReadonlyMap<string, string>,
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [id, cards] of Object.entries(hands)) {
    const label = labels.get(id);
    if (label) out[label] = cards.map((c) => c.id);
  }
  return out;
}

/** The reasons a batch of new log entries calls for a hands snapshot (9av.B: no per-trick snapshots). */
function reasonsIn(entries: readonly LogEntry[]): HandsReason[] {
  const out = new Set<HandsReason>();
  for (const { event } of entries) {
    const t = (event as SessionEvent).type;
    if (t === 'dealComplete') out.add('dealt');
    if (t === 'swapped') out.add('swapped');
    if (t === 'reshuffled') out.add('reshuffled');
    if (t === 'takeAnswered' || t === 'cardsTaken') out.add('taken');
    if (t === 'wastePilePickedUp') out.add('pickedUp');
    if (t === 'roundEnded') out.add('roundEnd');
  }
  return [...out];
}

/**
 * Takes the log entries the session has gained since the last call, and (full view only)
 * snapshots the hands when the events call for it. Mutates and returns `rec`.
 */
export function recordStep(rec: RecordingState, session: Session, nowMs: number): RecordingState {
  const fresh = session.log.slice(rec.seen);
  if (fresh.length === 0) return rec;
  const at = nowMs - rec.startMs;
  const reasons = rec.view === 'full' ? reasonsIn(fresh) : [];
  for (const entry of fresh) {
    rec.log.push({ at, entry: scrub(entry, rec.labels) });
    if (entry.event.type === 'trickResolved') rec.tricksDone += 1;
  }
  rec.seen = session.log.length;
  if (rec.view === 'full') {
    const held = Object.values(session.hands).reduce((n, cards) => n + cards.length, 0);
    for (const reason of reasons) {
      // A round end is kept only when cards are still held (the loser's), as 9av.B says.
      if (reason === 'roundEnd' && held === 0) continue;
      const snap: RecordedHands = {
        at,
        logAt: rec.log.length,
        round: session.round,
        reason,
        hands: labelHands(session.hands, rec.labels),
      };
      const hidden = session.hiddenDecks && Object.keys(session.hiddenDecks).length
        ? labelHands(session.hiddenDecks as unknown as Record<string, { id: string }[]>, rec.labels)
        : null;
      if (hidden && Object.keys(hidden).length) snap.hidden = hidden;
      rec.hands.push(snap);
    }
  }
  return rec;
}

/** Finishes a recording into the plain object that is stored and shared. */
export function finishRecording(rec: RecordingState, ended: boolean): Recording {
  return {
    format: RECORDING_FORMAT,
    app: rec.app,
    view: rec.view,
    ended,
    mode: rec.mode,
    recordedAt: rec.recordedAt,
    seats: rec.seats,
    rules: rec.rules,
    log: rec.log,
    hands: rec.hands,
  };
}

/** A stable id for storage: the recording time plus a random tail. */
export function newRecordingId(recordedAt: string, rand: () => number = Math.random): string {
  return `${recordedAt.replace(/[:.]/g, '-')}-${Math.floor(rand() * 36 ** 4).toString(36).padStart(4, '0')}`;
}

/**
 * Splits recordings into share files, each under SHARE_PART_LIMIT bytes. A single game
 * larger than the limit still gets its own part (never dropped).
 */
export function shareParts(games: readonly Recording[], limit = SHARE_PART_LIMIT): string[] {
  const parts: string[][] = [];
  let cur: string[] = [];
  let size = 0;
  const overhead = JSON.stringify({ format: RECORDING_FORMAT, games: [] }).length;
  for (const g of games) {
    const text = JSON.stringify(g);
    const add = text.length + 1;
    if (cur.length && size + add + overhead > limit) {
      parts.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(text);
    size += add;
  }
  if (cur.length || parts.length === 0) parts.push(cur);
  return parts.map((texts) => `{"format":${RECORDING_FORMAT},"games":[${texts.join(',')}]}`);
}
