import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRandom, nextRandom } from '../src/logic/random.js';

function draw(random, count) {
  return Array.from({ length: count }, () => nextRandom(random));
}

test('same seed repeats and different seeds differ', () => {
  assert.deepEqual(draw(createRandom(7), 100), draw(createRandom(7), 100));
  assert.notDeepEqual(draw(createRandom(7), 100), draw(createRandom(8), 100));
});

test('numbers fill [0, 1) evenly', () => {
  const numbers = draw(createRandom(1), 10000);
  assert.ok(numbers.every((number) => number >= 0 && number < 1));
  const mean = numbers.reduce((sum, number) => sum + number) / numbers.length;
  assert.ok(Math.abs(mean - 0.5) < 0.02);
});

test('a copied state continues the same sequence', () => {
  const random = createRandom(3);
  draw(random, 10);
  const copy = structuredClone(random);
  assert.deepEqual(draw(copy, 10), draw(random, 10));
});
