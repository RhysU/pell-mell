import {
  CHASE_SHOT,
  DART_LEAD,
  DART_SPEED,
  DART_TIME,
  LIZARD_BERTH,
  LIZARD_DISTANCE,
  LIZARD_HEALTH,
  LIZARD_RADIUS,
  LIZARD_STOP_ANGLE,
  POISE_TIME,
  SNAP_COUNT,
  SNAP_FAN,
  SNAP_SPEED,
  SNAP_TIME,
} from './config.js';
import { angleTo, distanceBetween, isBehind, placeAt, spotToward, turnBetween } from './geometry.js';
import { keepInside } from './path.js';
import { nextRandom } from './random.js';
import { fireShot } from './shots.js';

export const lizard = {
  radius: LIZARD_RADIUS,
  isInReach: () => true,
  step,
  bump: () => {},
};

export function createLizard({ random, puppy }, spot) {
  const lizard = {
    kind: 'lizard',
    ...placeAt(spot),
    facing: angleTo(spot, puppy),
    health: LIZARD_HEALTH,
    age: 0,
    hurt: 0,
  };
  startDart(random, lizard);
  return lizard;
}

// Circle either way, to one side or the other of his tail.
function startDart(random, lizard) {
  const side = nextRandom(random) < 0.5 ? -1 : 1;
  const berth = (nextRandom(random) * 2 - 1) * LIZARD_BERTH;
  Object.assign(lizard, { phase: 'dart', clock: 0, side, berth });
}

function step(world, lizard, elapsed) {
  lizard.clock += elapsed;
  if (lizard.phase === 'dart') dart(world, lizard, elapsed);
  else poise(world, lizard, elapsed);
}

// Run around the puppy until well behind him, or out of breath.
function dart({ level, puppy }, lizard, elapsed) {
  const bearing = angleTo(puppy, lizard);
  const spot = spotToward(puppy, bearing + lizard.side * DART_LEAD, LIZARD_DISTANCE);
  lizard.facing = angleTo(lizard, spot);
  Object.assign(lizard, keepInside(level, spotToward(lizard, lizard.facing, DART_SPEED * elapsed)));
  const isBack = Math.abs(turnBetween(puppy.facing + Math.PI + lizard.berth, bearing)) < LIZARD_STOP_ANGLE;
  const isNear = distanceBetween(lizard, puppy) < LIZARD_DISTANCE + 1;
  if ((isBack && isNear) || lizard.clock >= DART_TIME) Object.assign(lizard, { phase: 'poise', clock: 0 });
}

// Hold still before the snap and after it, so a quick spin can catch him.
function poise(world, lizard, elapsed) {
  const { clock } = lizard;
  lizard.facing = angleTo(lizard, world.puppy);
  if (clock >= SNAP_TIME && clock - elapsed < SNAP_TIME) snap(world, lizard);
  if (clock >= POISE_TIME) startDart(world.random, lizard);
}

// Snap faster from behind, so he cannot outrun it.
export function snap(world, foe) {
  const { puppy } = world;
  const flight = isBehind(puppy, foe) ? CHASE_SHOT : { kind: 'fan', speed: SNAP_SPEED };
  for (let index = 0; index < SNAP_COUNT; index += 1) {
    const sweep = (index / (SNAP_COUNT - 1) - 0.5) * SNAP_FAN;
    fireShot(world, foe, angleTo(foe, puppy) + sweep, flight);
  }
}
