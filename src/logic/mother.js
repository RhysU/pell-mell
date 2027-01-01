import {
  BEAT_GAP,
  BEAT_SPEED,
  DANGLE_HEIGHT,
  DANGLE_TIME,
  DROP_SCATTER,
  FENCE_LINE,
  FIRST_FLING_TIME,
  FLING_FAR,
  FLING_NEAR,
  HEART_RADIUS,
  HURT_TIME,
  HUSH_RANGE,
  LOB_TIME,
  LOOM_RATE,
  LOOM_SPEED,
  LOOM_SWING,
  LOWER_TIME,
  PUPPY_RADIUS,
  RETREAT_SPEED,
  RETREAT_TIME,
  SCOLD_TIME,
  SHADOW_GROWTH,
  SHADOW_RADIUS,
  STRING_HEIGHT,
  TEASE_RANGE,
  TICK,
  TURN_SPEED,
  YANK_TIME,
} from './config.js';
import { angleTo, approach, distanceBetween, placeAt, rememberPlace, spotToward, turnBetween } from './geometry.js';
import { landingSpot } from './leap.js';
import { dropLob, lob } from './lobs.js';
import { nextRandom } from './random.js';
import { fireRing } from './shots.js';
import { sin } from './trig.js';

const ACTS = { guard: () => {}, dangle, yank };
const FLIGHT = { time: LOB_TIME, near: FLING_NEAR, far: FLING_FAR };

// Each heart he holds begins the next phase.
export function createMother() {
  return {
    hearts: 0, teased: false, x: 0, lastX: 0, reach: FENCE_LINE, lastReach: FENCE_LINE, pace: 0, hurt: 0,
    scold: 0, ending: 0,
  };
}

export function phaseOf({ level: { phases }, mother: { hearts } }) {
  return phases[Math.min(hearts, phases.length - 1)];
}

// Begin a phase, or begin it again after a fall.
export function rouseMother(world) {
  const { mother, puppy } = world;
  Object.assign(mother, { post: puppy.x, flingClock: FIRST_FLING_TIME, dropClock: FIRST_FLING_TIME });
  guardWith(mother, phaseOf(world).health);
}

function guardWith(mother, health) {
  Object.assign(mother, { act: 'guard', clock: 0, health, fullHealth: health, heart: null });
}

export function stepMother(world, elapsed) {
  const { mother, puppy } = world;
  mother.clock += elapsed;
  mother.hurt = Math.max(0, mother.hurt - elapsed);
  loom(world, elapsed);
  ACTS[mother.act](world, elapsed);
  // Let him spin free of the blanket in peace.
  if (!puppy.blanketed) pelt(world, elapsed);
}

// Pace along the fence across his aim, and grow with each phase.
function loom(world, elapsed) {
  const { mother, puppy } = world;
  rememberLoom(mother);
  mother.pace += elapsed;
  const x = puppy.x + sin(mother.pace * LOOM_RATE) * LOOM_SWING;
  mother.x = approach(mother.x, x, LOOM_SPEED * elapsed);
  mother.reach = approach(mother.reach, phaseOf(world).reach, SHADOW_GROWTH * elapsed);
}

function rememberLoom(mother) {
  mother.lastX = mother.x;
  mother.lastReach = mother.reach;
}

export function headOf({ x, reach }) {
  return { x, y: reach };
}

// Bark at the head of her shadow to make her dangle the heart.
export function barkAtShadow(world) {
  const { mother } = world;
  if (mother.act !== 'guard') return;
  const head = headOf(mother);
  const missed = world.barks.filter((bark) => distanceBetween(bark, head) > SHADOW_RADIUS);
  const landed = world.barks.length - missed.length;
  if (landed === 0) return;
  world.barks = missed;
  mother.health = Math.max(0, mother.health - landed);
  mother.hurt = HURT_TIME;
  if (mother.health === 0) startDangle(mother);
}

function startDangle(mother) {
  const heart = { kind: 'heart', ...placeAt(headOf(mother)), height: STRING_HEIGHT, lastHeight: STRING_HEIGHT };
  Object.assign(mother, { act: 'dangle', clock: 0, heart });
}

// Swing a figure eight on the far side of her shadow from him.
function swingSpot({ mother, puppy }, { width, depth, rate, shy }) {
  const angle = mother.clock * rate;
  const head = headOf(mother);
  const middle = spotToward(head, angleTo(puppy, head), shy);
  return { x: middle.x + sin(angle) * width, y: Math.max(0, middle.y + sin(2 * angle) * depth) };
}

// Draw the heart away from him. Poky slows it enough to catch. It beats out rings of shots until he nears.
function dangle(world, elapsed) {
  const { mother, puppy } = world;
  const { heart, clock } = mother;
  const { swing, teases, beat } = phaseOf(world);
  const lowered = Math.min(1, clock / LOWER_TIME);
  const spot = swingSpot(world, swing);
  const distance = distanceBetween(heart, puppy);
  const stride = Math.min(swing.speed * elapsed, distanceBetween(heart, spot));
  moveHeart(heart, {
    ...spotToward(heart, angleTo(heart, spot), stride),
    height: STRING_HEIGHT + (DANGLE_HEIGHT - STRING_HEIGHT) * lowered,
  });
  const beats = Math.floor(clock / BEAT_GAP) > Math.floor((clock - elapsed) / BEAT_GAP);
  if (beats && distance > HUSH_RANGE) {
    fireRing(world, heart, beat, { speed: BEAT_SPEED });
  }
  const teasing = teases && !mother.teased && lowered === 1 && distance < TEASE_RANGE;
  if (teasing || clock >= DANGLE_TIME) startYank(mother, teasing);
}

function startYank(mother, teasing) {
  Object.assign(mother, { act: 'yank', clock: 0, teased: mother.teased || teasing });
}

// Snatch the heart up, then guard it again at half strength.
function yank(world, elapsed) {
  const { mother } = world;
  const { heart, clock } = mother;
  const rise = ((STRING_HEIGHT - DANGLE_HEIGHT) / YANK_TIME) * elapsed;
  moveHeart(heart, { x: heart.x, y: heart.y, height: heart.height + rise });
  if (clock >= YANK_TIME) guardWith(mother, Math.ceil(phaseOf(world).health / 2));
}

function moveHeart(heart, spot) {
  rememberPlace(heart);
  heart.lastHeight = heart.height;
  Object.assign(heart, spot);
}

export function isHeartCaught({ mother: { act, clock, heart }, puppy }) {
  return act === 'dangle' && clock >= LOWER_TIME && distanceBetween(heart, puppy) <= HEART_RADIUS + PUPPY_RADIUS;
}

// Fling monsters over the fence, and drop blankets or bowls from above.
function pelt(world, elapsed) {
  const { mother, foes, lobs } = world;
  const { flung, flingGap, maxFoes, dropped, dropGap } = phaseOf(world);
  mother.flingClock -= elapsed;
  mother.dropClock -= elapsed;
  if (mother.flingClock <= 0) {
    mother.flingClock += flingGap;
    const incoming = lobs.filter(({ kind }) => flung.includes(kind));
    if (foes.length + incoming.length < maxFoes) fling(world, flung);
  }
  if (dropped && mother.dropClock <= 0) {
    mother.dropClock += dropGap;
    drop(world, dropped);
  }
}

function fling(world, flung) {
  const { random, mother } = world;
  const kind = flung[Math.floor(nextRandom(random) * flung.length)];
  const spot = landingSpot(world, nextRandom(random) * 2 * Math.PI, FLIGHT);
  lob(world, kind, { x: mother.x, y: FENCE_LINE }, spot);
}

function drop(world, kind) {
  const { random, puppy } = world;
  const distance = nextRandom(random) * DROP_SCATTER[kind];
  dropLob(world, kind, spotToward(puppy, nextRandom(random) * 2 * Math.PI, distance));
}

function turnHome({ mother, puppy }, speed) {
  const away = turnBetween(puppy.facing, angleTo(puppy, { x: mother.post, y: FENCE_LINE }));
  puppy.facing += approach(0, away, speed * TICK);
}

// Hold everything between phases.
export function startScold({ mother, puppy }) {
  mother.scold = SCOLD_TIME;
  Object.assign(puppy, { speed: 0, turnRate: 0 });
}

// Turn him to her new sign as her shadow grows.
export function stepScold(world) {
  const { mother, puppy } = world;
  mother.scold = Math.max(0, mother.scold - TICK);
  rememberPlace(puppy);
  puppy.lastFacing = puppy.facing;
  turnHome(world, TURN_SPEED);
  loom(world, TICK);
}

// Turn him home, and pull her shadow back behind the fence.
export function stepEnding(world) {
  const { mother } = world;
  mother.ending += TICK;
  rememberLoom(mother);
  turnHome(world, TURN_SPEED / 2);
  if (mother.ending > RETREAT_TIME) mother.reach = approach(mother.reach, FENCE_LINE, RETREAT_SPEED * TICK);
}
