import {
  BURST_COUNT,
  BURST_SPEED,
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
import { angleTo, clampToCorridor, placeAt, spotAround } from './geometry.js';
import { nextRandom } from './random.js';
import { fireShot } from './shots.js';
import { cos, sin } from './trig.js';

export const grasshopper = {
  radius: GRASSHOPPER_RADIUS,
  isInReach: ({ height }) => height < GRASSHOPPER_REACH_HEIGHT,
  step,
  bump: () => {},
};

export function createGrasshopper({ random, puppy }) {
  const angle = landingAngle(random, puppy);
  const grasshopper = {
    kind: 'grasshopper',
    ...placeAt(spotAround(puppy, angle, GRASSHOPPER_DISTANCE)),
    health: GRASSHOPPER_HEALTH,
    age: 0,
    hurt: 0,
    height: 0,
    lastHeight: 0,
  };
  leapTo(grasshopper, landingSpot(random, puppy, angle));
  return grasshopper;
}

function step(world, grasshopper, elapsed) {
  grasshopper.lastHeight = grasshopper.height;
  grasshopper.clock += elapsed;
  if (grasshopper.phase === 'leap') leap(world, grasshopper);
  else rest(world, grasshopper);
}

function leap(world, grasshopper) {
  const { clock, fromX, fromY, landX, landY } = grasshopper;
  const share = Math.min(1, clock / LEAP_TIME);
  grasshopper.x = fromX + (landX - fromX) * share;
  grasshopper.y = fromY + (landY - fromY) * share;
  grasshopper.height = 4 * LEAP_HEIGHT * share * (1 - share);
  if (share === 1) land(world, grasshopper);
}

function land(world, grasshopper) {
  Object.assign(grasshopper, {
    x: grasshopper.landX,
    y: grasshopper.landY,
    phase: 'rest',
    clock: 0,
  });
  const phase = nextRandom(world.random);
  for (let index = 0; index < BURST_COUNT; index += 1) {
    const angle = ((index + phase) / BURST_COUNT) * 2 * Math.PI;
    fireShot(world, grasshopper, angle, BURST_SPEED);
  }
}

function rest({ random, puppy }, grasshopper) {
  if (grasshopper.clock < REST_TIME) return;
  leapTo(grasshopper, landingSpot(random, puppy, landingAngle(random, puppy)));
}

function leapTo(grasshopper, spot) {
  Object.assign(grasshopper, {
    facing: angleTo(grasshopper, spot),
    phase: 'leap',
    clock: 0,
    fromX: grasshopper.x,
    fromY: grasshopper.y,
    landX: spot.x,
    landY: spot.y,
  });
}

function landingAngle(random, { facing }) {
  const behind = nextRandom(random) < LAND_BEHIND_CHANCE;
  return facing + (behind ? Math.PI : 0) + (nextRandom(random) - 0.5) * Math.PI;
}

// Lead a moving puppy, or he outruns every landing.
function landingSpot(random, { x, y, facing, speed }, angle) {
  const stride = speed * LEAP_TIME;
  const ahead = { x: clampToCorridor(x + sin(facing) * stride), y: y + cos(facing) * stride };
  return spotAround(ahead, angle, LAND_NEAR + nextRandom(random) * (LAND_FAR - LAND_NEAR));
}
