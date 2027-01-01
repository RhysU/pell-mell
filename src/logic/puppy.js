import {
  GRACE_TIME,
  HIT_CHARGE,
  HIT_DAMAGE,
  IDLE_PER_STEP,
  LETTER_POKINESS,
  LETTER_TIME,
  MAX_HEALTH,
  MAX_IDLE,
  MAX_POKINESS,
  MIRE_SHARE,
  PROGRESS_CHARGE,
  PUSH_BRAKING,
  RUN_SPEED,
  SHOVE_TIME,
  SLICK_PUSH,
  TICK,
  TURN_ACCELERATION,
  TURN_BRAKING,
  TURN_SPEED,
  WALK_ACCELERATION,
} from './config.js';
import { angleTo, approach, clamp, placeAt, rememberPlace } from './geometry.js';
import { patchUnder, shedHindrance } from './hindrance.js';
import { clampToHilltop, clampToRoute } from './path.js';
import { cos, hypot, sin } from './trig.js';

export function createPuppy(y = 0, facing = 0) {
  return {
    ...placeAt({ x: 0, y }),
    facing,
    lastFacing: facing,
    turnRate: 0,
    course: facing,
    speed: 0,
    health: MAX_HEALTH,
    pokiness: 0,
    drainTo: 0,
    tapped: false,
    poked: false,
    grace: 0,
    reload: 0,
    pushX: 0,
    pushY: 0,
    cream: 0,
    shoved: 0,
    tumble: 0,
    blanketed: false,
    spun: 0,
    hurtBy: null,
  };
}

export function stepPuppy(world, input) {
  const { puppy } = world;
  rememberPlace(puppy);
  puppy.lastFacing = puppy.facing;
  puppy.grace = Math.max(0, puppy.grace - TICK);
  const forward = puppy.shoved > 0 ? 0 : input.forward;
  if (puppy.shoved > 0) tumble(puppy);
  else turn(puppy, input);
  shedHindrance(puppy);
  walk(world, forward);
  slide(world);
  spendPokiness(world, input);
  advanceProgress(world);
}

export function hurtPuppy(world, cause) {
  const { puppy } = world;
  if (puppy.grace > 0) return;
  if (!world.god) puppy.health = Math.max(0, puppy.health - HIT_DAMAGE);
  puppy.hurtBy = cause;
  puppy.grace = GRACE_TIME;
  chargePokiness(puppy, HIT_CHARGE);
}

// Push him straight away from a spot. The push fades as he slides.
export function pushPuppy({ puppy }, spot, speed) {
  const angle = angleTo(spot, puppy);
  puppy.pushX = sin(angle) * speed;
  puppy.pushY = cos(angle) * speed;
}

export function chargePokiness(puppy, amount) {
  puppy.pokiness = Math.min(MAX_POKINESS, puppy.pokiness + amount);
}

// Swing him around evenly, whatever he steers.
function tumble(puppy) {
  puppy.turnRate = 0;
  puppy.facing += (puppy.tumble / SHOVE_TIME) * TICK;
}

function turn(puppy, input) {
  const target = input.turn * TURN_SPEED;
  const speedingUp = puppy.turnRate * target >= 0 && Math.abs(target) > Math.abs(puppy.turnRate);
  const change = speedingUp ? TURN_ACCELERATION : TURN_BRAKING;
  puppy.turnRate = approach(puppy.turnRate, target, change * TICK);
  puppy.facing += puppy.turnRate * TICK;
}

function walk(world, forward) {
  const { puppy } = world;
  if (patchUnder(world, 'slick')) glide(puppy, forward);
  else stride(puppy, forward * (patchUnder(world, 'mire') ? MIRE_SHARE : 1));
  const distance = puppy.speed * TICK;
  move(world, sin(puppy.course) * distance, cos(puppy.course) * distance);
}

function stride(puppy, share) {
  puppy.course = puppy.facing;
  puppy.speed = approach(puppy.speed, share * RUN_SPEED, WALK_ACCELERATION * TICK);
}

// Skate as on ice. He never slows, and pushes off feebly the way he faces.
function glide(puppy, forward) {
  const push = forward * SLICK_PUSH * TICK;
  const x = sin(puppy.course) * puppy.speed + sin(puppy.facing) * push;
  const y = cos(puppy.course) * puppy.speed + cos(puppy.facing) * push;
  puppy.course = angleTo({ x: 0, y: 0 }, { x, y });
  puppy.speed = Math.min(RUN_SPEED, hypot(x, y));
}

function slide(world) {
  const { puppy } = world;
  const speed = hypot(puppy.pushX, puppy.pushY);
  if (speed === 0) return;
  move(world, puppy.pushX * TICK, puppy.pushY * TICK);
  const kept = Math.max(0, speed - PUSH_BRAKING * TICK) / speed;
  puppy.pushX *= kept;
  puppy.pushY *= kept;
}

function move({ puppy, level, atBoss }, dx, dy) {
  const spot = { x: puppy.x + dx, y: puppy.y + dy };
  Object.assign(puppy, atBoss ? clampToHilltop(level, spot) : clampToRoute(level, spot));
}

// Each quarter of the meter latches a letter: P, O, K, Y.
export function lettersOf({ pokiness }) {
  return Math.floor(pokiness / LETTER_POKINESS);
}

function spendPokiness(world, { poky }) {
  const { puppy } = world;
  if (poky && !puppy.tapped) spendLetter(world);
  puppy.tapped = poky;
  if (world.slow) drain(world);
}

// Drop to one letter below the last latched. Tap again while draining to drop another.
function spendLetter(world) {
  const { puppy } = world;
  const latched = world.slow ? puppy.drainTo : lettersOf(puppy) * LETTER_POKINESS;
  if (latched === 0) return;
  puppy.drainTo = latched - LETTER_POKINESS;
  puppy.poked = true;
  world.slow = true;
}

function drain(world) {
  const { puppy } = world;
  const left = puppy.pokiness - (LETTER_POKINESS / LETTER_TIME) * TICK;
  puppy.pokiness = Math.max(puppy.drainTo, left);
  world.slow = left > puppy.drainTo;
}

function advanceProgress(world) {
  if (world.atBoss) return;
  const { puppy } = world;
  const gained = Math.max(0, puppy.y - world.progress);
  world.progress = Math.max(world.progress, puppy.y);
  world.idle = clamp(world.idle + TICK - gained * IDLE_PER_STEP, 0, MAX_IDLE);
  chargePokiness(puppy, gained * PROGRESS_CHARGE);
}
