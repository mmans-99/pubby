/**
 * 9bl.H.3 (4.0.0): "Show all pop-ups (test build)". Test builds only (PUBBY_TEST=1 npm run build; the button is
 * in Settings › Table style, see sound.ts). It shows every kind of pop-up one after another, in the current table
 * style, from the home screen or in the middle of a game.
 *
 * Nothing here touches the game: the pop-ups use sample names (Sam, Amy, Ben, Cat) and a session that the engine
 * makes for the preview (never saved, sent or counted). The pop-up bodies are the real ones (popupParts in game.ts,
 * voteSheetPreview in roundstart.ts), so the preview shows what a player would see. Tapping goes to the next one;
 * after the last one the preview closes.
 */
import { seededRng } from '../rules/rng.ts';
import { applyAction, createSession } from '../session/session.ts';
import type { PlayerId, Session } from '../session/types.ts';
import { h, type Child } from './dom.ts';
import { popupParts } from './game.ts';
import { layer } from './layers.ts';
import { voteSheetPreview } from './roundstart.ts';
import { update, type Popup } from './store.ts';

const ME: PlayerId = 'sam';
const PLAYERS = [
  { id: 'sam', profileName: 'Sam', sessionName: 'Sam' },
  { id: 'amy', profileName: 'Amy', sessionName: 'Amy' },
  { id: 'ben', profileName: 'Ben', sessionName: 'Ben' },
  { id: 'cat', profileName: 'Cat', sessionName: 'Cat' },
];

interface Item {
  key: string;
  label: string;
  /** 'vote' is the vote sheet with YES and NO (not a pop-up in the store). */
  popup: Popup | 'vote';
}

let session: Session | null = null;
let list: Item[] = [];
/** Index of the pop-up on screen, or null when the preview is closed. */
let at: number | null = null;
/** Keys already drawn in this preview: a pop-up that is back on screen does not play its entrance again. */
const drawn = new Set<string>();

function sampleSession(): Session {
  const made = createSession({ players: PLAYERS, hostId: ME }, seededRng(20261208)).session;
  // A real vote on the sample session, for the vote sheet.
  try {
    return applyAction(made, { type: 'callVote', by: 'amy', kind: 'target', value: 10 }, seededRng(7)).session;
  } catch {
    return made;
  }
}

function buildList(s: Session): Item[] {
  const items: Item[] = [
    { key: 'slap', label: 'SLAP!', popup: { kind: 'slap', slapper: 'amy', slapped: 'ben', cards: 3 } },
    { key: 'haha', label: 'HAHAHA!', popup: { kind: 'haha', laugher: 'cat', loser: 'ben' } },
    { key: 'pathetic', label: 'PATHETIC!!!', popup: { kind: 'pathetic', player: 'ben' } },
    { key: 'badboy', label: 'Ultimate Badboy', popup: { kind: 'badboy', player: ME } },
    { key: 'round-over', label: 'Round over', popup: { kind: 'roundEnd', head: 'over', end: { kind: 'lastTwo', order: [ME, 'amy', 'ben', 'cat'], shared: null, forfeitedBy: null }, gameOver: false } },
    { key: 'place', label: 'Place pop-up', popup: { kind: 'out', player: 'amy', place: 1 } },
    { key: 'vote-alert', label: 'Vote alert', popup: { kind: 'voteAlert', by: 'amy', vote: 'target', value: 10, dealer: ME, twoPlayers: false } },
  ];
  if (s.vote) items.push({ key: 'vote-sheet', label: 'Vote sheet (YES / NO)', popup: 'vote' });
  items.push({
    key: 'vote-yes', label: 'YES! result',
    popup: { kind: 'vote', decidedBy: 'majority', result: true, text: 'Target 10 points', kindOf: 'target', value: 10, ballots: { sam: 'yes', amy: 'yes', ben: 'no', cat: 'yes' } },
  });
  return items;
}

/** Open the preview from the first pop-up. Called from Settings (the test-only button). */
export function startPreview(): void {
  session = sampleSession();
  list = buildList(session);
  drawn.clear();
  at = 0;
  update({});
}

function advance(): void {
  if (at === null) return;
  at += 1;
  if (at >= list.length) at = null;
  update({});
}

/** The preview's pop-up on screen (any screen), or null. Drawn last, so it covers the game's own pop-ups. */
export function previewLayer(): HTMLElement | null {
  if (at === null || !session) return null;
  const item = list[at]!;
  const s = session;
  const count = `${at + 1} of ${list.length}`;
  let cls = 'popup';
  let body: Child[];
  if (item.popup === 'vote') {
    body = [voteSheetPreview(s, advance)];
  } else {
    const parts = popupParts(s, item.popup, ME, false, advance);
    cls += parts.cls;
    body = parts.body;
  }
  if (drawn.has(item.key)) cls += ' seen';
  drawn.add(item.key);
  const node = h('div', { class: 'overlay popup-overlay preview-overlay', 'data-skip': 'true', onclick: advance },
    h('div', { class: cls, role: 'alert' }, body,
      h('div', { class: 'tap-hint small preview-count' }, `Preview ${count}: ${item.label}. Tap for the next.`)));
  return layer(`preview-${item.key}`, node);
}
