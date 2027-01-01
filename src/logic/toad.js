import {
  CHASE_SHOT,
  CROAK_ARMS,
  CROAK_BEAT,
  CROAK_BEATS,
  CROAK_GAP,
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
  if (toad.calling) startCroak(world, toad);
  else startHop(world, toad);
}

// Wind the spiral either way, so an arm sweeps over the puppy midway.
function startCroak({ random, puppy }, toad) {
  const turn = nextRandom(random) < 0.5 ? -CROAK_TURN : CROAK_TURN;
  const aim = angleTo(toad, puppy) - turn * Math.floor(CROAK_BEATS / 2);
  Object.assign(toad, { phase: 'croak', clock: 0, beats: 0, turn, aim });
}

function croak(world, toad) {
  if (toad.clock < CROAK_BEAT) return;
  toad.clock -= CROAK_BEAT;
  spiral(world, toad);
  toad.beats += 1;
  if (toad.beats === CROAK_BEATS) startHop(world, toad);
}

// Fire one shot from each arm, faster from behind, so he cannot outrun them.
function spiral(world, toad) {
  const flight = isBehind(world.puppy, toad) ? CHASE_SHOT : { kind: 'spiral', speed: CROAK_SPEED, life: CROAK_LIFE };
  const angle = toad.aim + toad.beats * toad.turn;
  for (let arm = 0; arm < CROAK_ARMS; arm += 1) {
    fireShot(world, toad, angle + (arm / CROAK_ARMS) * 2 * Math.PI, flight);
  }
}

function startHop({ level, puppy }, toad) {
  const distance = clamp(distanceBetween(toad, puppy) - TOAD_NEAR_RANGE, 0, HOP_DISTANCE);
  toad.phase = 'hop';
  startLeap(toad, keepInside(level, spotToward(toad, angleTo(toad, puppy), distance)));
}

function hop(world, toad) {
  if (followArc(toad, HOP_TIME, HOP_HEIGHT)) Object.assign(toad, { phase: 'squat', clock: 0 });
}
