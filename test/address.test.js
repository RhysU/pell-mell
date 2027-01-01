import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readAddress, writeAddress } from '../src/address.js';

const rewrite = (search) => writeAddress(readAddress(search));
const USUAL = '?level=1&lives=3';

test('a bare address gets the level and the lives', () => {
  assert.equal(rewrite(''), USUAL);
});

test('good values stay', () => {
  for (const search of [USUAL, '?level=1&lives=9&music=0&effects=7&seed=7&shots=300&god&boss', '?level=2&lives=3']) assert.equal(rewrite(search), search);
  assert.equal(rewrite('?god=1&boss=true'), `${USUAL}&god&boss`);
});

test('bad values fall back to the defaults', () => {
  for (const name of ['level', 'lives', 'music', 'effects', 'seed', 'shots']) {
    for (const value of ['', '-1', '1.5', '1e3', '0x2', 'x', ' ', 'NaN', 'Infinity', '9'.repeat(400), '%', '<b>']) {
      assert.equal(rewrite(`?${name}=${value}`), USUAL);
    }
  }
  const others = ['level=0', 'level=4', 'lives=0', 'lives=10', 'music=101', 'god=0', 'boss=no', 'toString=1', 'level', '&&=', 'level=x&level=1'];
  for (const search of others) assert.equal(rewrite(`?${search}`), USUAL);
});
