import {
  BURST_COUNT,
  BURST_DELAY,
  BURST_SPEED,
  CHASE_SHOT,
  GRASSHOPPER_DISTANCE,
  GRASSHOPPER_HEALTH,
  GRASSHOPPER_RADIUS,
  GRASSHOPPER_REACH_HEIGHT,
  LAND_BEHIND_CHANCE,
  LAND_FAR,
  LAND_NEAR,
  LEAP_HEIGHT,
  LEAP_TIME,
  REST_TIME,
} from './config.js';
import { angleTo, isBehind, placeAt } from './geometry.js';
import { followArc, startLeap } from './leap.js';
import { keepInside, spotAround } from './path.js';
import { nextRandom } from './random.js';
import { fireRing } from './shots.js';
import { cos, sin } from './trig.js';

export const grasshopper = {
  radius: GRASSHOPPER_RADIUS,
  isInReach: ({ height }) => height < GRASSHOPPER_REACH_HEIGHT,
  step,
  bump: () => {},
};

export function createGrasshopper(world, behindChance = LAND_BEHIND_CHANCE) {
  const angle = landingAngle(world, behindChance);
  const grasshopper = {
    kind: 'grasshopper',
    ...placeAt(spotAround(world.level, world.puppy, angle, GRASSHOPPER_DISTANCE)),
    health: GRASSHOPPER_HEALTH,
    age: 0,
    hurt: 0,
    height: 0,
    lastHeight: 0,
  };
  leapTo(grasshopper, landingSpot(world, angle));
  return grasshopper;
}

function step(world, grasshopper, elapsed) {
  grasshopper.clock += elapsed;
  if (grasshopper.phase === 'leap') leap(grasshopper);
  else rest(world, grasshopper, elapsed);
}

function leap(grasshopper) {
  if (followArc(grasshopper, LEAP_TIME, LEAP_HEIGHT)) Object.assign(grasshopper, { phase: 'rest', clock: 0 });
}

// Wait a moment after landing, so a well aimed bark can stop the burst.
function rest(world, grasshopper, elapsed) {
  const { clock, height } = grasshopper;
  grasshopper.lastHeight = height;
  if (clock >= BURST_DELAY && clock - elapsed < BURST_DELAY) {
    burst(world, grasshopper);
  }
  if (clock < REST_TIME) return;
  leapTo(grasshopper, landingSpot(world, landingAngle(world, LAND_BEHIND_CHANCE)));
}

// Burst faster from behind, so he cannot outrun the ring.
function burst(world, grasshopper) {
  const flight = isBehind(world.puppy, grasshopper) ? CHASE_SHOT : { speed: BURST_SPEED };
  fireRing(world, grasshopper, BURST_COUNT, flight);
}

function leapTo(grasshopper, spot) {
  grasshopper.facing = angleTo(grasshopper, spot);
  grasshopper.phase = 'leap';
  startLeap(grasshopper, spot);
}

function landingAngle({ random, puppy }, behindChance) {
  const behind = nextRandom(random) < behindChance;
  return puppy.facing + (behind ? Math.PI : 0) + (nextRandom(random) - 0.5) * Math.PI;
}

// Lead a moving puppy, or he outruns every landing.
function landingSpot({ level, random, puppy }, angle) {
  const { x, y, facing, speed } = puppy;
  const stride = speed * LEAP_TIME;
  const ahead = keepInside(level, { x: x + sin(facing) * stride, y: y + cos(facing) * stride });
  return spotAround(level, ahead, angle, LAND_NEAR + nextRandom(random) * (LAND_FAR - LAND_NEAR));
}
