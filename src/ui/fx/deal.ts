/**
 * 9bw.N (5.0.0): the shuffle and the deal. Ported from design/animations/menus.js (shuffle, dealing, launch, pile,
 * flip).
 *
 * 1. Shuffle: twenty card backs cut, riffle one by one, bridge and square up, in 1250 ms, on a layer over the deck.
 * 2. Deal: each card stays solid, leaves the deck in a 24 px arc with one turn, and lands in its exact place in the
 *    seat's fan (340 ms). That seat's newest back is hidden until its card lands. The flights come from the change
 *    in each seat's public card count on every phone; nothing about faces or hidden decks is drawn.
 * 3. Your own cards build up face down above your name, at most 18 drawn.
 * 4. End of the deal: where your hand appears, the pile turns over card by card into it (430 ms, 22 ms apart).
 * 5. Deal all: up to 24 cards spray out (11 ms apart), then the hand turns over.
 * 6. Calm seats: while dealing, seats do not dim, and the fan glow and seat animations are off.
 * 7. The deck's thickness follows the cards left: one 1 px edge per 7 cards.
 *
 * Reduced motion: none of it (the cards simply appear, as they did before).
 */

import { an, ghost, motionOn } from './ghost.ts';
import { sfx } from '../../audio/sfx.ts';

/** How long the shuffle runs (the game holds its turn for this long too, game.ts). */
export const SHUFFLE_FX_MS = 1250;

interface Pt {
  readonly x: number;
  readonly y: number;
}

interface Dealt {
  /** Cards each seat holds, from the public view (the seat's count). */
  readonly c: Record<string, number>;
  /** Cards left in the deck. */
  readonly left: number;
  /** The deck's centre and width, where the flights start. */
  readonly from: { readonly x: number; readonly y: number; readonly w: number };
  /** Where your pile is, if you hold a card. */
  readonly P: Pt | null;
}

interface Flip {
  readonly start: number;
  readonly wait: number;
  readonly P: Pt | null;
}

/** The count printed on a seat (its disc, or your pill). */
function cnt(e: Element): number {
  return Number((e.querySelector('.disc-count,.pill-count')?.textContent ?? '0').replace(/\D/g, '')) || 0;
}

function appRoot(): HTMLElement | null {
  return document.getElementById('app');
}

/**
 * The shuffle, after the hold (startShuffle in game.ts calls this): twenty backs cut, riffle, bridge and square up.
 */
export function shuffleSoon(holdMs: number): void {
  if (!motionOn()) return;
  window.setTimeout(() => requestAnimationFrame(riffle), holdMs);
}

function riffle(): void {
  const d = document.querySelector<HTMLElement>('.deck.shuffling');
  if (!d) return;
  document.body.classList.add('fxon');
  const q = d.getBoundingClientRect();
  const G = ghost(true, 28);
  const N = 20;
  const m = (N - 1) / 2;
  const k = 1.5;
  const ms = SHUFFLE_FX_MS;
  for (let i = 0; i < N; i++) {
    const e = document.createElement('div');
    e.className = 'fxcard';
    e.style.cssText = `--w:${q.width}px;left:${q.left}px;top:${q.top}px;box-shadow:${i ? '0 1px 2px rgba(0,0,0,.28)' : '0 8px 20px rgba(0,0,0,.45)'}`;
    G.append(e);
    const L = i % 2 ? 1 : -1;
    const a = 0.22 + (i / N) * 0.3;
    const sy = -(i >> 1) * 1.3;
    const f = (o: number, x: number, y: number, r: number, z: number, ez = 'ease-in-out'): Keyframe => ({
      offset: o,
      transform: `translate(${x}px,${y}px) rotate(${r}deg) scale(${z})`,
      easing: ez,
    });
    an(e, [
      f(0, 0, 0, 0, 1),
      f(0.15, L * 62, sy, L * 9, k),
      f(a, L * 62, sy, L * 9, k, 'ease-in'),
      f(a + 0.055, L * 30, -34 - i * 0.4, L * 3, k, 'ease-out'),
      f(a + 0.11, 0, -i * 0.7, 0, k),
      f(0.67, 0, -i * 0.7, 0, k),
      f(0.77, (i - m) * 7, -(1 - ((i - m) / m) ** 2) * 26, (i - m) * 2.4, k),
      f(0.88, 0, -i * 0.5, 0, k),
      f(1, 0, 0, 0, 1),
    ], ms, { easing: 'linear', fill: 'both' });
  }
  window.setTimeout(() => G.remove(), ms + 70);
}

// The deal's state: the last count, the flights still to land, the layer they fly on, and the hand's turn-over.
let before: Dealt | null = null;
let pending: Record<string, number> = {};
let dealLayer: HTMLElement | null = null;
let flipping: Flip | null = null;

/** Your pile: where the cards you hold lie face down above your name, at most 18 drawn. */
function pileAt(): Pt | null {
  const p = appRoot()?.querySelector<HTMLElement>('.me-pill');
  if (!p) return null;
  const q = p.getBoundingClientRect();
  return { x: q.left + q.width / 2, y: q.top - 38 };
}

/** Hides the newest backs of the seats that have a card flying in, so they do not show before it lands. */
function hideLast(): void {
  const root = appRoot();
  if (!root) return;
  root.querySelectorAll<HTMLElement>('[data-seat]').forEach((e) => {
    const b = [...e.querySelectorAll<HTMLElement>('.edge-back')];
    const n = pending[e.dataset['seat'] ?? ''] ?? 0;
    b.forEach((x, i) => {
      x.style.visibility = i >= b.length - n ? 'hidden' : '';
    });
  });
}

/** Draws your pile of n face-down cards above your name (the concept's pile). */
function pile(n: number): void {
  const P = pileAt();
  if (!P || !dealLayer) return;
  let h = dealLayer.querySelector<HTMLElement>('.mine');
  if (!h) {
    h = document.createElement('div');
    h.className = 'mine';
    dealLayer.append(h);
  }
  const c = Math.min(n, 18);
  const cards: HTMLElement[] = [];
  for (let i = 0; i < c; i++) {
    const o = i - (c - 1) / 2;
    const st = Math.min(12, 150 / c);
    const e = document.createElement('div');
    e.className = 'fxcard';
    e.style.cssText = `--w:42px;left:${P.x - 21 + o * st}px;top:${P.y - 29 + o * o * 0.28}px;transform:rotate(${o * 2.4}deg);box-shadow:0 1px 3px rgba(0,0,0,.35)`;
    cards.push(e);
  }
  h.replaceChildren(...cards);
}

/** One card flies from the deck to a seat (or to your pile). */
function launch(id: string, from: Dealt['from'], i = 0, ms = 340): void {
  const root = appRoot();
  const s = root?.querySelector<HTMLElement>(`[data-seat="${id}"]`);
  if (!s || !dealLayer || !root) return;
  let x: number;
  let y: number;
  let r = 0;
  let w: number;
  const me = s.classList.contains('me-pill');
  if (me) {
    const P = pileAt();
    if (!P) return;
    const n = Math.min(cnt(s), 18);
    const o = (n - 1) / 2;
    x = P.x + o * Math.min(12, 150 / n);
    y = P.y + o * o * 0.28;
    r = o * 2.4;
    w = 42;
  } else {
    const b = [...s.querySelectorAll<HTMLElement>('.edge-back')];
    const t = b[b.length - (pending[id] || 1)] ?? b[b.length - 1] ?? s;
    const q = t.getBoundingClientRect();
    x = q.left + q.width / 2;
    y = q.top + q.height / 2;
    w = parseFloat(getComputedStyle(t).width) || 35;
    r = s.className.includes('edge-left') ? 90 : s.className.includes('edge-right') ? -90 : 0;
  }
  const e = document.createElement('div');
  e.className = 'fxcard';
  e.style.cssText = `--w:${from.w}px;left:${from.x - from.w / 2}px;top:${from.y - from.w * 0.7}px;z-index:3;box-shadow:0 5px 12px rgba(0,0,0,.4)`;
  dealLayer.append(e);
  const dx = x - from.x;
  const dy = y - from.y;
  const l = Math.hypot(dx, dy) || 1;
  const bx = (-dy / l) * 24;
  const by = (dx / l) * 24;
  const z = w / from.w;
  const R = r + (dx >= 0 ? 360 : -360);
  const a = an(e, [
    { transform: 'none' },
    { transform: `translate(${dx * 0.5 + bx}px,${dy * 0.5 + by}px) rotate(${R * 0.55}deg) scale(${((1 + z) / 2) * 1.15})` },
    { transform: `translate(${dx}px,${dy}px) rotate(${R}deg) scale(${z})` },
  ], ms, { delay: i, easing: 'cubic-bezier(.3,.5,.35,1)', fill: 'both' });
  a.onfinish = () => {
    e.remove();
    if (pending[id]) pending[id]--;
    hideLast();
    if (me && before) pile(Math.max(0, (before.c[id] ?? 0) - (pending[id] ?? 0)));
  };
}

/**
 * After each draw (paint() in app.ts): reads the deck and the seats, and starts the flights for the cards that were
 * dealt since the last draw; when the deck is empty, your hand turns over.
 */
export function dealAfterPaint(): void {
  document.body.classList.toggle('fxon', motionOn());
  if (!motionOn()) return;
  const root = appRoot();
  if (!root) return;
  const deck = root.querySelector<HTMLElement>('#deck');
  const shuffleDeck = root.querySelector('.deck.shuffling');
  document.body.classList.toggle('fxdeal', !!deck || !!shuffleDeck);
  if (deck) {
    const q = deck.getBoundingClientRect();
    const from = { x: q.left + q.width / 2, y: q.top + q.height / 2, w: q.width };
    const left = Number(deck.querySelector('.deck-count')?.textContent) || 0;
    const c: Record<string, number> = {};
    // The deck's thickness: one 1 px edge per 7 cards (9bw.N.7).
    const edges = Math.ceil(left / 7);
    deck.querySelectorAll<HTMLElement>('.card-back').forEach((e, i) => {
      e.style.transform = 'none';
      e.style.boxShadow =
        i === 0
          ? Array.from({ length: edges }, (_, k) => `0 ${k + 1}px 0 ${k % 2 ? '#b9b2a2' : '#f3eddd'}`).join(',') + `,0 ${edges + 6}px 14px rgba(0,0,0,.5)`
          : 'none';
    });
    root.querySelectorAll<HTMLElement>('[data-seat]').forEach((e) => {
      c[e.dataset['seat'] ?? ''] = cnt(e);
    });
    if (!before || left > before.left) {
      before = null;
      pending = {};
      dealLayer?.remove();
      dealLayer = ghost(true, 28);
    }
    const was = before?.c ?? {};
    before = { c, left, from, P: pileAt() };
    const me = root.querySelector<HTMLElement>('.me-pill')?.dataset['seat'];
    for (const id in c) {
      const k = (c[id] ?? 0) - (was[id] ?? 0);
      if (k > 0 && k < 3) {
        for (let i = 0; i < k; i++) {
          pending[id] = (pending[id] ?? 0) + 1;
          launch(id, from);
        }
      }
    }
    if (me) pile(Math.max(0, (c[me] ?? 0) - (pending[me] ?? 0)));
    hideLast();
  } else if (before) {
    // The deck is empty: a deal all sprays what is left, then your hand turns over.
    const o = before;
    const G = dealLayer;
    before = null;
    pending = {};
    const hand = root.querySelector('.hand.fan');
    G?.querySelector('.mine')?.remove();
    G?.querySelectorAll('.fxcard').forEach((e) => e.remove());
    let wait = 60;
    if (hand && o.left > 3 && G) {
      const ids = Object.keys(o.c);
      wait = 230;
      for (let i = 0; i < Math.min(o.left, 24); i++) launch(ids[i % ids.length] ?? '', o.from, i * 11, 300);
    }
    window.setTimeout(() => {
      G?.remove();
      if (dealLayer === G) dealLayer = null;
    }, 900);
    if (hand) {
      flipping = { start: performance.now(), wait, P: o.P };
      flip(0);
    }
    // Deal all (user, 2026-12-15): one deal sound was over long before the cards. The deal sound repeats every
    // 100 ms while the cards spray out and your hand turns over (the game's own deal sound is the first one).
    if (hand && o.left > 3) {
      const n = root.querySelectorAll('.hand.fan .card').length;
      const end = Math.max(Math.min(o.left, 24) * 11 + 300, wait + n * 22 + 300);
      for (let t = 100; t < end; t += 100) window.setTimeout(() => sfx('deal'), t);
    }
  } else if (flipping) {
    const t = performance.now() - flipping.start;
    if (t < 1400 && root.querySelector('.hand.fan')) flip(t);
    else flipping = null;
  }
}

/** Your hand turns over from the pile, card by card (430 ms each, 22 ms apart). `at` (ms) picks up a redraw in the middle. */
function flip(at: number): void {
  const f = flipping;
  if (!f) return;
  const root = appRoot();
  const P = f.P ?? pileAt();
  const cs = [...(root?.querySelectorAll<HTMLElement>('.hand.fan .card') ?? [])];
  if (!P || !cs.length) return;
  cs.forEach((e, i) => {
    const q = e.getBoundingClientRect();
    const dx = P.x - (q.left + q.width / 2);
    const dy = P.y - (q.top + q.height / 2);
    const o: KeyframeAnimationOptions = { delay: f.wait + i * 22, fill: 'both', easing: 'linear' };
    const v = document.createElement('span');
    v.className = 'fxcover';
    e.append(v);
    const a = an(e, [
      { transform: `translate(${dx}px,${dy}px) scale(.55)`, easing: 'cubic-bezier(.3,.5,.4,1)' },
      { transform: `translate(${dx * 0.12}px,-22px) scale(.05,1.04)`, offset: 0.55, easing: 'ease-out' },
      { transform: 'none' },
    ], 430, o);
    const b = an(v, [{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0, offset: 0.551 }, { opacity: 0 }], 430, o);
    if (at) {
      a.currentTime = at;
      b.currentTime = at;
    }
    b.onfinish = () => v.remove();
  });
}

/** For tests: forget the deal's state (a fresh game). */
export function resetDeal(): void {
  before = null;
  pending = {};
  dealLayer = null;
  flipping = null;
}
