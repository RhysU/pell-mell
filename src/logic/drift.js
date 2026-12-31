import { SHOT_AREA_AHEAD, SHOT_AREA_RADIUS, SHOT_SPEED } from './config.js';
import { distanceBetween, fly, launch } from './geometry.js';
import { nextRandom } from './random.js';
import { cos, sin } from './trig.js';

export function createDrift({ random, puppy }, count) {
  const center = areaCenter(puppy);
  return Array.from({ length: count }, () => createShot(random, center));
}

export function moveDrift({ random, puppy, drift }, elapsed) {
  const center = areaCenter(puppy);
  for (const shot of drift) {
    fly(shot, elapsed);
    if (distanceBetween(shot, center) > SHOT_AREA_RADIUS) {
      Object.assign(shot, createShot(random, center));
    }
  }
}

function createShot(random, center) {
  const angle = nextRandom(random) * 2 * Math.PI;
  const distance = Math.sqrt(nextRandom(random)) * SHOT_AREA_RADIUS;
  const direction = nextRandom(random) * 2 * Math.PI;
  const spot = {
    x: center.x + sin(angle) * distance,
    y: center.y + cos(angle) * distance,
  };
  return launch(spot, direction, SHOT_SPEED);
}

function areaCenter({ x, y, facing }) {
  return {
    x: x + sin(facing) * SHOT_AREA_AHEAD,
    y: y + cos(facing) * SHOT_AREA_AHEAD,
  };
}
