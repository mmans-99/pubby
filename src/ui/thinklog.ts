/**
 * The hidden "What they think" sheet (CODE.md 9aw.3 step 1, 3.3.0). Only with `?learnlog=1` in the
 * address: a test tool, never shown to players. Each computer player (Normal and Hard) gets the
 * beliefs its own memory and its own public view support (`beliefLines`), so the sheet can never
 * show a hidden hand. Redrawn on every draw, because it is built from the live driver state.
 */
import { trustFrom } from '../ai/trust.ts';
import { situationOf } from '../ai/situation.ts';
import { grudgesFrom } from '../ai/grudge.ts';
import { beliefLines } from '../ai/readout.ts';
import { seenBy } from '../ai/seen.ts';
import { seededRng } from '../rules/rng.ts';
import type { PlayerId } from '../session/types.ts';
import { thinkingMemories } from './bots.ts';
import { h, type Child } from './dom.ts';
import type { SavedGame } from './storage.ts';
import { update } from './store.ts';

/** True only when the address carries `learnlog` (9aw.3 step 1). Without it there is no row and no sheet. */
export function learnLogOn(): boolean {
  return typeof location !== 'undefined' && new URLSearchParams(location.search).has('learnlog');
}

export interface ThinkSection {
  readonly thinker: string;
  readonly lines: readonly string[];
}

/**
 * One section per computer player that reads the table (Normal and Hard). Easy has no reading, so
 * it gets no section. The rng is seeded fresh each time, so the sheet never moves the game's random
 * sequence and always shows the same text for the same position.
 */
export function thinkSections(g: SavedGame): ThinkSection[] {
  const mems = thinkingMemories(g);
  const info = g.bots;
  if (!mems || !info) return [];
  const s = g.session;
  const out: ThinkSection[] = [];
  for (const id of s.order) {
    const seat = info.seats[id];
    const m = mems.get(id);
    if (!seat || !m || seat.level === 'easy') continue;
    const seen = seenBy(s, id, s.log.length);
    const nameOf = (p: PlayerId): string => seen.view.players.find((x) => x.id === p)?.sessionName ?? p;
    // 3.4.0 (9at.3): how much this player reads each person, and how the situation shifts its risk.
    const trust = trustFrom(s.log.map((entry) => entry.event), id, s.order, seen);
    const trustLines = seen.session.order
      .filter((p) => p !== id && (seen.view.players.find((x) => x.id === p)?.cardCount ?? 0) > 0)
      .map((p) => `Reads ${nameOf(p)}: ${Math.round((trust[p] ?? 1) * 100)}%${(trust[p] ?? 1) < 0.6 ? ' (its hints have often been wrong)' : ''}`);
    const sit = situationOf(seen);
    const situationLine = sit.round === 'most' || sit.game === 'leading' ? 'Playing safer: most cards or well ahead'
      : sit.round === 'fewest' || sit.game === 'worst' ? 'Taking risks: nearly out or near the bottom'
        : 'Playing as usual';
    // 3.5.0 (9at.4 step 3): grudges, highest first; the rival is the top one once it reaches the bar.
    const grudges = grudgesFrom(s.log.map((entry) => entry.event), id, s.order);
    const grudgeLines = s.order
      .filter((p) => p !== id && (grudges[p] ?? 0) > 0)
      .sort((a, b) => (grudges[b] ?? 0) - (grudges[a] ?? 0))
      .map((p) => `Grudge: ${nameOf(p)} (${(grudges[p] ?? 0).toFixed(1)})`);
    out.push({ thinker: nameOf(id), lines: [situationLine, ...trustLines, ...grudgeLines, ...beliefLines(m, seen, seededRng(1), nameOf)] });
  }
  return out;
}

/** The menu row, shown only with the flag. Both game menus (one phone and network) spread it in. */
export function thinkMenuItems(): Child[] {
  if (!learnLogOn()) return [];
  return [h('button', {
    class: 'secondary',
    'data-learnlog': 'row',
    onclick: () => update({ armed: 'thinking', menuOpen: false }),
  }, 'What they think')];
}

/** The sheet itself: a plain list per computer player. A tap anywhere closes it. */
export function thinkLayer(g: SavedGame): HTMLElement {
  const sections = thinkSections(g);
  return h('div', { class: 'note-layer', 'data-learnlog': 'sheet', onclick: () => update({ armed: null }) },
    h('div', { class: 'round-note' },
      h('div', { class: 'what-title' }, 'What they think (test tool)'),
      sections.length === 0
        ? h('div', { class: 'what-line' }, 'No computer player reads the table in this game (Normal and Hard only).')
        : sections.map((sec) => h('div', { class: 'what-section' },
          h('div', { class: 'what-title' }, `${sec.thinker}`),
          sec.lines.length
            ? sec.lines.map((l) => h('div', { class: 'what-line' }, l))
            : h('div', { class: 'what-line' }, 'Nothing certain yet.')))));
}
