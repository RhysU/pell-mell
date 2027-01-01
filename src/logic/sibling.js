import { ARMS } from './arms.js';
import {
  APPROACH_ANGLE,
  APPROACH_DISTANCE,
  APPROACH_SPEED,
  BRACE_TIME,
  CHARGE_SPEED,
  CHARGE_TIME,
  CHASE_LEAD,
  CHASE_RANGE,
  CRUMB_COUNT,
  CRUMB_SPEED,
  ENCORE_CHANCE,
  HERD_TURN,
  LANE_ANGLE,
  MERCY_TIME,
  PAIR_PROWL_TIME,
  POUNCE_HEIGHT,
  POUNCE_TIME,
  PROWL_DISTANCE,
  PROWL_SPEED,
  PROWL_SWING,
  PROWL_TIME,
  SIBLING_RADIUS,
  SIBLING_REACH_HEIGHT,
} from './config.js';
import { createFoe } from './foe.js';
import { angleTo, clamp, distanceBetween, spotToward, turnBetween } from './geometry.js';
import { shovePuppy } from './hindrance.js';
import { followArc, startLeap } from './leap.js';
import { between, nextRandom, pickFrom, pickSide } from './random.js';
import { fireRing } from './shots.js';

const PHASES = { approach, prowl, volley, pounce, brace, charge };

export const sibling = {
  radius: SIBLING_RADIUS,
  reachHeight: SIBLING_REACH_HEIGHT,
  step,
  bump: shove,
};

// Bring a lone one in from either side, and a pair from both.
export function createSiblings(world) {
  const { siblings } = world.level;
  const hands = siblings.length > 1 ? dealPatterns(world) : siblings.map((name) => ARMS[name].patterns);
  return siblings.map((name, index) => createSibling(world, name, index - (siblings.length - 1) / 2, hands[index]));
}

// Deal a pair one pattern each, afresh each life, so a shot tells who fired.
function dealPatterns({ level, random }) {
  const swap = nextRandom(random) < 0.5;
  const hands = level.siblings.map((name, index) => [ARMS[name].patterns[index]]);
  return swap ? hands.reverse() : hands;
}

// Keep a pair apart by lane.
function createSibling(world, name, lane, patterns) {
  const { level, puppy, random } = world;
  const side = Math.sign(lane) || pickSide(random);
  const spot = spotToward(puppy, puppy.facing + side * APPROACH_ANGLE, APPROACH_DISTANCE);
  const facing = angleTo(spot, puppy);
  return createFoe('sibling', spot, {
    facing, name, lane, patterns, health: level.bossHealth, phase: 'approach', round: 0,
  });
}

function step(world, sibling, elapsed) {
  sibling.clock += elapsed;
  PHASES[sibling.phase](world, sibling, elapsed);
}

// Run up to the puppy, then start to circle him. A pair arrives together, and staggers its attacks.
function approach(world, sibling, elapsed) {
  const { puppy } = world;
  sibling.facing = angleTo(sibling, puppy);
  Object.assign(sibling, spotToward(sibling, sibling.facing, APPROACH_SPEED * elapsed));
  if (distanceBetween(sibling, puppy) > PROWL_DISTANCE) return;
  startProwl(world, sibling);
  sibling.clock = sibling.lane;
}

function prowl(world, sibling, elapsed) {
  if (distanceBetween(sibling, world.puppy) > CHASE_RANGE) return headOff(world, sibling);
  stroll(world, sibling, elapsed);
  if (sibling.clock < restOf(world)) return;
  sibling.facing = angleTo(sibling, world.puppy);
  attack(world, sibling);
}

// Hold off a while when the blanket blinds him. Rest longer as a pair, so the last one left presses harder.
function restOf({ puppy, foes }) {
  if (puppy.blanketed) return MERCY_TIME;
  return foes.length > 1 ? PAIR_PROWL_TIME : PROWL_TIME;
}

function attack(world, sibling) {
  const choice = nextAttack(world, sibling);
  if (choice === 'pounce') startPounce(sibling, world.puppy);
  else if (choice === 'shove') Object.assign(sibling, { phase: 'brace', clock: 0 });
  else Object.assign(sibling, { phase: 'volley', attack: choice, clock: 0, thrown: 0 });
}

// Shoot for an encore, or now and then spray cream again.
function nextAttack({ random }, sibling) {
  const { routine } = ARMS[sibling.name];
  const choice = routine[sibling.round % routine.length];
  sibling.round += 1;
  if (choice === 'encore' && nextRandom(random) < ENCORE_CHANCE) return 'cream';
  return choice === 'shoot' || choice === 'encore' ? pickFrom(random, sibling.patterns) : choice;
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
  const swing = pickSide(random) * between(random, PROWL_SWING.least, PROWL_SWING.most);
  sibling.prowlTo = spotToward(puppy, angleTo(puppy, sibling) + swing, ARMS[sibling.name].distance);
}

// Keep moving as he shoots and throws.
function volley(world, sibling, elapsed) {
  const { count, gap, launch } = ARMS[sibling.name].volleys[sibling.attack];
  stroll(world, sibling, elapsed);
  if (sibling.clock < gap) return;
  sibling.clock -= gap;
  launch(world, sibling, sibling.thrown);
  sibling.thrown += 1;
  if (sibling.thrown === count) startProwl(world, sibling);
}

// Land in front of a puppy who runs off.
function headOff({ puppy }, sibling) {
  startPounce(sibling, spotToward(puppy, puppy.course + sibling.lane * LANE_ANGLE, puppy.speed * POUNCE_TIME + CHASE_LEAD));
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
  shovePuppy(world, ARMS[sibling.name].herds ? herdFrom(world, sibling) : sibling);
  startProwl(world, sibling);
}

// Bend the shove toward the nearest mire.
function herdFrom({ puppy, patches }, sibling) {
  const mires = patches.filter(({ kind }) => kind === 'mire');
  if (mires.length === 0) return sibling;
  const nearest = mires.reduce((a, b) => (distanceBetween(a, puppy) <= distanceBetween(b, puppy) ? a : b));
  const away = angleTo(sibling, puppy);
  const bend = clamp(turnBetween(away, angleTo(puppy, nearest)), -HERD_TURN, HERD_TURN);
  return spotToward(puppy, away + bend + Math.PI, 1);
}

function startProwl(world, sibling) {
  pickProwl(world, sibling);
  Object.assign(sibling, { phase: 'prowl', clock: 0 });
}
