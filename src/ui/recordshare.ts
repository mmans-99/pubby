/**
 * Sharing and saving AI recordings as .txt files (CODE.md 9ax.1 and 9ax.2, 3.3.1). No DOM here:
 * the share call is passed in, so the tests can stub it with Chromium's file rule.
 *
 * Why .txt: Chrome on Android only shares files whose extension is on its allowlist. .json is not
 * on it, so 3.3.0's share never opened a menu. The content is still the same JSON.
 */
import { shareParts, type Recording } from '../session/recording.ts';

/** "shared": the share menu opened and the player picked an app. "cancelled": the player closed it. "failed": no menu. */
export type ShareOutcome = 'shared' | 'cancelled' | 'failed';

/** The part of `navigator` that sharing uses, so tests can pass a stub. */
export interface ShareApi {
  canShare?: (data: { files: File[] }) => boolean;
  share?: (data: { files: File[]; title: string }) => Promise<void>;
}

export const RECORDING_MIME = 'text/plain';
export const RECORDING_TITLE = 'Pubby AI recordings';

/** pubby-recordings-2026-11-23.txt, or -part1.txt, -part2.txt … when the games are split. */
export function recordingFileNames(day: string, parts: number): string[] {
  if (parts <= 1) return [`pubby-recordings-${day}.txt`];
  return Array.from({ length: parts }, (_, i) => `pubby-recordings-${day}-part${i + 1}.txt`);
}

/** The files for the games: one per part, each under the share size limit. */
export function recordingFiles(games: readonly Recording[], day: string): File[] {
  const texts = shareParts(games);
  const names = recordingFileNames(day, texts.length);
  return texts.map((t, i) => new File([t], names[i] ?? `pubby-recordings-${day}.txt`, { type: RECORDING_MIME }));
}

/** Today's date as YYYY-MM-DD, for the file name. */
export function todayDay(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Opens the share menu for the files and reports what happened. The share call is the first thing
 * that runs (no await before it), so it stays inside the player's tap. Never falls back to a text
 * sheet: a recording is only "shared" when the menu really opened and an app was picked.
 */
export async function shareFiles(files: File[], api: ShareApi): Promise<ShareOutcome> {
  let allowed = false;
  try {
    allowed = typeof api.canShare === 'function' && api.canShare({ files }) === true;
  } catch {
    allowed = false;
  }
  if (!allowed || typeof api.share !== 'function') return 'failed';
  try {
    await api.share({ files, title: RECORDING_TITLE });
    return 'shared';
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
    return 'failed';
  }
}
