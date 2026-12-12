/**
 * Storage for AI-tuning recordings (CODE.md 9au.3, 3.2.3; the 14-day bin is 9ax.3, 3.3.1).
 * IndexedDB, because localStorage is too small. Every call is safe to fail: a broken store must
 * never break a game.
 *
 * A deleted game is not removed at once: it gets a `deletedAt` time and stays in the bin for
 * 14 days, where Restore can bring it back. The rules (which games are live, what expires, what
 * the size cap drops) are pure functions below, so the tests check them without IndexedDB.
 */
import type { Recording } from '../session/recording.ts';

const DB_NAME = 'pubby-recordings';
const STORE = 'games';
/** Keep the newest games, up to this many or this many bytes (9au.3). */
export const MAX_GAMES = 200;
export const MAX_BYTES = 20 * 1024 * 1024;
/** Deleted games stay this many days before they are removed for real (9ax.3). */
export const BIN_DAYS = 14;
const BIN_MS = BIN_DAYS * 24 * 60 * 60 * 1000;

const SWITCH_KEY = 'pubby-record-games';
const SHARED_KEY = 'pubby-record-shared';
const PROTECTED_KEY = 'pubby-record-protected';

export interface StoredGame {
  id: string;
  savedAt: string;
  bytes: number;
  rec: Recording;
  /** When the game was deleted (9ax.3). Null or missing = live. Rows from 3.3.0 have no field. */
  deletedAt?: string | null;
}

export interface RecordingSummary {
  /** Live games only. */
  count: number;
  bytes: number;
  /** Games in the bin. */
  binned: number;
  /** When the first binned game is removed for real (ISO), or null when the bin is empty. */
  keepUntil: string | null;
}

// ---------------------------------------------------------------------------
// Pure rules (no storage, no clock: the caller passes the time)
// ---------------------------------------------------------------------------

/** A row with no `deletedAt` (3.3.0) is live. */
export function isLive(g: StoredGame): boolean {
  return !g.deletedAt;
}

export function liveGames(rows: readonly StoredGame[]): StoredGame[] {
  return rows.filter(isLive);
}

export function binnedGames(rows: readonly StoredGame[]): StoredGame[] {
  return rows.filter((g) => !isLive(g));
}

/** The time a binned game is removed for real: 14 days after it was deleted (ISO). */
export function keepUntilIso(deletedAt: string): string {
  return new Date(Date.parse(deletedAt) + BIN_MS).toISOString();
}

/** Ids of binned games that have been in the bin for 14 days or more at `nowMs`. */
export function expiredIds(rows: readonly StoredGame[], nowMs: number): string[] {
  return binnedGames(rows)
    .filter((g) => nowMs - Date.parse(g.deletedAt ?? '') >= BIN_MS)
    .map((g) => g.id);
}

/** Every live game marked deleted at `nowIso`. Binned games keep their own date. */
export function binRows(rows: readonly StoredGame[], nowIso: string): StoredGame[] {
  return rows.map((g) => (isLive(g) ? { ...g, deletedAt: nowIso } : g));
}

/** Every binned game brought back to live. Live games are untouched. */
export function restoreRows(rows: readonly StoredGame[]): StoredGame[] {
  return rows.map((g) => (isLive(g) ? g : { ...g, deletedAt: null }));
}

/**
 * Ids the size cap removes (MAX_GAMES games, MAX_BYTES bytes). Binned games go first, oldest
 * deletion first; then live games, oldest save first (9ax.3).
 */
export function overLimitIds(rows: readonly StoredGame[]): string[] {
  const binned = binnedGames(rows).sort((a, b) => ((a.deletedAt ?? '') < (b.deletedAt ?? '') ? -1 : 1));
  const live = liveGames(rows).sort((a, b) => (a.savedAt < b.savedAt ? -1 : 1));
  let count = rows.length;
  let total = rows.reduce((n, g) => n + g.bytes, 0);
  const drop: string[] = [];
  for (const g of [...binned, ...live]) {
    if (count <= MAX_GAMES && total <= MAX_BYTES) break;
    drop.push(g.id);
    count -= 1;
    total -= g.bytes;
  }
  return drop;
}

/** The count, size, bin count and keep-until date, from the rows. */
export function summarize(rows: readonly StoredGame[]): RecordingSummary {
  const live = liveGames(rows);
  const binned = binnedGames(rows);
  const earliest = binned.reduce<string | null>(
    (best, g) => (best === null || (g.deletedAt ?? '') < best ? (g.deletedAt ?? null) : best), null);
  return {
    count: live.length,
    bytes: live.reduce((n, g) => n + g.bytes, 0),
    binned: binned.length,
    keepUntil: earliest === null ? null : keepUntilIso(earliest),
  };
}

// ---------------------------------------------------------------------------
// The switch, the last share, the protection note (localStorage)
// ---------------------------------------------------------------------------

/** The switch, on by default (9bp.A, 4.2.0): only a phone where someone switched it off ('0') stays off. */
export function recordingSwitchOn(): boolean {
  try { return localStorage.getItem(SWITCH_KEY) !== '0'; } catch { return true; }
}

/**
 * 9bo.B (4.2.0): the "Recording is off" line shows only on the host's lobby, with two or more people, and only
 * when the switch is off. Never on guests' phones, never in single player.
 */
export function showRecordingOffLine(people: number, isHost: boolean, switchOn: boolean): boolean {
  return isHost && people >= 2 && !switchOn;
}

export function setRecordingSwitch(on: boolean): void {
  try { localStorage.setItem(SWITCH_KEY, on ? '1' : '0'); } catch { /* storage blocked: stays as it was */ }
}

/** The last save or share (time and game count), for "Last saved or shared" under the buttons. */
export function lastShared(): { at: string; count: number } | null {
  try {
    const raw = localStorage.getItem(SHARED_KEY);
    return raw ? (JSON.parse(raw) as { at: string; count: number }) : null;
  } catch { return null; }
}

export function setLastShared(count: number): void {
  try { localStorage.setItem(SHARED_KEY, JSON.stringify({ at: new Date().toISOString(), count })); } catch { /* ignore */ }
}

/** "Protected from automatic clean-up" (true), "Not protected: share often" (false), or unknown (null). */
export function protectedAnswer(): boolean | null {
  try {
    const v = localStorage.getItem(PROTECTED_KEY);
    return v === null ? null : v === '1';
  } catch { return null; }
}

/** Asks the browser once to keep this site's storage (9au.3). Records the answer for the switch note. */
export async function askProtection(): Promise<void> {
  try {
    const storage = navigator.storage;
    if (!storage || typeof storage.persist !== 'function') return;
    const granted = await storage.persist();
    try { localStorage.setItem(PROTECTED_KEY, granted ? '1' : '0'); } catch { /* ignore */ }
  } catch { /* the browser does not say: no note */ }
}

// ---------------------------------------------------------------------------
// IndexedDB
// ---------------------------------------------------------------------------

function open(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') { resolve(null); return; }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: 'id' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
}

/** One transaction: `fn` queues its requests; resolves true only when the whole transaction commits. */
function batch(db: IDBDatabase, fn: (s: IDBObjectStore) => void): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readwrite');
      fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch { resolve(false); }
  });
}

/** Every row, as stored. Rows without `deletedAt` read as live. */
function listRaw(db: IDBDatabase): Promise<StoredGame[]> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAll() as IDBRequest<StoredGame[]>;
      tx.oncomplete = () => resolve((req.result ?? []).map((g) => ({ ...g, deletedAt: g.deletedAt ?? null })));
      tx.onerror = () => resolve([]);
      tx.onabort = () => resolve([]);
    } catch { resolve([]); }
  });
}

/** Removes games that expired in the bin, then trims over the size cap. Never throws. */
async function tidy(db: IDBDatabase, nowMs: number): Promise<void> {
  const rows = await listRaw(db);
  const expired = expiredIds(rows, nowMs);
  const kept = rows.filter((g) => !expired.includes(g.id));
  const drop = [...expired, ...overLimitIds(kept)];
  if (drop.length === 0) return;
  await batch(db, (s) => { for (const id of drop) s.delete(id); });
}

/** Loads every row (tidied first), for the summary, share, save, delete and restore. */
async function loadAll(): Promise<StoredGame[]> {
  const db = await open();
  if (!db) return [];
  try {
    await tidy(db, Date.now());
    return await listRaw(db);
  } finally {
    db.close();
  }
}

function changed(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('pubby-recordings-changed'));
}

/** Saves one finished (or left) game, then tidies the store. Never throws. */
export async function saveRecording(id: string, rec: Recording): Promise<boolean> {
  const db = await open();
  if (!db) return false;
  try {
    const bytes = JSON.stringify(rec).length;
    const row: StoredGame = { id, savedAt: rec.recordedAt, bytes, rec, deletedAt: null };
    const ok = await batch(db, (s) => { s.put(row); });
    if (!ok) return false;
    await tidy(db, Date.now());
    changed();
    return true;
  } finally {
    db.close();
  }
}

/** Every live game, newest first (9ax: the share and save files use these only). */
export async function allRecordings(): Promise<StoredGame[]> {
  const rows = await loadAll();
  return liveGames(rows).sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
}

/** The counts, size and bin date, for the Past games row. */
export async function recordingSummary(): Promise<RecordingSummary> {
  return summarize(await loadAll());
}

/** Moves every live game to the bin (9ax.3). Returns how many moved. */
export async function binRecordings(): Promise<number> {
  const db = await open();
  if (!db) return 0;
  try {
    const rows = await listRaw(db);
    const live = liveGames(rows);
    if (live.length === 0) return 0;
    const updated = binRows(rows, new Date().toISOString());
    const ok = await batch(db, (s) => { for (const g of updated) if (!isLive(g) && live.some((l) => l.id === g.id)) s.put(g); });
    if (!ok) return 0;
    changed();
    return live.length;
  } finally {
    db.close();
  }
}

/** Brings every binned game back (9ax.3). Returns how many came back. */
export async function restoreRecordings(): Promise<number> {
  const db = await open();
  if (!db) return 0;
  try {
    const rows = await listRaw(db);
    const gone = binnedGames(rows);
    if (gone.length === 0) return 0;
    const updated = restoreRows(rows);
    const ok = await batch(db, (s) => { for (const g of updated) if (gone.some((b) => b.id === g.id)) s.put(g); });
    if (!ok) return 0;
    changed();
    return gone.length;
  } finally {
    db.close();
  }
}
