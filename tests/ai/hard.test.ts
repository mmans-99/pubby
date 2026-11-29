import { weightedSample } from '../../src/ai/read.ts';
import { NORMAL_SAMPLES } from '../../src/ai/moves.ts';
// D2.3 (CODE.md 9m.9): Hard starts from Normal's card and only switches when
// the search is clearly better (HARD_TUNING.switchMargin).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRng } from '../../src/rules/rng.ts';
import { chooseCard, HARD_TUNING } from '../../src/ai/moves.ts';
import { searchCard } from '../../src/ai/search.ts';
import { knownSlap } from '../../src/ai/eval.ts';
import { isStandard } from '../../src/rules/cards.ts';
import { randomPersona } from '../../src/ai/persona.ts';
import { playBotGame } from './botgame.ts';

function actionId(a: ReturnType<typeof chooseCard>): string | undefined {
  return a && a.type === 'playCard' ? a.cardId : undefined;
}

test('Hard plays Normal\'s card when the switch margin is never reached (fallback, 50 positions)', () => {
  const saved = HARD_TUNING.switchMargin;
  HARD_TUNING.switchMargin = Number.POSITIVE_INFINITY;
  let checked = 0;
  try {
    for (let g = 0; g < 6 && checked < 50; g++) {
      playBotGame({
        players: 3 + (g % 3),
        levels: ['hard'],
        rounds: 1,
        seed: 10100 + g,
        onDecision: ({ seen, memory, persona }) => {
          if (checked >= 50 || seen.view.turn !== seen.me || seen.view.legalCardIds.length < 2) return;
          const hard = chooseCard(seen, memory, persona, seededRng(checked));
          const normal = chooseCard(seen, memory, { ...persona, level: 'normal' }, seededRng(checked));
          assert.equal(actionId(hard), actionId(normal));
          checked++;
        },
      });
    }
  } finally {
    HARD_TUNING.switchMargin = saved;
  }
  assert.ok(checked >= 50, `only ${checked} positions checked`);
});

test('Hard plays the search\'s best card when the switch margin is 0', () => {
  const saved = HARD_TUNING.switchMargin;
  HARD_TUNING.switchMargin = 0;
  let checked = 0;
  try {
    playBotGame({
      players: 4,
      levels: ['hard'],
      rounds: 1,
      seed: 10200,
      onDecision: ({ seen, memory, persona }) => {
        if (seen.view.turn !== seen.me || seen.view.legalCardIds.length < 2) return;
        const hard = chooseCard(seen, memory, persona, seededRng(checked + 1));
        // 3.4.0: Hard's rule card draws its weighted deals first (moves.ts chooseCard), then the search draws.
        const searchRng = seededRng(checked + 1);
        weightedSample(memory, seen, NORMAL_SAMPLES, searchRng, {});
        const best = searchCard(seen, memory, searchRng);
        // 12r (9af.2, 9bc.H.2 in 3.7.2): the search may never switch to a lead into a known missing suit, so on a
        // lead into one the rule card is kept (whether or not the rule card is itself a known-missing lead).
        const normal = chooseCard(seen, memory, { ...persona, level: 'normal' }, seededRng(checked + 1));
        const slapLead = (id: string | null | undefined): boolean => {
          const c = seen.view.myHand.find((x) => x.id === id);
          return c !== undefined && isStandard(c) && knownSlap(memory, seen, c.suit);
        };
        const expected = seen.view.ledSuit === null && slapLead(best)
          ? actionId(normal)
          : best;
        assert.equal(actionId(hard), expected);
        checked++;
      },
    });
  } finally {
    HARD_TUNING.switchMargin = saved;
  }
  assert.ok(checked > 0, 'no positions checked');
});

test('randomPersona keeps the level it is given', () => {
  assert.equal(randomPersona('hard', seededRng(1)).level, 'hard');
});
