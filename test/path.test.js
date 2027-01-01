import assert from 'node:assert/strict';
import { test } from 'node:test';
import { angleTo, distanceBetween, turnBetween } from '../src/logic/geometry.js';
import { LEVELS } from '../src/logic/levels.js';
import { goalOf, halfWidthAt, isOutside, keepInside, middleAt, spotAround, strayFrom, stretchAt } from '../src/logic/path.js';
import { assertClose, BRIDGE, FORWARD, HALF_WIDTH, hold, movePuppy, quietWorld } from './helpers.js';

const [LEVEL] = Object.values(LEVELS);
const ANGLES = Array.from({ length: 24 }, (_, index) => (index * Math.PI) / 12 - 3);
const MIDDLE = BRIDGE.start + BRIDGE.length / 2;
const BANKS = [BRIDGE.start, BRIDGE.start + BRIDGE.length];

test('stretches follow one another to the goal', () => {
  const looks = LEVEL.stretches.map(({ start, length }) => stretchAt(LEVEL, start + length / 2).look);
  assert.deepEqual(looks, ['fence', 'meadow', 'road', 'bridge', 'grass', 'hill']);
  assert.equal(goalOf(LEVEL), LEVEL.stretches.reduce((sum, { length }) => sum + length, 0));
  assert.equal(stretchAt(LEVEL, goalOf(LEVEL) + 1).look, 'hill');
  assert.equal(stretchAt(LEVEL, -1).look, 'fence');
});

test('the path tapers into a narrow stretch and back out', () => {
  const { start, length, halfWidth } = BRIDGE;
  assert.equal(halfWidthAt(LEVEL, start), halfWidth);
  assert.equal(halfWidthAt(LEVEL, start + length), halfWidth);
  assert.equal(halfWidthAt(LEVEL, start - 1), halfWidth + 1);
  assert.equal(halfWidthAt(LEVEL, start + length + 1), halfWidth + 1);
  assert.equal(halfWidthAt(LEVEL, start - 20), HALF_WIDTH);
  assert.equal(halfWidthAt(LEVEL, -20), HALF_WIDTH);
});

test('the path wanders both ways and bends gently', () => {
  const middles = Array.from({ length: goalOf(LEVEL) }, (_, y) => middleAt(LEVEL, y));
  assert.ok(Math.min(...middles) < -3 && Math.max(...middles) > 3);
  assert.ok(middles.slice(1).every((x, y) => Math.abs(x - middles[y]) < 1));
});

test('the path runs straight at the fence, the bridge, the goal, and Mother', () => {
  for (const y of [-5, 0, LEVEL.stretches[0].length, ...BANKS, MIDDLE, goalOf(LEVEL), goalOf(LEVEL) + 50]) {
    assert.equal(middleAt(LEVEL, y), 0);
  }
  for (const y of [-5, 5, 10, 50]) assert.equal(middleAt(LEVELS[4], y), 0);
});

test('he strays only past the edge of the bent path', () => {
  for (const y of [30, 78, 110, MIDDLE, 250]) {
    const [middle, halfWidth] = [middleAt(LEVEL, y), halfWidthAt(LEVEL, y)];
    for (const side of [-1, 1]) {
      assertClose(strayFrom(LEVEL, { x: middle + side * halfWidth, y }), 0);
      assertClose(strayFrom(LEVEL, { x: middle + side * (halfWidth + 5), y }), 5);
    }
  }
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
    const center = { x: 2, y: MIDDLE };
    const spot = spotAround(LEVEL, center, angle, 14);
    assertClose(distanceBetween(center, spot), 14);
    assert.ok(Math.abs(spot.x) <= BRIDGE.halfWidth);
    assert.equal(spot.y > MIDDLE, Math.cos(angle) > 0);
  }
});

test('a spot near the bank keeps its distance and stays dry', () => {
  for (const y of BANKS) {
    for (const angle of ANGLES) {
      const center = { x: 20, y };
      const spot = spotAround(LEVEL, center, angle, 14);
      assertClose(distanceBetween(center, spot), 14);
      assert.ok(!isOutside(LEVEL, spot));
    }
  }
});

test('only the fence and the bridge have walls', () => {
  const walled = LEVEL.stretches.filter(({ start, length }) => isOutside(LEVEL, { x: 50, y: start + length / 2 }));
  assert.deepEqual(walled.map(({ look }) => look), ['fence', 'bridge']);
});

test('a bank stops him and slides him to the bridge', () => {
  const [near, far] = BANKS;
  assert.deepEqual(keepInside(LEVEL, { x: 20, y: near + 1 }), { x: 19, y: near });
  assert.deepEqual(keepInside(LEVEL, { x: -20, y: far - 1 }), { x: -19, y: far });
  assert.deepEqual(keepInside(LEVEL, { x: 4, y: MIDDLE }), { x: BRIDGE.halfWidth, y: MIDDLE });
  const world = quietWorld();
  movePuppy(world, { x: 20, y: near - 1 });
  hold(world, FORWARD, 10);
  assert.ok(world.puppy.y > near);
});
