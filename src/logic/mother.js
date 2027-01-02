import { throwBlanket } from './arms.js';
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
  HURL_TIME,
  HURT_TIME,
  HUSH_RANGE,
  LOB_TIME,
  LOOM_RATE,
  LOOM_SPEED,
  LOOM_SWING,
  LOWER_TIME,
  LUNGE_DEPTH,
  LUNGE_RATE,
  PUPPY_RADIUS,
  QUILT_SPEED,
  READ_TIME,
  RETREAT_SPEED,
  RETREAT_TIME,
  SHADOW_GROWTH,
  SHADOW_RADIUS,
  SHOVE_TIME,
  STRING_HEIGHT,
  TEASE_RANGE,
  TICK,
  YANK_TIME,
} from './config.js';
import { angleTo, approach, distanceBetween, lerp, placeAt, rememberPlace, spotToward, turnBetween } from './geometry.js';
import { landingSpot } from './leap.js';
import { dropLob, lob } from './lobs.js';
import { goalOf } from './path.js';
import { nextRandom, pickFrom } from './random.js';
import { fireRing } from './shots.js';
import { sin } from './trig.js';

const ACTS = { guard, away, dangle, yank };
const DROPS = { blanket: throwQuilt, empty: dropEmpty };
const FLIGHT = { time: LOB_TIME, near: FLING_NEAR, far: FLING_FAR };

// Each heart he holds begins the next phase.
export function createMother() {
  return {
    hearts: 0, teased: false, x: 0, lastX: 0, reach: FENCE_LINE, lastReach: FENCE_LINE, pace: 0, hurt: 0,
    scold: 0, hurled: null, ending: 0,
  };
}

export function phaseOf({ level: { phases }, mother: { hearts } }) {
  return phases[Math.min(hearts, phases.length - 1)];
}

// Take her scoldings in turn, one for each heart he wins.
export function scoldingOf({ level: { scoldings }, mother: { hearts } }) {
  return scoldings[Math.max(0, hearts - 1) % scoldings.length];
}

// Begin a phase, or begin it again after a fall.
export function rouseMother(world) {
  const { mother } = world;
  Object.assign(mother, { flingClock: FIRST_FLING_TIME, dropClock: FIRST_FLING_TIME, withdrawn: false });
  guardWith(mother, phaseOf(world).health);
}

function guardWith(mother, health, snatched = false) {
  Object.assign(mother, { act: 'guard', clock: 0, health, fullHealth: health, heart: null, snatched });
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

// Slip behind the fence once in each phase, and leave him to what she flung.
function guard(world) {
  const { mother, felled } = world;
  if (mother.withdrawn || mother.health > mother.fullHealth / 2) return;
  Object.assign(mother, { act: 'away', clock: 0, withdrawn: true, owed: felled + phaseOf(world).fells });
}

// Come back once he fells enough.
function away({ mother, felled }) {
  if (felled >= mother.owed) Object.assign(mother, { act: 'guard', clock: 0, snatched: false });
}

// Prowl unevenly across his aim, lunge at him and draw back, and grow with each phase.
function loom(world, elapsed) {
  const { mother, puppy } = world;
  rememberLoom(mother);
  mother.pace += elapsed;
  const sway = 0.65 * sin(mother.pace * LOOM_RATE) + 0.35 * sin(mother.pace * LOOM_RATE * 2.3);
  mother.x = approach(mother.x, puppy.x + sway * LOOM_SWING, LOOM_SPEED * elapsed);
  mother.reach = approach(mother.reach, reachOf(world), SHADOW_GROWTH * elapsed);
}

// Lunge only on guard. Hold still to dangle the heart.
function reachOf(world) {
  const { mother } = world;
  if (mother.act === 'away') return FENCE_LINE;
  const lunge = mother.act === 'guard' ? sin(mother.pace * LUNGE_RATE) * LUNGE_DEPTH : 0;
  return phaseOf(world).reach + lunge;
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
  const { swing, beat } = phaseOf(world);
  const lowered = Math.min(1, clock / LOWER_TIME);
  const spot = swingSpot(world, swing);
  const distance = distanceBetween(heart, puppy);
  const stride = Math.min(swing.speed * elapsed, distanceBetween(heart, spot));
  moveHeart(heart, {
    ...spotToward(heart, angleTo(heart, spot), stride),
    height: lerp(STRING_HEIGHT, DANGLE_HEIGHT, lowered),
  });
  const beats = Math.floor(clock / BEAT_GAP) > Math.floor((clock - elapsed) / BEAT_GAP);
  if (beats && distance > HUSH_RANGE) fireRing(world, heart, beat, { speed: BEAT_SPEED });
  const teasing = isTeasing(world) && lowered === 1 && distance < TEASE_RANGE;
  if (teasing || clock >= DANGLE_TIME) startYank(mother, teasing);
}

// She means to snatch the first heart, however quick he is.
export function isTeasing(world) {
  return Boolean(phaseOf(world).teases) && !world.mother.teased;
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
  if (clock >= YANK_TIME) guardWith(mother, Math.ceil(phaseOf(world).health / 2), true);
}

function moveHeart(heart, spot) {
  rememberPlace(heart);
  heart.lastHeight = heart.height;
  Object.assign(heart, spot);
}

export function isHeartCaught({ mother: { act, clock, heart }, puppy }) {
  return act === 'dangle' && clock >= LOWER_TIME && distanceBetween(heart, puppy) <= HEART_RADIUS + PUPPY_RADIUS;
}

// Hold only as many monsters as he still owes her while she is away.
function roomFor(world) {
  const { mother, felled } = world;
  return mother.act === 'away' ? mother.owed - felled : phaseOf(world).maxFoes;
}

// Fling monsters over the fence, and send blankets or bowls after them.
function pelt(world, elapsed) {
  const { mother, foes, lobs } = world;
  const { flung, flingGap, dropped, dropGap } = phaseOf(world);
  mother.flingClock -= elapsed;
  if (mother.act !== 'away') mother.dropClock -= elapsed;
  if (mother.flingClock <= 0) {
    mother.flingClock += flingGap;
    const incoming = lobs.filter(({ kind }) => flung.includes(kind));
    if (foes.length + incoming.length < roomFor(world)) fling(world, flung);
  }
  if (dropped && mother.dropClock <= 0) {
    mother.dropClock += dropGap;
    DROPS[dropped](world);
  }
}

function fling(world, flung) {
  const { random, mother } = world;
  const kind = pickFrom(random, flung);
  const spot = landingSpot(world, nextRandom(random) * 2 * Math.PI, FLIGHT);
  lob(world, kind, { x: mother.x, y: FENCE_LINE }, spot);
}

// Throw it as the siblings do, but faster, since it has farther to go.
function throwQuilt(world) {
  throwBlanket(world, { kind: 'mother', x: world.mother.x, y: FENCE_LINE }, 0, QUILT_SPEED);
}

// Drop one from straight above, somewhere around him.
function dropEmpty(world) {
  const { random, puppy } = world;
  const distance = nextRandom(random) * DROP_SCATTER;
  dropLob(world, 'empty', spotToward(puppy, nextRandom(random) * 2 * Math.PI, distance));
}

export function isLoved({ level, mother }) {
  return mother.hearts === level.phases.length;
}

// Hold everything between phases, and hurl him back from the fence.
export function startScold(world) {
  const { mother, puppy } = world;
  const { x, y, facing } = puppy;
  mother.scold = HURL_TIME + pauseOf(world);
  mother.hurled = { x, y };
  Object.assign(puppy, { speed: 0, turnRate: 0, pushX: 0, pushY: 0, tumble: turnBetween(facing, Math.PI) });
}

// Let him read each new sign. No sign follows the last heart.
function pauseOf(world) {
  return isLoved(world) ? 0 : READ_TIME;
}

export function stepScold(world) {
  const { mother } = world;
  mother.scold = Math.max(0, mother.scold - TICK);
  hurl(world, Math.max(0, mother.scold - pauseOf(world)) / HURL_TIME);
  loom(world, TICK);
}

// Tumble him back to where he began, fast at first, to land facing her.
function hurl({ mother: { hurled }, puppy, level }, left) {
  const share = left * left;
  rememberPlace(puppy);
  puppy.lastFacing = puppy.facing;
  Object.assign(puppy, {
    x: hurled.x * share,
    y: lerp(goalOf(level), hurled.y, share),
    facing: Math.PI - puppy.tumble * share,
    shoved: SHOVE_TIME * left,
  });
}

// Pull her shadow back behind the fence.
export function stepEnding({ mother }) {
  mother.ending += TICK;
  rememberLoom(mother);
  if (mother.ending > RETREAT_TIME) mother.reach = approach(mother.reach, FENCE_LINE, RETREAT_SPEED * TICK);
}
