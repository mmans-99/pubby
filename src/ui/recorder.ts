/**
 * Records games for AI tuning (CODE.md 9au.3, 3.2.3). The phone keeps one recording in memory
 * while a game runs, and writes it to storage only when the game ends (or is left). Nothing
 * here reads the recording back during play, so the computer players never see it.
 */
import { finishRecording, newRecordingId, recordStep, startRecording, type RecordingMode, type RecordingState } from '../session/recording.ts';
import type { Session } from '../session/types.ts';
import { recordingSwitchOn, saveRecording } from './recordstore.ts';
import type { BotsInfo } from './storage.ts';
import { VERSION_FULL } from './version.ts';

let active: RecordingState | null = null;
/** How this game was joined: set by the lobby screens (Online or Nearby), 'local' otherwise. */
let mode: RecordingMode = 'local';

export function setRecordMode(m: RecordingMode): void {
  mode = m;
}

/**
 * Called after every change to the game on this phone. `view` says whether this phone runs the
 * session (full) or joined someone else's game (seat), and `me` is its own player id, if any.
 */
export function noteStep(
  session: Session,
  view: { seat: boolean; me?: string; net: boolean },
  nowMs: number = Date.now(),
  bots?: BotsInfo,
): void {
  try {
    // A new game has a shorter log than the one being recorded: the old one was left.
    if (active && session.log.length < active.seen) void finish(false);
    if (!active) {
      // A game that already ended is never recorded again (later updates to it are just repeats).
      if (session.ended || !recordingSwitchOn()) return;
      active = startRecording(session, {
        view: view.seat ? 'seat' : 'full',
        mode: view.net ? mode : 'local',
        app: VERSION_FULL,
        nowMs,
        me: view.me,
        // 9bc.D.4: each computer seat's level and style (the game's own bot settings).
        levels: bots ? Object.fromEntries(Object.entries(bots.seats).map(([id, b]) => [id, b.level])) : undefined,
        plays: bots ? Object.fromEntries(Object.entries(bots.seats).flatMap(([id, b]) => (b.play ? [[id, b.play]] : []))) : undefined,
        styles: bots ? Object.fromEntries(Object.entries(bots.seats).map(([id, b]) => [id, b.style ?? (bots.style === 'people' || bots.style === 'styles' ? 'people' : 'classic')])) : undefined,
      });
      if (!active) return;
    }
    recordStep(active, session, nowMs);
    if (session.ended) void finish(true);
  } catch {
    // Recording must never break a game.
    active = null;
  }
}

/** The game was left before it ended: keep it as unfinished. */
export function noteLeft(): void {
  if (active) void finish(false);
}

async function finish(ended: boolean): Promise<void> {
  if (!active) return;
  const rec = finishRecording(active, ended);
  active = null;
  try {
    await saveRecording(newRecordingId(rec.recordedAt), rec);
  } catch {
    // Storage is full or blocked: the game carries on, the recording is lost.
  }
}

/** For tests and the browser check: is a game being recorded right now? */
export function recordingNow(): boolean {
  return active !== null;
}
