/** 9ar.6 (5): "Out so far" in the Stats sheet, from the public log of this round only. */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { outSoFarLine } from '../../src/ui/outsofar.ts';

const players = [{ id: 'a', sessionName: 'Amy' }, { id: 'b', sessionName: 'Ben' }, { id: 'c', sessionName: 'Cat' }];
const entry = (round: number, event: object, ultimate = false) => ({ round, ultimate, event });

describe('Stats: Out so far', () => {
  it('lists this round\'s outs by place, with ordinals', () => {
    const s = {
      round: 2, players, order: ['a', 'b', 'c'],
      log: [
        entry(1, { type: 'playerOut', player: 'c', place: 1 }),
        entry(2, { type: 'playerOut', player: 'b', place: 2 }),
        entry(2, { type: 'playerOut', player: 'a', place: 1 }),
        entry(2, { type: 'playerOut', player: 'c', place: 11 }),
        entry(2, { type: 'playerOut', player: 'b', place: 3 }, true),
      ],
    } as never;
    // Round 1 and the Ultimate Round are not in this round's line; places sort first to last.
    assert.equal(outSoFarLine(s), 'Out so far: 1st Amy, 2nd Ben, 11th Cat');
  });

  it('is null when nobody is out yet', () => {
    assert.equal(outSoFarLine({ round: 3, players, order: ['a', 'b'], log: [] } as never), null);
  });
});
