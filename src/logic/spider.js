import {
  CHASE_SHOT,
  CLIMB_TIME,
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
  SPIT_SPEED,
  SPITS,
} from './config.js';
import { angleTo, isBehind, placeAt } from './geometry.js';
import { landingSpot } from './leap.js';
import { nextRandom } from './random.js';
import { fireShot } from './shots.js';
import { spinWeb } from './webs.js';

const PHASES = { drop, hang, climb };

export const spider = {
  radius: SPIDER_RADIUS,
  isInReach: ({ height }) => height < SPIDER_REACH_HEIGHT,
  step,
  bump: () => {},
};

// Drop along the path, ahead at 0 or behind at pi.
export function createSpider(world, heading) {
  const spider = { kind: 'spider', heading, health: SPIDER_HEALTH, age: 0, hurt: 0 };
  startDrop(world, spider);
  return spider;
}

function step(world, spider, elapsed) {
  spider.clock += elapsed;
  spider.lastHeight = spider.height;
  PHASES[spider.phase](world, spider);
}

function startDrop(world, spider) {
  const { random } = world;
  const angle = spider.heading + (nextRandom(random) * 2 - 1) * DROP_VEER;
  const spot = landingSpot(world, angle, { time: DROP_TIME, near: DROP_NEAR, far: DROP_FAR });
  Object.assign(spider, placeAt(spot), {
    phase: 'drop',
    clock: 0,
    landX: spot.x,
    landY: spot.y,
    height: DROP_HEIGHT,
    lastHeight: DROP_HEIGHT,
  });
}

function drop(world, spider) {
  const left = Math.max(0, 1 - spider.clock / DROP_TIME);
  spider.height = DROP_HEIGHT * left;
  if (left > 0) return;
  Object.assign(spider, { phase: 'hang', clock: 0, spits: 0 });
  spinWeb(world, spider);
}

function hang(world, spider) {
  if (spider.clock < SPIT_GAP) return;
  spider.clock -= SPIT_GAP;
  spit(world, spider);
  spider.spits += 1;
  if (spider.spits === SPITS) Object.assign(spider, { phase: 'climb', clock: 0 });
}

function climb(world, spider) {
  spider.height = (DROP_HEIGHT * spider.clock) / CLIMB_TIME;
  if (spider.clock >= CLIMB_TIME) startDrop(world, spider);
}

// Spit faster from behind, so he cannot outrun it.
function spit(world, spider) {
  const { puppy } = world;
  const flight = isBehind(puppy, spider) ? CHASE_SHOT : { speed: SPIT_SPEED };
  for (let index = 0; index < SPIT_COUNT; index += 1) {
    const sweep = (index / (SPIT_COUNT - 1) - 0.5) * SPIT_FAN;
    fireShot(world, spider, angleTo(spider, puppy) + sweep, flight);
  }
}
