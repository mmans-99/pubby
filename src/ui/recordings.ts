/**
 * AI-tuning recordings on screen (CODE.md 9au.3, 3.2.3; share as .txt, Save to phone, the 14-day
 * bin and Restore are 9ax, 3.3.1): the Settings switch and the Past games "AI recordings" row.
 */
import { h } from './dom.ts';
import { icon } from './icons.ts';
import { recordingFiles, shareFiles, todayDay, type ShareOutcome } from './recordshare.ts';
import {
  allRecordings, binRecordings, lastShared, protectedAnswer, recordingSummary, recordingSwitchOn,
  askProtection, restoreRecordings, setLastShared, setRecordingSwitch, BIN_DAYS, type RecordingSummary,
} from './recordstore.ts';
import { getState, update } from './store.ts';

let summary: RecordingSummary | null = null;
let loading = false;
/** One line under the row: what the last share, save, delete or restore did. */
let note: string | null = null;
/** The files for a share, built on the first tap and shared on the second (9ax.1). */
let ready: { files: File[]; count: number } | null = null;

// A game was saved elsewhere: the count shown here is out of date.
if (typeof window !== 'undefined') window.addEventListener('pubby-recordings-changed', () => forgetSummary());

/** Loads the count and size once; redraws when they arrive. */
function refresh(): void {
  if (loading) return;
  loading = true;
  void recordingSummary().then((s) => {
    summary = s;
    loading = false;
    update({});
  });
}

/** Call after anything that changes the stored games (a new game, a delete, a restore). */
export function forgetSummary(): void {
  summary = null;
  refresh();
}

function mb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function day(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  } catch {
    return iso;
  }
}

/** Settings → Sound overlay: the switch, its note, and the protection line (9au.1, 9au.3). */
export function recordingSwitch(): HTMLElement {
  const on = recordingSwitchOn();
  const protectedNow = protectedAnswer();
  return h('div', { class: 'record-switch' },
    h('label', { class: 'toggle' },
      h('input', {
        type: 'checkbox', checked: on,
        onchange: (e) => {
          const v = (e.target as HTMLInputElement).checked;
          setRecordingSwitch(v);
          // Asked once, when the switch goes on (9au.3): the browser keeps the storage when space is short.
          if (v) void askProtection().then(() => update({}));
          update({});
        },
      }),
      h('span', { class: 'toggle-ui', 'aria-hidden': 'true' }),
      h('span', { class: 'grow' }, 'Record games for AI tuning', h('span', { class: 'muted small block' }, on ? 'On' : 'Off')),
    ),
    h('p', { class: 'muted small' },
      'Saves every move and every hand, with names hidden, so the computer players can be tuned. Stays on this phone until you share it. Clearing this site’s browser data, or uninstalling the home-screen app, deletes them.'),
    on && protectedNow !== null
      ? h('p', { class: 'muted small' }, protectedNow ? 'Protected from automatic clean-up' : 'Not protected: share often')
      : null,
  );
}

/** Past games: the "AI recordings" row with share, save and delete (9ax). */
export function recordingsRow(): HTMLElement {
  if (summary === null) refresh();
  const st = getState();
  const shared = lastShared();
  const delArmed = st.armed === 'recdel';
  const shareArmed = st.armed === 'recshare';
  // A share armed and then cancelled (another button, or the screen closed) drops its files (9ax.1).
  if (!shareArmed) ready = null;
  const s = summary;
  const live = s?.count ?? 0;
  const binned = s?.binned ?? 0;
  return h('section', { class: 'panel record-row' },
    h('div', { class: 'record-panel-head' },
      icon('bot'),
      h('h2', null, 'AI recordings'),
      live > 0 ? h('span', { class: 'count' }, String(live)) : null,
    ),
    h('p', { class: 'muted small' },
      s === null
        ? 'Counting…'
        : live === 0
          ? (binned > 0
            ? 'No games on this phone. Restore the deleted ones below.'
            : 'None yet. Turn on Record games for AI tuning in Sound.')
          : `${live === 1 ? '1 game' : `${live} games`} recorded · ${mb(s.bytes)}`),
    s && live > 0
      ? h('div', { class: 'action-row' },
        h('button', {
          class: shareArmed ? 'danger' : '',
          onclick: onShareTap,
        }, icon('share'), shareArmed ? ' Tap again to share' : ' Share recordings'),
        h('button', { class: 'secondary', onclick: () => void saveToPhone() }, 'Save to phone'),
        h('button', {
          class: delArmed ? 'danger' : 'secondary',
          onclick: onDeleteTap,
        }, delArmed ? 'Tap again to delete' : 'Delete recordings'),
      )
      : null,
    delArmed ? h('p', { class: 'muted small' }, `Tap again to delete. You can restore them for ${BIN_DAYS} days.`) : null,
    s && binned > 0 && s.keepUntil
      ? h('div', { class: 'record-bin' },
        h('p', { class: 'muted small' }, `${binned} deleted ${binned === 1 ? 'game' : 'games'} kept until ${day(s.keepUntil)}`),
        h('button', { class: 'secondary', onclick: () => void onRestoreTap() }, 'Restore'),
      )
      : null,
    note ? h('p', { class: 'muted small' }, note) : null,
    shared
      ? h('p', { class: 'muted small' }, `Last saved or shared: ${day(shared.at)} (${shared.count} ${shared.count === 1 ? 'game' : 'games'})`)
      : null,
  );
}

/** Reads the live games and makes their .txt files, with the count (9ax.1). Null when there are none. */
async function prepareFiles(): Promise<{ files: File[]; count: number } | null> {
  const rows = await allRecordings();
  if (rows.length === 0) return null;
  return { files: recordingFiles(rows.map((r) => r.rec), todayDay()), count: rows.length };
}

/**
 * Share: the first tap builds the files and arms the button; the second tap shares them at once.
 * Nothing is deleted by sharing (9ax.1).
 */
function onShareTap(): void {
  if (getState().armed === 'recshare' && ready) {
    const { files, count } = ready;
    ready = null;
    update({ armed: null });
    // No await before the share call: it must stay inside the player's tap (9ax.1).
    void shareFiles(files, {
      canShare: (data) => navigator.canShare(data),
      share: (data) => navigator.share(data),
    }).then((outcome) => finishShare(outcome, count));
    return;
  }
  void prepareFiles().then((p) => {
    if (p === null) { note = 'No games to share.'; update({}); return; }
    ready = p;
    update({ armed: 'recshare' });
  });
}

function finishShare(outcome: ShareOutcome, count: number): void {
  if (outcome === 'shared') {
    setLastShared(count);
    note = `Shared ${count} ${count === 1 ? 'game' : 'games'}. They are still on this phone.`;
  } else if (outcome === 'failed') {
    note = 'This phone would not open the share menu. Use Save to phone instead.';
  }
  // 'cancelled': nothing changes, no note.
  update({});
}

/** Save to phone: downloads the same .txt file(s) into Downloads (9ax.2). */
async function saveToPhone(): Promise<void> {
  const p = await prepareFiles();
  if (p === null) { note = 'No games to save.'; update({}); return; }
  for (let i = 0; i < p.files.length; i += 1) {
    const file = p.files[i];
    if (file) downloadFile(file);
    // A short gap between parts, so the browser does not block the second download.
    if (i < p.files.length - 1) await new Promise((r) => setTimeout(r, 400));
  }
  setLastShared(p.count);
  const names = p.files.map((f) => f.name).join(', ');
  note = `Saved to Downloads: ${names}. In a Claude chat, tap + then Files to attach it.`;
  update({});
}

function downloadFile(file: File): void {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Delete: two taps. The games go to the bin for 14 days (9ax.3). */
async function onDeleteTap(): Promise<void> {
  if (getState().armed !== 'recdel') { update({ armed: 'recdel' }); return; }
  update({ armed: null });
  const n = await binRecordings();
  note = n > 0 ? `Deleted ${n} ${n === 1 ? 'game' : 'games'}. You can restore them for ${BIN_DAYS} days.` : null;
  forgetSummary();
}

async function onRestoreTap(): Promise<void> {
  const n = await restoreRecordings();
  note = n > 0 ? `Restored ${n} ${n === 1 ? 'game' : 'games'}.` : null;
  forgetSummary();
}
