import {
  CHASE_SHOT,
  CROAK_COUNT,
  CROAK_GAP,
  CROAK_LIFE,
  CROAK_OPENING,
  CROAK_RANGE,
  CROAK_SPEED,
  CROAK_SWING,
  CROAKS,
  HOP_DISTANCE,
  HOP_HEIGHT,
  HOP_TIME,
  TOAD_HEALTH,
  TOAD_NEAR_RANGE,
  TOAD_RADIUS,
} from './config.js';
import { angleTo, clamp, distanceBetween, isBehind, placeAt, spotToward } from './geometry.js';
import { followArc, startLeap } from './leap.js';
import { keepInside } from './path.js';
import { nextRandom } from './random.js';
import { fireShot } from './shots.js';

export const toad = {
  radius: TOAD_RADIUS,
  isInReach: () => true,
  step,
  bump: () => {},
};

export function createToad(spot) {
  return {
    kind: 'toad',
    ...placeAt(spot),
    health: TOAD_HEALTH,
    age: 0,
    hurt: 0,
    height: 0,
    lastHeight: 0,
    phase: 'squat',
    clock: 0,
    croaks: 0,
    calling: false,
  };
}

function step(world, toad, elapsed) {
  toad.clock += elapsed;
  if (toad.phase === 'hop') hop(toad);
  else squat(world, toad);
}

function hop(toad) {
  if (followArc(toad, HOP_TIME, HOP_HEIGHT)) Object.assign(toad, { phase: 'squat', clock: 0, croaks: 0 });
}

// Croak a few times within earshot, then hop closer.
function squat(world, toad) {
  toad.lastHeight = toad.height;
  toad.calling = toad.croaks < CROAKS && distanceBetween(toad, world.puppy) <= CROAK_RANGE;
  if (toad.clock < CROAK_GAP) return;
  if (!toad.calling) return startHop(world, toad);
  toad.clock -= CROAK_GAP;
  toad.croaks += 1;
  croak(world, toad);
}

function startHop({ level, puppy }, toad) {
  const distance = clamp(distanceBetween(toad, puppy) - TOAD_NEAR_RANGE, 0, HOP_DISTANCE);
  toad.phase = 'hop';
  startLeap(toad, keepInside(level, spotToward(toad, angleTo(toad, puppy), distance)));
}

// Leave a gap in the ring near the puppy, for him to find.
function croak(world, toad) {
  const { random, puppy } = world;
  const gap = angleTo(toad, puppy) + (nextRandom(random) * 2 - 1) * CROAK_SWING;
  const flight = isBehind(puppy, toad) ? CHASE_SHOT : { speed: CROAK_SPEED, life: CROAK_LIFE };
  for (let index = 0; index < CROAK_COUNT; index += 1) {
    const share = index / (CROAK_COUNT - 1);
    fireShot(world, toad, gap + CROAK_OPENING / 2 + share * (2 * Math.PI - CROAK_OPENING), flight);
  }
}
