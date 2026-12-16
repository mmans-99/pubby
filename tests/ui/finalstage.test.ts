/** 9bw.V item 3 (5.2.1): the order of the final stage of a round's last trick. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextFinalEnd, type FinalStageIn } from '../../src/ui/fx/finalstage.ts';

const base: FinalStageIn = { popupsLeft: false, winnerPending: false, quick: false };

test('after the trick: the round-end pop-up comes first, then the tap', () => {
  assert.equal(nextFinalEnd('none', { ...base, popupsLeft: true }), 'last');
  assert.equal(nextFinalEnd('last', { ...base, popupsLeft: true }), 'last');
  assert.equal(nextFinalEnd('last', base), 'tap');
  assert.equal(nextFinalEnd('none', base), 'tap');
});

test('a pending winner comes after last place, before the tap', () => {
  assert.equal(nextFinalEnd('last', { ...base, winnerPending: true }), 'win');
  assert.equal(nextFinalEnd('none', { ...base, winnerPending: true }), 'win');
  assert.equal(nextFinalEnd('win', base), 'tap');
  assert.equal(nextFinalEnd('win', { ...base, winnerPending: true }), 'win');
});

test('quick play has no tap: the results follow by themselves', () => {
  assert.equal(nextFinalEnd('last', { ...base, quick: true }), 'done');
  assert.equal(nextFinalEnd('win', { ...base, quick: true }), 'done');
  assert.equal(nextFinalEnd('none', { ...base, winnerPending: true, quick: true, popupsLeft: true }), 'last');
});

test('tap and done stay where they are', () => {
  assert.equal(nextFinalEnd('tap', { ...base, popupsLeft: true, winnerPending: true }), 'tap');
  assert.equal(nextFinalEnd('done', base), 'done');
});
