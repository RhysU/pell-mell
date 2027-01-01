import {
  CHASE_SHOT,
  DROP_FAR,
  DROP_HEIGHT,
  DROP_NEAR,
  DROP_TIME,
  DROP_VEER,
  SPIDER_HEALTH,
  SPIDER_RADIUS,
  SPIDER_REACH_HEIGHT,
  SPIT_COUNT,
  SPIT_FAN,
  SPIT_GAP,
  SPIT_RANGE,
  SPIT_SPEED,
} from './config.js';
import { angleTo, distanceBetween, isBehind, placeAt } from './geometry.js';
import { landingSpot } from './leap.js';
import { nextRandom } from './random.js';
import { fireShot } from './shots.js';
import { spinWeb } from './webs.js';

export const spider = {
  radius: SPIDER_RADIUS,
  isInReach: ({ height }) => height < SPIDER_REACH_HEIGHT,
  step,
  bump: () => {},
};

// Drop along the path, ahead at 0 or behind at pi. Veer aside, so he must turn to bark at it.
export function createSpider(world, heading) {
  const { random } = world;
  const side = nextRandom(random) < 0.5 ? -1 : 1;
  const veer = DROP_VEER.least + nextRandom(random) * (DROP_VEER.most - DROP_VEER.least);
  const spot = landingSpot(world, heading + side * veer, { time: DROP_TIME, near: DROP_NEAR, far: DROP_FAR });
  return {
    kind: 'spider',
    ...placeAt(spot),
    health: SPIDER_HEALTH,
    age: 0,
    hurt: 0,
    phase: 'drop',
    clock: 0,
    landX: spot.x,
    landY: spot.y,
    height: DROP_HEIGHT,
    lastHeight: DROP_HEIGHT,
    web: null,
  };
}

function step(world, spider, elapsed) {
  spider.clock += elapsed;
  spider.lastHeight = spider.height;
  if (spider.phase === 'drop') drop(world, spider);
  else hang(world, spider);
}

// Its strand lasts as long as it does.
function drop(world, spider) {
  const left = Math.max(0, 1 - spider.clock / DROP_TIME);
  spider.height = DROP_HEIGHT * left;
  if (left === 0) Object.assign(spider, { phase: 'hang', clock: 0, web: spinWeb(world, spider) });
}

function hang(world, spider) {
  if (spider.clock < SPIT_GAP) return;
  spider.clock -= SPIT_GAP;
  if (distanceBetween(spider, world.puppy) <= SPIT_RANGE) spit(world, spider);
}

// Spit faster from behind, so he cannot outrun it.
function spit(world, spider) {
  const { puppy } = world;
  const flight = isBehind(puppy, spider) ? CHASE_SHOT : { kind: 'fan', speed: SPIT_SPEED };
  for (let index = 0; index < SPIT_COUNT; index += 1) {
    const sweep = (index / (SPIT_COUNT - 1) - 0.5) * SPIT_FAN;
    fireShot(world, spider, angleTo(spider, puppy) + sweep, flight);
  }
}
