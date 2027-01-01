import {
  BOSS_DISTANCE,
  BRACE_TIME,
  CHARGE_SPEED,
  CHARGE_TIME,
  CHASE_LEAD,
  CHASE_RANGE,
  CRUMB_COUNT,
  CRUMB_SPEED,
  MERCY_TIME,
  POUNCE_HEIGHT,
  POUNCE_TIME,
  PROWL_DISTANCE,
  PROWL_SPEED,
  PROWL_SWING,
  PROWL_TIME,
  SIBLING_RADIUS,
  SIBLING_REACH_HEIGHT,
} from './config.js';
import { DESSERTS } from './desserts.js';
import { angleTo, distanceBetween, placeAt, spotToward } from './geometry.js';
import { shovePuppy } from './hindrance.js';
import { followArc, startLeap } from './leap.js';
import { goalOf } from './path.js';
import { nextRandom } from './random.js';
import { fireRing } from './shots.js';

const PHASES = { prowl, volley, pounce, brace, charge };

export const sibling = {
  radius: SIBLING_RADIUS,
  isInReach: ({ height }) => height < SIBLING_REACH_HEIGHT,
  step,
  bump: shove,
};

// Start him across the puppy's aim, so standing to shoot misses.
export function createSibling(world) {
  const { level, puppy } = world;
  const spot = { x: puppy.x, y: goalOf(level) + BOSS_DISTANCE };
  const sibling = {
    kind: 'sibling',
    ...placeAt(spot),
    facing: Math.PI,
    dessert: level.dessert,
    health: level.bossHealth,
    age: 0,
    hurt: 0,
    height: 0,
    lastHeight: 0,
    phase: 'prowl',
    clock: 0,
    round: 0,
  };
  pickProwl(world, sibling);
  return sibling;
}

function step(world, sibling, elapsed) {
  sibling.clock += elapsed;
  PHASES[sibling.phase](world, sibling, elapsed);
}

// Hold off a while when the blanket blinds him.
function prowl(world, sibling, elapsed) {
  if (distanceBetween(sibling, world.puppy) > CHASE_RANGE) return headOff(world, sibling);
  stroll(world, sibling, elapsed);
  if (sibling.clock < (world.puppy.blanketed ? MERCY_TIME : PROWL_TIME)) return;
  sibling.facing = angleTo(sibling, world.puppy);
  attack(world, sibling);
}

function attack(world, sibling) {
  const choice = nextAttack(world, sibling);
  if (choice === 'pounce') startPounce(sibling, world.puppy);
  else if (choice === 'shove') Object.assign(sibling, { phase: 'brace', clock: 0 });
  else Object.assign(sibling, { phase: 'volley', attack: choice, clock: 0, thrown: 0 });
}

// Shoot like one of the level's monsters, picked by chance.
function nextAttack({ random }, sibling) {
  const { routine, patterns } = DESSERTS[sibling.dessert];
  const choice = routine[sibling.round % routine.length];
  sibling.round += 1;
  return choice === 'shoot' ? patterns[Math.floor(nextRandom(random) * patterns.length)] : choice;
}

function stroll(world, sibling, elapsed) {
  const stride = PROWL_SPEED * elapsed;
  if (distanceBetween(sibling, sibling.prowlTo) <= stride) {
    pickProwl(world, sibling);
    return;
  }
  sibling.facing = angleTo(sibling, sibling.prowlTo);
  Object.assign(sibling, spotToward(sibling, sibling.facing, stride));
}

// Circle the puppy either way, so his aim must follow.
function pickProwl({ random, puppy }, sibling) {
  const side = nextRandom(random) < 0.5 ? -1 : 1;
  const swing = PROWL_SWING.least + nextRandom(random) * (PROWL_SWING.most - PROWL_SWING.least);
  sibling.prowlTo = spotToward(puppy, angleTo(puppy, sibling) + side * swing, PROWL_DISTANCE);
}

// Keep moving as he shoots and throws.
function volley(world, sibling, elapsed) {
  const { count, gap, launch } = DESSERTS[sibling.dessert].volleys[sibling.attack];
  stroll(world, sibling, elapsed);
  if (sibling.clock < gap) return;
  sibling.clock -= gap;
  launch(world, sibling, sibling.thrown);
  sibling.thrown += 1;
  if (sibling.thrown === count) startProwl(world, sibling);
}

// Land in front of a puppy who runs off.
function headOff({ puppy }, sibling) {
  startPounce(sibling, spotToward(puppy, puppy.course, puppy.speed * POUNCE_TIME + CHASE_LEAD));
}

function startPounce(sibling, spot) {
  sibling.phase = 'pounce';
  sibling.facing = angleTo(sibling, spot);
  startLeap(sibling, spot);
}

function pounce(world, sibling) {
  if (!followArc(sibling, POUNCE_TIME, POUNCE_HEIGHT)) return;
  fireRing(world, sibling, CRUMB_COUNT, { speed: CRUMB_SPEED });
  startProwl(world, sibling);
}

// Crouch before the charge, so he can step aside.
function brace({ puppy }, sibling) {
  sibling.facing = angleTo(sibling, puppy);
  if (sibling.clock >= BRACE_TIME) Object.assign(sibling, { phase: 'charge', clock: 0 });
}

function charge(world, sibling, elapsed) {
  Object.assign(sibling, spotToward(sibling, sibling.facing, CHARGE_SPEED * elapsed));
  if (sibling.clock >= CHARGE_TIME) startProwl(world, sibling);
}

function shove(world, sibling) {
  if (sibling.phase !== 'charge') return;
  shovePuppy(world, sibling);
  startProwl(world, sibling);
}

function startProwl(world, sibling) {
  pickProwl(world, sibling);
  Object.assign(sibling, { phase: 'prowl', clock: 0 });
}
