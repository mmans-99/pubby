// CODE.md 9bm.E.1 (4.1.0): the play styles. Legal moves, Deal again rates, think times, watching, the lead habit.
// The fair-play check for the styles is in fairplay.test.ts.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRng, type Rng } from '../../src/rules/rng.ts';
import { standardCards, type Card, type StandardCard } from '../../src/rules/cards.ts';
import { decide } from '../../src/ai/decide.ts';
import { handDanger } from '../../src/ai/eval.ts';
import { dangerAverage, dangerTop, normalizeStyle } from '../../src/ai/people.ts';
import { styleThinkMs } from '../../src/ai/persona.ts';
import { playStyle, PLAY_STYLE_IDS, resolvePlayStyle, STYLE_HABIT, type PlayStyleId } from '../../src/ai/playstyles.ts';
import { styleCard, styleCallOk, styleVoteYes, watchRoll } from '../../src/ai/stylelayer.ts';
import { fairPositions } from './sharedgames.ts';
import { position } from './position.ts';
import { slow } from '../slow.ts';

const STYLED = (id: PlayStyleId) => ({ level: playStyle(id).base, personality: 'counter' as const, style: 'people' as const, play: id });

test('9bm.E.1 legal: every card a styled computer plays is legal (600 card decisions per style)', slow, () => {
  const positions = fairPositions();
  for (const id of PLAY_STYLE_IDS) {
    let cards = 0;
    for (let rep = 0; rep < 3; rep++) {
      for (const p of positions) {
        const d = decide(p.seen, p.memory, STYLED(id), seededRng(1000 + rep), p.trust, {});
        const act = d?.actions[0];
        if (!act || act.type !== 'playCard') continue;
        cards++;
        assert.ok(p.seen.view.legalCardIds.includes(act.cardId), `${id}: illegal card ${act.cardId}`);
      }
    }
    assert.ok(cards >= 100, `${id}: only ${cards} card decisions were checked`);
  }
});

// Deal again (B.6): 20,000 seeded random 10-card hands (5 players, jokers on) per style.
const HANDS = 20000;
function randomHand(rng: Rng, n: number): Card[] {
  const deck: Card[] = [...standardCards(), { kind: 'joker', id: 'joker-a' }, { kind: 'joker', id: 'joker-b' }];
  const out: Card[] = [];
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(rng() * (deck.length - i));
    [deck[i], deck[j]] = [deck[j] as Card, deck[i] as Card];
    out.push(deck[i] as Card);
  }
  return out;
}

const YES_TARGET: Record<PlayStyleId, number> = { schemer: 53, speedster: 57, folder: 68, tortoise: 69 };
const CALL_TARGET: Record<PlayStyleId, number> = { schemer: 26, speedster: 23, folder: 18, tortoise: 18 };

test('9bm.E.1 Deal again: yes within 7 points and call within 6 points of the targets (20,000 hands per style)', () => {
  const rng = seededRng(20261212);
  const hands: Card[][] = [];
  for (let i = 0; i < HANDS; i++) hands.push(randomHand(rng, 10));
  const avg = dangerAverage(10);
  const top = dangerTop(10);
  for (const id of PLAY_STYLE_IDS) {
    const style = playStyle(id);
    let yes = 0;
    let call = 0;
    for (const hand of hands) {
      const d = handDanger(hand);
      if (styleVoteYes(style, avg, top, d)) yes++;
      if (styleCallOk(style, avg, top, d)) call++;
    }
    const yesPct = (100 * yes) / HANDS;
    const callPct = (100 * call) / HANDS;
    assert.ok(Math.abs(yesPct - YES_TARGET[id]) <= 7, `${id}: yes ${yesPct.toFixed(1)}% (target ${YES_TARGET[id]}%)`);
    assert.ok(Math.abs(callPct - CALL_TARGET[id]) <= 6, `${id}: call ${callPct.toFixed(1)}% (target ${CALL_TARGET[id]}%)`);
  }
});

test('9bm.E.1 timing: the median of 2000 styled think times is within 10% of each style median (Normal speed)', () => {
  const rng = seededRng(4242);
  for (const id of PLAY_STYLE_IDS) {
    const style = playStyle(id);
    for (const move of ['lead', 'follow', 'slap'] as const) {
      const draws: number[] = [];
      for (let i = 0; i < 2000; i++) draws.push(styleThinkMs(style.think[move], 'normal', rng));
      draws.sort((a, b) => a - b);
      const median = ((draws[999] ?? 0) + (draws[1000] ?? 0)) / 2;
      const target = style.think[move];
      assert.ok(Math.abs(median - target) <= 0.1 * target, `${id} ${move}: median ${median} (target ${target})`);
    }
  }
});

test('9bm.E.1 watching: watchRoll is repeatable and the share under watchChance is within 5 points (rounds 1 to 2000, p3)', () => {
  assert.equal(watchRoll('p3', 17), watchRoll('p3', 17));
  for (const id of PLAY_STYLE_IDS) {
    const chance = playStyle(id).watchChance;
    let under = 0;
    for (let r = 1; r <= 2000; r++) if (watchRoll('p3', r) < chance) under++;
    const pct = under / 20;
    assert.ok(Math.abs(pct - 100 * chance) <= 5, `${id}: ${pct}% under ${chance}`);
  }
});

test('9bm.E.1 lead habit: high, low and middle leads come from the engine suit; no card fits keeps the engine card', () => {
  const me = 'p1';
  const order = ['p1', 'p2', 'p3'];
  const sp = (id: string) => standardCards().find((c) => c.id === id) as StandardCard;
  const hands = (mine: string[]) => ({ p1: mine.map(sp), p2: [sp('hearts-5'), sp('hearts-9')], p3: [sp('clubs-4')] });
  const decideLead = (mine: string[], chosen: string, rolls: number[]): string => {
    const pos = position({ order, me, hands: hands(mine), leader: 'p1', turn: 'p1' });
    const memory = pos.memory;
    memory.startSize = mine.length;
    const legal = new Set(pos.seen.view.legalCardIds);
    let i = 0;
    const rng: Rng = () => rolls[i++] ?? 0.99;
    return styleCard(pos.seen, memory, playStyle('schemer'), chosen, legal, 0, rng);
  };
  // Habit on (0.1 < STYLE_HABIT), then the band roll. Schemer early: high below 0.34, low below 0.77.
  assert.ok(STYLE_HABIT > 0.1);
  assert.equal(decideLead(['spades-14', 'spades-5', 'spades-3'], 'spades-5', [0.1, 0.1]), 'spades-14', 'high band takes my highest');
  assert.equal(decideLead(['spades-14', 'spades-5', 'spades-2'], 'spades-5', [0.1, 0.5]), 'spades-2', 'low band takes my lowest');
  assert.equal(decideLead(['spades-14', 'spades-9', 'spades-2'], 'spades-14', [0.1, 0.9]), 'spades-9', 'middle band takes the 7 to 10 card nearest 8.5');
  // No card fits the high band (no 11+ in the suit): the engine's card stays.
  assert.equal(decideLead(['spades-5', 'spades-3', 'clubs-14'], 'spades-5', [0.1, 0.1]), 'spades-5', 'no card fits: keep the engine card');
  // Habit off: the engine card stays.
  assert.equal(decideLead(['spades-14', 'spades-5', 'spades-2'], 'spades-5', [0.9]), 'spades-5', 'no habit roll: keep the engine card');
});

test('9bm.E.1 misc: normalizeStyle keeps styles; setup resolves Random to one of the four styles', () => {
  assert.equal(normalizeStyle('styles'), 'styles');
  assert.equal(normalizeStyle('people'), 'people');
  assert.equal(normalizeStyle('nonsense'), 'classic');
  const rng = seededRng(9);
  const seen = new Set<PlayStyleId>();
  for (let i = 0; i < 200; i++) seen.add(resolvePlayStyle('random', rng));
  assert.deepEqual([...seen].sort(), [...PLAY_STYLE_IDS].sort());
  assert.equal(resolvePlayStyle('folder', rng), 'folder');
});
