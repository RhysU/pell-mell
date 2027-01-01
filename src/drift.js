import { TICK } from './logic/config.js';
import { distanceBetween, fly, launch } from './logic/geometry.js';
import { createRandom, nextRandom } from './logic/random.js';
import { cos, sin } from './logic/trig.js';

const SPEED = 5;
export const AREA_AHEAD = 5;
export const AREA_RADIUS = 8;

// Keep harmless shots near the puppy, to load the renderer.
export function createDrift(count, puppy) {
  const random = createRandom(1);
  const center = areaCenter(puppy);
  return { random, shots: Array.from({ length: count }, () => createShot(random, center)) };
}

export function stepDrift({ random, shots }, puppy) {
  const center = areaCenter(puppy);
  for (const shot of shots) {
    fly(shot, TICK);
    if (distanceBetween(shot, center) > AREA_RADIUS) Object.assign(shot, createShot(random, center));
  }
}

function createShot(random, center) {
  const angle = nextRandom(random) * 2 * Math.PI;
  const distance = Math.sqrt(nextRandom(random)) * AREA_RADIUS;
  const direction = nextRandom(random) * 2 * Math.PI;
  const spot = {
    x: center.x + sin(angle) * distance,
    y: center.y + cos(angle) * distance,
  };
  return { kind: 'ring', ...launch(spot, direction, SPEED) };
}

function areaCenter({ x, y, facing }) {
  return {
    x: x + sin(facing) * AREA_AHEAD,
    y: y + cos(facing) * AREA_AHEAD,
  };
}
