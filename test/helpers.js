import assert from 'node:assert/strict';
import { FOE_SHOT_LIFE, TICK_RATE, WALK_SHARE } from '../src/logic/config.js';
import { launch, placeAt } from '../src/logic/geometry.js';
import { LEVELS } from '../src/logic/levels.js';
import { createWorld, stepWorld } from '../src/logic/world.js';

export const HALF_WIDTH = LEVELS[1].stretches[0].halfWidth;
export const BRIDGE = LEVELS[1].stretches.find(({ look }) => look === 'bridge');
export const IDLE = { turn: 0, forward: 0, poky: false };
export const LEFT = { ...IDLE, turn: -1 };
export const RIGHT = { ...IDLE, turn: 1 };
export const FORWARD = { ...IDLE, forward: WALK_SHARE };
export const POKY = { ...IDLE, poky: true };

export function assertClose(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

// Put off the first foe for longer than any test runs.
export function quietWorld(options = {}) {
  const world = createWorld({ seed: 1, ...options });
  world.spawnClock = 1e6;
  return world;
}

export function hold(world, input, seconds, onTick = () => {}) {
  for (let tick = 0; tick < Math.round(seconds * TICK_RATE); tick += 1) {
    stepWorld(world, input);
    onTick(world);
  }
}

export function addShot(world, spot, angle = 0, speed = 0, kind = 'ring') {
  const traits = { bend: 0, gust: { x: 0, y: 0 } };
  const shot = { kind, from: 'test', ...launch(spot, angle, speed), life: FOE_SHOT_LIFE, missed: false, ...traits };
  world.shots.push(shot);
  return shot;
}

export function hushPuppy({ puppy }) {
  puppy.reload = 1e6;
}

export function movePuppy(world, spot) {
  Object.assign(world.puppy, placeAt(spot));
  world.progress = Math.max(world.progress, spot.y);
}
