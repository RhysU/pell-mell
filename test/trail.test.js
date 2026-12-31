import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CORRIDOR_HALF_WIDTH } from '../src/logic/config.js';
import { pawPrintsNear } from '../src/logic/trail.js';

test('prints are stable from call to call', () => {
  assert.deepEqual(pawPrintsNear(50, 20), pawPrintsNear(50, 20));
});

test('prints stay put as the puppy moves', () => {
  const overlap = (prints) => prints.filter(({ y }) => y >= 40 && y <= 60);
  const near = overlap(pawPrintsNear(50, 20));
  assert.ok(near.length > 0);
  assert.deepEqual(near, overlap(pawPrintsNear(57.3, 20)));
});

test('prints point ahead and stay in the corridor', () => {
  for (const { x, facing } of pawPrintsNear(500, 500)) {
    assert.ok(Math.abs(facing) < Math.PI / 8);
    assert.ok(Math.abs(x) < CORRIDOR_HALF_WIDTH);
  }
});

test('prints cover the range, on both feet, from the start', () => {
  const prints = pawPrintsNear(5, 20);
  assert.ok(prints.every(({ y }) => y >= 0 && y <= 25));
  assert.ok(prints.some(({ y }) => y < 1) && prints.some(({ y }) => y > 24));
  assert.equal(prints.some(({ left }) => left) && prints.some(({ left }) => !left), true);
});
