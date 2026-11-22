/**
 * AI-tuning recordings on screen (CODE.md 9au.3, 3.2.3): the Settings switch, the Past games
 * "AI recordings" row, and sharing as JSON files.
 */
import { shareParts, type Recording } from '../session/recording.ts';
import { h } from './dom.ts';
import { icon } from './icons.ts';
import {
  allRecordings, deleteRecordings, lastShared, protectedAnswer, recordingSummary, recordingSwitchOn,
  askProtection, setLastShared, setRecordingSwitch, type RecordingSummary,
} from './recordstore.ts';
import { getState, update } from './store.ts';
import { shareCsv } from './history.ts';

let summary: RecordingSummary | null = null;
let loading = false;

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

/** Call after anything that changes the stored games (a new game, a delete). */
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

/** Past games: the "AI recordings" row with its share and delete buttons. */
export function recordingsRow(): HTMLElement {
  if (summary === null) refresh();
  const st = getState();
  const shared = lastShared();
  const delArmed = st.armed === 'recdel';
  const shareArmed = st.armed === 'recshare';
  return h('section', { class: 'card record-row' },
    h('h2', null, 'AI recordings'),
    h('p', { class: 'muted' },
      summary === null
        ? 'Counting…'
        : summary.count === 0
          ? 'No games recorded yet. Turn on “Record games for AI tuning” in Sound.'
          : `${summary.count} ${summary.count === 1 ? 'game' : 'games'} recorded (${mb(summary.bytes)})`),
    summary && summary.count > 0
      ? h('div', { class: 'action-row' },
        h('button', {
          class: shareArmed ? 'danger' : '',
          onclick: () => {
            if (!shareArmed) { update({ armed: 'recshare' }); return; }
            update({ armed: null });
            void shareRecordings();
          },
        }, icon('share'), shareArmed ? ' Tap again to share' : ' Share recordings'),
        h('button', {
          class: delArmed ? 'danger' : 'secondary',
          onclick: () => {
            if (!delArmed) { update({ armed: 'recdel' }); return; }
            update({ armed: null });
            void deleteRecordings().then(() => { forgetSummary(); update({ recordAsk: null }); });
          },
        }, delArmed ? 'Tap again to delete' : 'Delete recordings'),
      )
      : null,
    shared
      ? h('p', { class: 'muted small' }, `Last shared: ${day(shared.at)} (${shared.count} ${shared.count === 1 ? 'game' : 'games'})`)
      : null,
    st.recordAsk !== null
      ? h('div', { class: 'record-ask' },
        h('p', null, 'Delete the shared recordings from this phone?'),
        h('div', { class: 'action-row' },
          h('button', { class: 'secondary', onclick: () => update({ recordAsk: null }) }, 'Keep'),
          h('button', { class: 'danger', onclick: () => void deleteRecordings().then(() => { forgetSummary(); update({ recordAsk: null }); }) }, 'Delete'),
        ),
      )
      : null,
  );
}

/**
 * Shares every stored game as pubby-recordings-<date>.json (9au.3). Over 10 MB it is split into
 * parts, each under the limit, shared together. Then asks whether to delete them here.
 */
export async function shareRecordings(): Promise<void> {
  const rows = await allRecordings();
  if (rows.length === 0) return;
  const games: Recording[] = rows.map((r) => r.rec);
  const day10 = new Date().toISOString().slice(0, 10);
  const texts = shareParts(games);
  const names = texts.length === 1 ? [`pubby-recordings-${day10}.json`] : texts.map((_, i) => `pubby-recordings-${day10}-part${i + 1}.json`);
  const files = texts.map((t, i) => new File([t], names[i] ?? `pubby-recordings-${day10}.json`, { type: 'application/json' }));
  try {
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files })) {
      await navigator.share({ files, title: 'Pubby AI recordings' });
    } else {
      // No file sharing here: show each part as text, one after another.
      for (let i = 0; i < texts.length; i += 1) {
        await shareCsv({ title: 'Pubby AI recordings', filename: names[i] ?? '', csv: texts[i] ?? '' }, 'application/json');
      }
    }
  } catch (e) {
    // The player closed the share sheet: nothing was shared.
    if (e instanceof DOMException && e.name === 'AbortError') return;
  }
  setLastShared(rows.length);
  update({ recordAsk: rows.length });
}
