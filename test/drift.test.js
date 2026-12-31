import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AREA_AHEAD, AREA_RADIUS, createDrift, stepDrift } from '../src/drift.js';
import { RUN_SPEED, TICK } from '../src/logic/config.js';
import { createPuppy } from '../src/logic/puppy.js';

test('drifting shots move and stay near a running puppy', () => {
  const puppy = createPuppy();
  const { random, shots } = createDrift(20, puppy);
  for (let tick = 0; tick < 300; tick += 1) {
    puppy.y += RUN_SPEED * TICK;
    stepDrift({ random, shots }, puppy);
    for (const { x, y } of shots) {
      assert.ok(Math.hypot(x - puppy.x, y - puppy.y) <= AREA_AHEAD + AREA_RADIUS + 1e-9);
    }
  }
  assert.ok(shots.some(({ x, y, lastX, lastY }) => x !== lastX || y !== lastY));
});

test('a recycled drifting shot starts at rest in its new place', () => {
  const puppy = createPuppy();
  const drift = createDrift(1, puppy);
  const [shot] = drift.shots;
  Object.assign(shot, { x: 0, y: 100 });
  stepDrift(drift, puppy);
  assert.ok(shot.y < 20);
  assert.deepEqual([shot.lastX, shot.lastY], [shot.x, shot.y]);
});
