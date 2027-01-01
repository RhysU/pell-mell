import {
  CHASE_SHOT,
  CROAK_ARMS,
  CROAK_BEAT,
  CROAK_BEATS,
  CROAK_GAP,
  CROAK_LEAD,
  CROAK_LIFE,
  CROAK_RANGE,
  CROAK_SPEED,
  CROAK_TURN,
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
    beats: 0,
    turn: 0,
    aim: 0,
    calling: false,
  };
}

const PHASES = { squat, croak, hop };

function step(world, toad, elapsed) {
  toad.clock += elapsed;
  toad.lastHeight = toad.height;
  PHASES[toad.phase](world, toad);
}

// Croak within earshot, or hop closer.
function squat(world, toad) {
  toad.calling = distanceBetween(toad, world.puppy) <= CROAK_RANGE;
  if (toad.clock < CROAK_GAP) return;
  if (toad.calling) startCroak(toad);
  else startHop(world, toad);
}

function startCroak(toad) {
  Object.assign(toad, { phase: 'croak', clock: 0, beats: 0 });
}

function croak(world, toad) {
  if (toad.clock < CROAK_BEAT) return;
  toad.clock -= CROAK_BEAT;
  croakBeat(world, toad, toad.beats);
  toad.beats += 1;
  if (toad.beats === CROAK_BEATS) startHop(world, toad);
}

// Fire one shot from each arm, faster from behind, so he cannot outrun them.
export function croakBeat(world, foe, beat) {
  if (beat === 0) windSpiral(world, foe);
  const flight = isBehind(world.puppy, foe) ? CHASE_SHOT : { kind: 'spiral', speed: CROAK_SPEED, life: CROAK_LIFE };
  const angle = foe.aim + beat * foe.turn;
  for (let arm = 0; arm < CROAK_ARMS; arm += 1) {
    fireShot(world, foe, angle + (arm / CROAK_ARMS) * 2 * Math.PI, flight);
  }
}

// Aim the first shot a little ahead of a moving puppy, then wind either way.
function windSpiral({ random, puppy }, foe) {
  foe.turn = nextRandom(random) < 0.5 ? -CROAK_TURN : CROAK_TURN;
  foe.aim = angleTo(foe, spotToward(puppy, puppy.facing, puppy.speed * CROAK_LEAD));
}

function startHop({ level, puppy }, toad) {
  const distance = clamp(distanceBetween(toad, puppy) - TOAD_NEAR_RANGE, 0, HOP_DISTANCE);
  toad.phase = 'hop';
  startLeap(toad, keepInside(level, spotToward(toad, angleTo(toad, puppy), distance)));
}

function hop(world, toad) {
  if (followArc(toad, HOP_TIME, HOP_HEIGHT)) Object.assign(toad, { phase: 'squat', clock: 0 });
}
