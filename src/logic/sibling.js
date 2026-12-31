import {
  ARENA_DEPTH,
  BERRY_COUNT,
  BERRY_GAP,
  BERRY_SCATTER,
  BLANKET_SPEED,
  BLANKET_WINDUP,
  CREAM_COUNT,
  CREAM_FAN,
  CREAM_GAP,
  CREAM_SPEED,
  CRUMB_COUNT,
  CRUMB_SPEED,
  MERCY_TIME,
  POUNCE_HEIGHT,
  POUNCE_TIME,
  PROWL_DISTANCE,
  PROWL_SPEED,
  PROWL_TIME,
  SIBLING_HEALTH,
  SIBLING_RADIUS,
  SIBLING_REACH_HEIGHT,
} from './config.js';
import { lobBerry } from './berries.js';
import { angleTo, distanceBetween, placeAt } from './geometry.js';
import { followArc, startLeap } from './leap.js';
import { clampToArena, goalOf, spotAround } from './path.js';
import { nextRandom } from './random.js';
import { fireRing, fireShot } from './shots.js';
import { cos, sin } from './trig.js';

const PHASES = { prowl, volley, pounce };
const VOLLEYS = {
  berries: { count: BERRY_COUNT, gap: BERRY_GAP, launch: throwBerry },
  cream: { count: CREAM_COUNT, gap: CREAM_GAP, launch: sprayCream },
  blanket: { count: 1, gap: BLANKET_WINDUP, launch: throwBlanket },
};
const ROUTINE = ['berries', 'pounce', 'cream', 'berries', 'pounce', 'blanket'];

export const sibling = {
  radius: SIBLING_RADIUS,
  isInReach: ({ height }) => height < SIBLING_REACH_HEIGHT,
  step,
  bump: () => {},
};

export function createSibling({ level }) {
  const spot = { x: 0, y: goalOf(level) + ARENA_DEPTH * 0.8 };
  return {
    kind: 'sibling',
    ...placeAt(spot),
    facing: Math.PI,
    health: SIBLING_HEALTH,
    age: 0,
    hurt: 0,
    height: 0,
    lastHeight: 0,
    phase: 'prowl',
    clock: 0,
    round: 0,
    prowlTo: spot,
  };
}

function step(world, sibling, elapsed) {
  sibling.clock += elapsed;
  PHASES[sibling.phase](world, sibling, elapsed);
}

// Hold off a while when the blanket blinds him.
function prowl(world, sibling, elapsed) {
  stroll(world, sibling, elapsed);
  if (sibling.clock < (world.puppy.blanketed ? MERCY_TIME : PROWL_TIME)) return;
  const attack = ROUTINE[sibling.round % ROUTINE.length];
  sibling.round += 1;
  sibling.facing = angleTo(sibling, world.puppy);
  if (attack === 'pounce') startPounce(world, sibling);
  else Object.assign(sibling, { phase: 'volley', attack, clock: 0, thrown: 0 });
}

function stroll(world, sibling, elapsed) {
  const stride = PROWL_SPEED * elapsed;
  if (distanceBetween(sibling, sibling.prowlTo) <= stride) {
    pickProwl(world, sibling);
    return;
  }
  sibling.facing = angleTo(sibling, sibling.prowlTo);
  sibling.x += sin(sibling.facing) * stride;
  sibling.y += cos(sibling.facing) * stride;
}

function pickProwl({ level, random, puppy }, sibling) {
  const angle = nextRandom(random) * 2 * Math.PI;
  sibling.prowlTo = clampToArena(level, spotAround(level, puppy, angle, PROWL_DISTANCE));
}

function volley(world, sibling) {
  const { count, gap, launch } = VOLLEYS[sibling.attack];
  if (sibling.clock < gap) return;
  sibling.clock -= gap;
  launch(world, sibling, sibling.thrown);
  sibling.thrown += 1;
  if (sibling.thrown === count) startProwl(world, sibling);
}

function startPounce({ level, puppy }, sibling) {
  sibling.phase = 'pounce';
  startLeap(sibling, clampToArena(level, puppy));
}

function pounce(world, sibling) {
  if (!followArc(sibling, POUNCE_TIME, POUNCE_HEIGHT)) return;
  fireRing(world, sibling, CRUMB_COUNT, CRUMB_SPEED);
  startProwl(world, sibling);
}

function startProwl(world, sibling) {
  pickProwl(world, sibling);
  Object.assign(sibling, { phase: 'prowl', clock: 0 });
}

// Aim the first berry at him, and scatter the rest around him.
function throwBerry(world, sibling, thrown) {
  const { level, random, puppy } = world;
  const angle = nextRandom(random) * 2 * Math.PI;
  const distance = thrown === 0 ? 0 : nextRandom(random) * BERRY_SCATTER;
  lobBerry(world, sibling, clampToArena(level, spotAround(level, puppy, angle, distance)));
}

function sprayCream(world, sibling, thrown) {
  const sweep = (thrown / (CREAM_COUNT - 1) - 0.5) * CREAM_FAN;
  fireShot(world, sibling, sibling.facing + sweep, CREAM_SPEED, 'cream');
}

function throwBlanket(world, sibling) {
  fireShot(world, sibling, angleTo(sibling, world.puppy), BLANKET_SPEED, 'blanket');
}
