/**
 * 9bj.F (3.11.0): the Street Fighter Easter egg. Pure: the same names and seed always give the same clip.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eggClip, hash32, isEggName } from '../../src/audio/egg.ts';

test('Street Fighter names match, whole words, any case', () => {
  for (const name of ['Ryu', 'ryu', 'Ken', 'Chun-Li', 'Chun Li', 'ChunLi', 'M. Bison', 'E. Honda', 'Street Fighter', 'Sakura', 'Adon', 'Geki', 'Retsu', 'Zangief', 'Dee Jay', 'T. Hawk', 'Fei Long', 'Gouki', 'Nash', 'R. Mika', 'Rainbow Mika', 'Juni', 'Oro', 'Makoto', 'Crimson Viper', 'C. Viper', 'El Fuerte', 'Decapre', 'Rashid', 'F.A.N.G', 'FANG', 'Kolin', 'Falke', 'Kage', 'A.K.I.']) {
    assert.notEqual(eggClip(name, '1:a,b'), null, `${name} should match`);
  }
});

test('other names do not match (no partial words, no ordinary first names, no guests)', () => {
  for (const name of ['Kenny', 'Ryan', 'Vegan', 'Sam', 'Ben', 'Hondas', 'Kenneth', 'Nashville', 'Dan', 'Joe', 'Mike', 'Lee', 'Alex', 'Ed', 'Luke', 'Lily', 'Laura', 'Jamie', 'Rose', 'Guy', 'Karin', 'Hugo', 'Mika', 'Aki', 'Q', 'Terry Bogard', 'Tifa', 'Mai']) {
    assert.equal(eggClip(name, '1:a,b'), null, `${name} should not match`);
  }
});

test('a slapper without a Street Fighter name gives null, whatever the seed', () => {
  for (let s = 0; s < 50; s++) assert.equal(eggClip('Sam', `${s}:x`), null);
});

test('the same name and seed always give the same clip', () => {
  const a = eggClip('Ryu', '7:as,kh,qd');
  const b = eggClip('Ryu', '7:as,kh,qd');
  assert.equal(a, b);
  assert.notEqual(a, null);
});

test('hash32 is FNV-1a: a fixed value for a fixed string', () => {
  assert.equal(hash32(''), 0x811c9dc5);
  assert.equal(hash32('a'), 0xe40c292c);
});

test('200 different seeds reach all five clips', () => {
  const seen = new Set<string>();
  for (let s = 0; s < 200; s++) {
    const clip = eggClip('Ken', `3:card${s}`);
    if (clip) seen.add(clip);
  }
  assert.equal(seen.size, 5, `reached ${[...seen].join(', ')}`);
});

test('9bk: isEggName matches the same names as eggClip', () => {
  assert.equal(isEggName('Ryu'), true);
  assert.equal(isEggName('Kenny'), false);
  assert.equal(isEggName('Sam'), false);
});
