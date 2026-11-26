/**
 * Which players are busy right now (CODE.md 9ai.3, 2.36): a phone with a pop-up still
 * open. In a network game nobody plays and computer players don't move until every
 * busy phone has closed its pop-up. The table shows a flipping hourglass on them.
 * The lobby screens keep the set up to date (copied from the host's lobby); the table reads it.
 *
 * 3.6.1 (CODE.md 9ba.C): a phone that stays busy for more than BUSY_STUCK_MS stops holding
 * the game. The table still shows its hourglass, but the others carry on; when it closes its
 * pop-up it catches up calmly.
 */

/** 9ba.C.2: a phone busy for longer than this doesn't hold the game. */
export const BUSY_STUCK_MS = 8000;

let busy: ReadonlySet<string> = new Set();
/** 9ba.C.1: when each busy player became busy (ms since the epoch). Kept while they stay busy. */
const busySince = new Map<string, number>();
/** Players already reported as stuck (one warning per stuck spell). */
const warnedStuck = new Set<string>();
/** Timers that wake the game when a player has been busy for BUSY_STUCK_MS (9ba.C.3). */
const wakeTimers = new Map<string, unknown>();

/** This phone's own pop-up state, reported by the game screen after each draw. */
let mine = false;
const listeners: Array<(on: boolean) => void> = [];
const stuckListeners: Array<() => void> = [];

/** Sets the busy players (player ids like "p2"). `now` is for tests. */
export function setBusyPlayers(ids: Iterable<string>, now: number = Date.now()): void {
  const next = new Set(ids);
  for (const id of next) {
    if (!busySince.has(id)) {
      busySince.set(id, now);
      wakeLater(id);
    }
  }
  for (const id of [...busySince.keys()]) {
    if (!next.has(id)) {
      busySince.delete(id);
      warnedStuck.delete(id);
      const t = wakeTimers.get(id);
      if (t !== undefined) clearTimeout(t as ReturnType<typeof setTimeout>);
      wakeTimers.delete(id);
    }
  }
  busy = next;
}

/** 9ba.C.3: when the player has been busy for BUSY_STUCK_MS, tell the game to redraw (it may now move on). */
function wakeLater(id: string): void {
  const t = setTimeout(() => {
    wakeTimers.delete(id);
    if (!busy.has(id)) return;
    if (!warnedStuck.has(id)) {
      warnedStuck.add(id);
      console.warn(`Pubby: ${id} busy for 8 s; carrying on without them.`);
    }
    for (const f of stuckListeners) f();
  }, BUSY_STUCK_MS + 1);
  // Node (tests) must not wait for this timer; browsers ignore unref.
  (t as unknown as { unref?: () => void }).unref?.();
  wakeTimers.set(id, t);
}

/** The game registers to redraw when a busy player has been stuck for BUSY_STUCK_MS (9ba.C.3). */
export function onBusyStuck(f: () => void): void {
  stuckListeners.push(f);
}

/** 9an.5 (E-c): players the host is waiting on (set when it sends an update, not when the lobby redraws). */
let pending: ReadonlySet<string> = new Set();

/** The host sets the players it is waiting on, right after it sends an update. */
export function setPendingPlayers(ids: Iterable<string>): void {
  pending = new Set(ids);
}

/** Hourglass test: a busy player keeps its hourglass even when stuck (9ba.C.4). */
export function isBusyPlayer(id: string): boolean {
  return busy.has(id) || pending.has(id);
}

/**
 * True while any person's phone has a pop-up open, or the host is still waiting for one (network games).
 * 9ba.C.2: a phone busy for longer than BUSY_STUCK_MS doesn't count (the game goes on for everyone).
 */
export function anyoneBusy(now: number = Date.now()): boolean {
  if (pending.size > 0) return true;
  for (const id of busy) {
    const since = busySince.get(id);
    if (since === undefined || now - since <= BUSY_STUCK_MS) return true;
  }
  return false;
}

/** This phone's pop-up state as last reported (used to answer the host's ack, E-a). */
export function myBusyNow(): boolean {
  return mine;
}

/** The game screen reports this phone's pop-up state. Listeners hear only changes. */
export function reportMyBusy(on: boolean): void {
  if (on === mine) return;
  mine = on;
  for (const f of listeners) f(on);
}

/** The network layer hears when this phone starts or stops being busy. */
export function onMyBusyChange(f: (on: boolean) => void): void {
  listeners.push(f);
}
