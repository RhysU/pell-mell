import {
  BRISTLE_DRAG,
  BRISTLE_LIFE,
  BRISTLE_SPACING,
  CATERPILLAR_HEALTH,
  CATERPILLAR_RADIUS,
  CRAWL_SLANT,
  CRAWL_SPEED,
  HUMP_LAG,
  SHED_GAP,
  SHED_RANGE,
  SHED_SLOTS,
  SHED_SPEED,
} from './config.js';
import { angleTo, distanceBetween, placeAt, spotToward } from './geometry.js';
import { halfWidthAt, isAtWall, keepInside } from './path.js';
import { nextRandom } from './random.js';
import { fireShot } from './shots.js';
import { sin } from './trig.js';

export const caterpillar = {
  radius: CATERPILLAR_RADIUS,
  isInReach: () => true,
  step,
  bump: () => {},
};

// Crawl across his way, toward him first.
export function createCaterpillar(spot, puppy) {
  const side = spot.x < puppy.x ? 1 : -1;
  return {
    kind: 'caterpillar',
    ...placeAt(spot),
    facing: side * CRAWL_SLANT,
    health: CATERPILLAR_HEALTH,
    age: 0,
    hurt: 0,
    height: 0,
    lastHeight: 0,
    clock: SHED_GAP / 2,
  };
}

function step(world, caterpillar, elapsed) {
  crawl(world, caterpillar, elapsed);
  caterpillar.clock += elapsed;
  if (caterpillar.clock < SHED_GAP) return;
  caterpillar.clock -= SHED_GAP;
  if (distanceBetween(caterpillar, world.puppy) <= SHED_RANGE) shed(world, caterpillar, SHED_SPEED);
}

// Turn back at the edge of his way.
function crawl({ level, puppy }, caterpillar, elapsed) {
  Object.assign(caterpillar, keepInside(level, spotToward(caterpillar, caterpillar.facing, CRAWL_SPEED * elapsed)));
  const side = Math.sign(sin(caterpillar.facing));
  const strayed = (caterpillar.x - puppy.x) * side > halfWidthAt(level, caterpillar.y);
  const blocked = isAtWall(level, caterpillar) && caterpillar.x * side > 0;
  if (strayed || blocked) caterpillar.facing = -caterpillar.facing;
}

// Send a row of bristles at him, less one from its midst to let him through.
export function shed(world, foe, speed) {
  const course = angleTo(foe, world.puppy);
  const gap = 1 + Math.floor(nextRandom(world.random) * (SHED_SLOTS - 2));
  for (let slot = 0; slot < SHED_SLOTS; slot += 1) {
    const spread = (slot - (SHED_SLOTS - 1) / 2) * BRISTLE_SPACING * BRISTLE_DRAG;
    const flight = { kind: 'bristle', speed, life: BRISTLE_LIFE, pace: speed, course, spread, hump: slot * HUMP_LAG };
    if (slot !== gap) fireShot(world, foe, course, flight);
  }
}
