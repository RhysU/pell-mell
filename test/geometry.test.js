import { test } from 'node:test';
import { angleTo, launch, turnBetween } from '../src/logic/geometry.js';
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
