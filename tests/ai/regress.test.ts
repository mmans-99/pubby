// CODE.md 9z.6 step 3 (regression). Two checks:
//   1. With the old table gone (3.4.0 removed the 4k habits), the Easy bots make exactly the moves of 3.2.2:
//      500 recorded decisions (tests/ai/fixtures/moves-3.2.2.json, made by regress-fixture.ts; 2.38.2's, 2.38.0's and 2.34.5's files are kept).
//      3.2.2 (9as.3) changed Normal and Hard take-cards asks, so this file replaces 2.38.2's.
//      2.34.5 (9ag): jokers set aside with a last normal card are thrown away at the trick end,
//      so the jokersDiscarded event comes later; games of seeds 1, 2 and 7 change a few moves
//      after a joker is set aside (2.34.3's file is kept as the record before that).
//      2.34.2's file (moves-2.34.2.json) is kept as the record of the moves before the 9af fix.
//   2. Easy never uses trust: with a live trust table (people in the game, reckless style), every
//      Easy decision is the same as with no trust, for the same rng.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decide } from '../../src/ai/decide.ts';
import { TRUST_TUNING, trustFrom } from '../../src/ai/trust.ts';
import { seededRng } from '../../src/rules/rng.ts';
import { playBotGame } from './botgame.ts';
import { recordDecisions, type Recorded } from './regress-fixture.ts';

// 9at.1 item 3: the golden file covers Easy only (every seat Easy), made from 3.2.2 before any 3.3.0 change.
const golden: Recorded[] = JSON.parse(readFileSync(new URL('./fixtures/moves-3.2.2-easy.json', import.meta.url), 'utf8'));

test('learning off: 500 recorded Easy decisions match 3.2.2 exactly', () => {
  assert.equal(golden.length, 500);
  const now = recordDecisions(500, 'easy');
  assert.equal(now.length, golden.length);
  for (let i = 0; i < golden.length; i++) {
    assert.deepEqual(now[i], golden[i], `decision ${i} (seed ${golden[i]?.seed}, n ${golden[i]?.n}) changed`);
  }
});

test('Easy ignores trust: same move with a trust table and with none', () => {
  // Four people (the bot code plays them, the session does not tag them), so trust has real evidence.
  let easy = 0;
  let mismatches = 0;
  let normalMoved = 0;
  for (let seed = 1; seed <= 4; seed++) {
    playBotGame({
      players: 4,
      levels: ['normal', 'hard', 'easy', 'normal'],
      rounds: 1,
      seed,
      people: { count: 4, style: 'reckless' },
      onDecision: ({ seen, memory, persona, session }) => {
        const trust = trustFrom(session.log.map((entry) => entry.event), seen.me, session.order, seen);
        const same = decide(seen, memory, persona, seededRng(7), {});
        if (persona.level === 'easy') {
          easy++;
          const withTrust = decide(seen, memory, persona, seededRng(7), trust);
          if (JSON.stringify(withTrust) !== JSON.stringify(same)) mismatches++;
        } else if (persona.level === 'normal') {
          // Trust reaches a Normal player's weights once a person's plays have broken a hint.
          if (Object.values(trust).some((t) => t !== TRUST_TUNING.start)) normalMoved++;
        }
      },
    });
  }
  assert.ok(easy >= 50, `expected enough Easy decisions to mean something, got ${easy}`);
  assert.equal(mismatches, 0, `${mismatches} of ${easy} Easy decisions changed with a trust table`);
  // Sanity: trust does move for some Normal decisions (otherwise the test proves nothing).
  assert.ok(normalMoved > 0, 'trust never moved for a Normal player, so the check proves nothing');
});
