/**
 * Storage for AI-tuning recordings (CODE.md 9au.3, 3.2.3). IndexedDB, because localStorage is
 * too small. Every call is safe to fail: a broken store must never break a game.
 */
import type { Recording } from '../session/recording.ts';

const DB_NAME = 'pubby-recordings';
const STORE = 'games';
/** Keep the newest games, up to this many or this many bytes (9au.3). */
export const MAX_GAMES = 200;
export const MAX_BYTES = 20 * 1024 * 1024;

const SWITCH_KEY = 'pubby-record-games';
const SHARED_KEY = 'pubby-record-shared';
const PROTECTED_KEY = 'pubby-record-protected';

export interface StoredGame {
  id: string;
  savedAt: string;
  bytes: number;
  rec: Recording;
}

export interface RecordingSummary {
  count: number;
  bytes: number;
}

/** The switch, off by default. */
export function recordingSwitchOn(): boolean {
  try { return localStorage.getItem(SWITCH_KEY) === '1'; } catch { return false; }
}

export function setRecordingSwitch(on: boolean): void {
  try { localStorage.setItem(SWITCH_KEY, on ? '1' : '0'); } catch { /* storage blocked: stays as it was */ }
}

/** The last share (time and game count), for "Last shared" under the buttons. */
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

function run<T>(db: IDBDatabase, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch { resolve(null); }
  });
}

/** Saves one finished (or left) game, then drops the oldest over the limits. Never throws. */
export async function saveRecording(id: string, rec: Recording): Promise<boolean> {
  const db = await open();
  if (!db) return false;
  try {
    const bytes = JSON.stringify(rec).length;
    const row: StoredGame = { id, savedAt: rec.recordedAt, bytes, rec };
    const ok = await run(db, 'readwrite', (s) => s.put(row));
    if (ok === null) return false;
    await trim(db);
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('pubby-recordings-changed'));
    return true;
  } finally {
    db.close();
  }
}

async function trim(db: IDBDatabase): Promise<void> {
  const all = await listRaw(db);
  let games = all.sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
  let total = games.reduce((n, g) => n + g.bytes, 0);
  while (games.length > MAX_GAMES || total > MAX_BYTES) {
    const oldest = games[games.length - 1];
    if (!oldest) break;
    await run(db, 'readwrite', (s) => s.delete(oldest.id));
    total -= oldest.bytes;
    games = games.slice(0, -1);
  }
}

function listRaw(db: IDBDatabase): Promise<StoredGame[]> {
  return run(db, 'readonly', (s) => s.getAll() as IDBRequest<StoredGame[]>).then((r) => r ?? []);
}

/** Every stored game, newest first. */
export async function allRecordings(): Promise<StoredGame[]> {
  const db = await open();
  if (!db) return [];
  try {
    const rows = await listRaw(db);
    return rows.sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
  } finally {
    db.close();
  }
}

/** The count and total size, for the Past games row. */
export async function recordingSummary(): Promise<RecordingSummary> {
  const rows = await allRecordings();
  return { count: rows.length, bytes: rows.reduce((n, g) => n + g.bytes, 0) };
}

/** Deletes every stored game. */
export async function deleteRecordings(): Promise<void> {
  const db = await open();
  if (!db) return;
  try {
    await run(db, 'readwrite', (s) => s.clear());
  } finally {
    db.close();
  }
}
