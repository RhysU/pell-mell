import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARENA_DEPTH, ARENA_HALF_WIDTH } from '../src/logic/config.js';
import { angleTo, distanceBetween, turnBetween } from '../src/logic/geometry.js';
import { LEVELS } from '../src/logic/levels.js';
import { clampToArena, goalOf, halfWidthAt, spotAround, stretchAt } from '../src/logic/path.js';
import { assertClose, HALF_WIDTH } from './helpers.js';

const [LEVEL] = Object.values(LEVELS);
const ANGLES = Array.from({ length: 24 }, (_, index) => (index * Math.PI) / 12 - 3);
const NARROW = LEVEL.stretches.find(({ halfWidth }) => halfWidth < HALF_WIDTH);

test('stretches follow one another to the goal', () => {
  const looks = LEVEL.stretches.map(({ start, length }) => stretchAt(LEVEL, start + length / 2).look);
  assert.deepEqual(looks, ['fence', 'meadow', 'road', 'bridge', 'grass', 'hill']);
  assert.equal(goalOf(LEVEL), LEVEL.stretches.reduce((sum, { length }) => sum + length, 0));
  assert.equal(stretchAt(LEVEL, goalOf(LEVEL) + 1).look, 'hill');
  assert.equal(stretchAt(LEVEL, -1).look, 'fence');
});

test('the path tapers into a narrow stretch and back out', () => {
  const { start, length, halfWidth } = NARROW;
  assert.equal(halfWidthAt(LEVEL, start), halfWidth);
  assert.equal(halfWidthAt(LEVEL, start + length), halfWidth);
  assert.equal(halfWidthAt(LEVEL, start - 1), halfWidth + 1);
  assert.equal(halfWidthAt(LEVEL, start + length + 1), halfWidth + 1);
  assert.equal(halfWidthAt(LEVEL, start - 20), HALF_WIDTH);
  assert.equal(halfWidthAt(LEVEL, -20), HALF_WIDTH);
});

test('the arena bounds both ways', () => {
  const goal = goalOf(LEVEL);
  assert.deepEqual(clampToArena(LEVEL, { x: 50, y: goal + 50 }), { x: ARENA_HALF_WIDTH, y: goal + ARENA_DEPTH });
  assert.deepEqual(clampToArena(LEVEL, { x: 1, y: 0 }), { x: 1, y: goal });
});

test('a spot in the open lies at its angle and distance', () => {
  for (const angle of ANGLES) {
    const center = { x: 1, y: 50 };
    const spot = spotAround(LEVEL, center, angle, 2);
    assertClose(distanceBetween(center, spot), 2);
    assertClose(turnBetween(angle, angleTo(center, spot)), 0);
  }
});

test('a spot past a wall slides along it, keeping its distance and side', () => {
  for (const angle of ANGLES) {
    const center = { x: 4, y: 50 };
    const spot = spotAround(LEVEL, center, angle, 14);
    assertClose(distanceBetween(center, spot), 14);
    assert.ok(Math.abs(spot.x) <= HALF_WIDTH);
    assert.equal(spot.y > 50, Math.cos(angle) > 0);
  }
});

test('a spot stays on the path where it narrows', () => {
  for (const angle of ANGLES) {
    const spot = spotAround(LEVEL, { x: 5, y: NARROW.start - 8 }, angle, 14);
    assert.ok(Math.abs(spot.x) <= halfWidthAt(LEVEL, spot.y));
  }
});
