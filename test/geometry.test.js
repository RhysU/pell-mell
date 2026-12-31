import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CORRIDOR_HALF_WIDTH } from '../src/logic/config.js';
import { angleTo, distanceBetween, launch, spotAround, turnBetween } from '../src/logic/geometry.js';
import { assertClose } from './helpers.js';

const ANGLES = Array.from({ length: 24 }, (_, index) => (index * Math.PI) / 12 - 3);

test('a turn is the shortest way round', () => {
  assertClose(turnBetween(0.2, 0.5), 0.3);
  assertClose(turnBetween(0.5, 0.2), -0.3);
  assertClose(turnBetween(3, -3), 2 * Math.PI - 6);
  assertClose(turnBetween(1, 1 + 4 * Math.PI), 0);
});

test('a launch flies toward its angle', () => {
  for (const angle of ANGLES) {
    const { x, y, vx, vy } = launch({ x: 2, y: 5 }, angle, 3);
    assertClose(Math.hypot(vx, vy), 3);
    assertClose(turnBetween(angle, angleTo({ x, y }, { x: x + vx, y: y + vy })), 0);
  }
});

test('a spot in the open lies at its angle and distance', () => {
  for (const angle of ANGLES) {
    const center = { x: 1, y: 50 };
    const spot = spotAround(center, angle, 2);
    assertClose(distanceBetween(center, spot), 2);
    assertClose(turnBetween(angle, angleTo(center, spot)), 0);
  }
});

test('a spot past a wall slides along it, keeping its distance and side', () => {
  for (const angle of ANGLES) {
    const center = { x: 4, y: 50 };
    const spot = spotAround(center, angle, 14);
    assertClose(distanceBetween(center, spot), 14);
    assert.ok(Math.abs(spot.x) <= CORRIDOR_HALF_WIDTH);
    assert.equal(spot.y > 50, Math.cos(angle) > 0);
  }
});
