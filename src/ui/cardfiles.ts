/**
 * 9bs.B.3 (4.4.0): every picture the card faces and backs use (dist/cards/<theme>/<name>.webp), made from the
 * theme list and the card names, so it can't drift from the files in src/pwa/cards. 54 per theme: 52 cards,
 * the joker and the back. Used by src/ui/carddownload.ts (the offline copy) and src/ui/cards.ts (the face).
 */

import { THEMES, type Theme } from './theme.ts';

const SUITS = ['spades', 'hearts', 'clubs', 'diamonds'] as const;

/** The name of a card's picture in its theme folder: "spades-14", "joker" (every joker), "back". */
export function cardPictureName(id: string): string {
  return id.startsWith('joker') ? 'joker' : id;
}

/** The picture's path relative to the page, e.g. "cards/classic/spades-14.webp". */
export function cardPicturePath(theme: Theme, name: string): string {
  return `cards/${theme}/${name}.webp`;
}

export const CARD_NAMES: string[] = [
  ...SUITS.flatMap((suit) => Array.from({ length: 13 }, (_, i) => `${suit}-${i + 2}`)),
  'joker',
  'back',
];

/** Every card picture the app can show, one entry per theme and name. */
export const CARD_PATHS: string[] = THEMES.flatMap((t) => CARD_NAMES.map((n) => cardPicturePath(t, n)));
