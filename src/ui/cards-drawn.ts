/**
 * The drawn cards used up to 4.3. Not used in the game since 4.4 (9bs); kept by the user's choice.
 * Nothing imports this file. The drawn faces (SVG pips, crowns, star joker) are kept here as they were.
 */

import type { Card, Suit } from '../rules/cards.ts';
import { h } from './dom.ts';
import { isRed, rankLabel, shape } from './cards.ts';

/*
 * Classic card faces (CODE.md 9u Part D, 2.24). Suits are drawn as SVG, not font symbols, because font suits turn into
 * emoji on some phones. Court cards are Pubby's own simple designs. Path text below is our own constant, never user text.
 */
const SUIT_PATH: Record<Suit, string> = {
  hearts: '<path d="M50 92C22 68 2 50 2 29 2 13 14 2 28 2c10 0 18 6 22 14C54 8 62 2 72 2c14 0 26 11 26 27 0 21-20 39-48 63z"/>',
  diamonds: '<path d="M50 2 90 50 50 98 10 50z"/>',
  spades: '<path d="M50 2C62 22 98 38 98 63c0 14-11 24-24 24-9 0-16-4-20-10 1 9 5 16 12 21H34c7-5 11-12 12-21-4 6-11 10-20 10C13 87 2 77 2 63 2 38 38 22 50 2z"/>',
  clubs: '<circle cx="50" cy="26" r="22"/><circle cx="25" cy="58" r="22"/><circle cx="75" cy="58" r="22"/><path d="M46 56c0 20-5 32-14 42h36c-9-10-14-22-14-42z"/>',
};
const CROWN_PATH: Record<'J' | 'Q' | 'K', string> = {
  K: '<path d="M4 46 10 10 30 30 50 4 70 30 90 10 96 46z"/>',
  Q: '<path d="M6 46 14 18a6 6 0 1 1 6 0l12 16 12-26a6 6 0 1 1 6 0l12 26 12-16a6 6 0 1 1 6 0l8 28z"/>',
  J: '<path d="M10 46 18 16h64l8 30zM30 16 50 4l20 12z"/>',
};
const STAR_PATH = '<path d="M50 4 62 38 98 38 69 60 80 95 50 74 20 95 31 60 2 38 38 38z"/>';

/** The drawn suit icon (this file's own copy of the paths). */
function drawnSuit(suit: Suit, cls = ''): SVGSVGElement { return shape(SUIT_PATH[suit], cls); }

export function drawnCardFace(c: Card, extraClass = ''): HTMLElement {
  if (c.kind === 'joker') {
    return h('div', { class: `card joker ${extraClass}`, 'aria-label': 'Joker' },
      h('div', { class: 'idx' }, h('span', { class: 'r' }, 'JOKER')),
      shape(STAR_PATH, 'jstar'));
  }
  const rank = rankLabel(c.rank);
  const court = c.rank >= 11 && c.rank <= 13 ? (c.rank === 11 ? 'J' : c.rank === 12 ? 'Q' : 'K') : null;
  const idxRank = c.rank === 10 ? 'r ten' : 'r';
  return h('div', { class: `card ${isRed(c.suit) ? 'red' : ''} ${extraClass}`, 'aria-label': `${rank} of ${c.suit}` },
    h('div', { class: 'idx' }, h('span', { class: idxRank }, rank), drawnSuit(c.suit)),
    court
      ? h('div', { class: 'court' },
        shape(CROWN_PATH[court], 'crown', '0 0 100 50'),
        h('span', { class: 'big-letter' }, court),
        drawnSuit(c.suit, 'crest'))
      : drawnSuit(c.suit, 'pip-big'));
}
