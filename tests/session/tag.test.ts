// CODE.md 9bc.D.5 (3.7.2): the anonymous player tag is 8 hex characters from SHA-256 of the profile id.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { sha256Hex, tagFromId } from '../../src/session/tag.ts';

test('sha256Hex matches Node crypto for short, empty, block-boundary and long text', () => {
  for (const text of ['', 'abc', 'pubby', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'héllo ✓ '.repeat(40)]) {
    assert.equal(sha256Hex(text), createHash('sha256').update(text, 'utf8').digest('hex'), `length ${text.length}`);
  }
});

test('a tag is 8 lower-case hex characters, the same for the same id', () => {
  const id = '5f3a9c1e-0000-4000-8000-000000000001';
  assert.match(tagFromId(id), /^[0-9a-f]{8}$/);
  assert.equal(tagFromId(id), tagFromId(id));
  assert.notEqual(tagFromId(id), tagFromId(id + 'x'));
});

// 9bc.D.5: each person seat carries its tag; the same profile tag gives the same tag in every game; no profile
// id or name reaches the file.
import { createSession } from '../../src/session/session.ts';
import { seededRng } from '../../src/rules/rng.ts';
import { startRecording } from '../../src/session/recording.ts';
import { tagFromId as tagOf } from '../../src/session/tag.ts';

const TAG_ANN = tagOf('ann-profile-id-0001');
const TAG_BEN = tagOf('ben-profile-id-0002');

function tagged(order: 'ann-first' | 'ben-first') {
  const people = [
    { id: 'h0', profileName: 'Ann', sessionName: '', tag: TAG_ANN },
    { id: 'h1', profileName: 'Ben', sessionName: '', tag: TAG_BEN },
  ];
  const players = order === 'ann-first' ? people : [people[1]!, people[0]!];
  return createSession({ players, hostId: 'h0', jokerRuleEnabled: true, pauseTimeLimitSec: null, waitForAll: false }, seededRng(7)).session;
}

test('9bc.D.5 the recording tags each person seat, the same way in every game, with no name or id', () => {
  const a = startRecording(tagged('ann-first'), { view: 'full', mode: 'local', app: '3.7.2', nowMs: 1, me: 'h0' });
  const b = startRecording(tagged('ben-first'), { view: 'full', mode: 'local', app: '3.7.2', nowMs: 2, me: 'h0' });
  assert.ok(a && b);
  const tags = (r: typeof a) => r.seats.map((s) => s.tag).sort();
  assert.deepEqual(tags(a), [TAG_ANN, TAG_BEN].sort());
  assert.deepEqual(tags(a), tags(b), 'same profiles, same tags, whatever the seat order');
  const text = JSON.stringify(a);
  assert.equal(text.includes('Ann') || text.includes('Ben'), false);
  assert.equal(text.includes('ann-profile-id-0001'), false);
});
