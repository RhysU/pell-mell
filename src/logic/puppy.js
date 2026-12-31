import {
  GRACE_TIME,
  HIT_CHARGE,
  HIT_DAMAGE,
  LETTER_POKINESS,
  LETTER_TIME,
  MAX_HEALTH,
  MAX_POKINESS,
  PROGRESS_CHARGE,
  PUSH_BRAKING,
  RUN_SPEED,
  TICK,
  TURN_ACCELERATION,
  TURN_BRAKING,
  TURN_SPEED,
  WALK_ACCELERATION,
} from './config.js';
import { angleTo, approach, clampToCorridor, placeAt, rememberPlace } from './geometry.js';
import { cos, hypot, sin } from './trig.js';

export function createPuppy() {
  return {
    ...placeAt({ x: 0, y: 0 }),
    facing: 0,
    lastFacing: 0,
    turnRate: 0,
    speed: 0,
    health: MAX_HEALTH,
    pokiness: 0,
    drainTo: 0,
    tapped: false,
    grace: 0,
    reload: 0,
    pushX: 0,
    pushY: 0,
  };
}

export function stepPuppy(world, input) {
  const { puppy } = world;
  rememberPlace(puppy);
  puppy.lastFacing = puppy.facing;
  puppy.grace = Math.max(0, puppy.grace - TICK);
  turn(puppy, input);
  walk(puppy, input);
  slide(puppy);
  spendPokiness(world, input);
  advanceProgress(world);
}

export function hurtPuppy(world) {
  const { puppy } = world;
  if (puppy.grace > 0) return;
  if (!world.god) puppy.health = Math.max(0, puppy.health - HIT_DAMAGE);
  puppy.grace = GRACE_TIME;
  chargePokiness(puppy, HIT_CHARGE);
  world.over = puppy.health === 0;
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

function turn(puppy, input) {
  const target = input.turn * TURN_SPEED;
  const speedingUp = puppy.turnRate * target >= 0 && Math.abs(target) > Math.abs(puppy.turnRate);
  const change = speedingUp ? TURN_ACCELERATION : TURN_BRAKING;
  puppy.turnRate = approach(puppy.turnRate, target, change * TICK);
  puppy.facing += puppy.turnRate * TICK;
}

function walk(puppy, { forward }) {
  const target = forward * RUN_SPEED;
  puppy.speed = approach(puppy.speed, target, WALK_ACCELERATION * TICK);
  const distance = puppy.speed * TICK;
  move(puppy, sin(puppy.facing) * distance, cos(puppy.facing) * distance);
}

function slide(puppy) {
  const speed = hypot(puppy.pushX, puppy.pushY);
  if (speed === 0) return;
  move(puppy, puppy.pushX * TICK, puppy.pushY * TICK);
  const kept = Math.max(0, speed - PUSH_BRAKING * TICK) / speed;
  // Add zero to clear a negative zero, which JSON loses.
  puppy.pushX = puppy.pushX * kept + 0;
  puppy.pushY = puppy.pushY * kept + 0;
}

function move(puppy, dx, dy) {
  puppy.x = clampToCorridor(puppy.x + dx);
  puppy.y = Math.max(0, puppy.y + dy);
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
  world.slow = true;
}

function drain(world) {
  const { puppy } = world;
  const left = puppy.pokiness - (LETTER_POKINESS / LETTER_TIME) * TICK;
  puppy.pokiness = Math.max(puppy.drainTo, left);
  world.slow = left > puppy.drainTo;
}

function advanceProgress(world) {
  const { puppy } = world;
  const gained = Math.max(0, puppy.y - world.progress);
  world.progress = Math.max(world.progress, puppy.y);
  chargePokiness(puppy, gained * PROGRESS_CHARGE);
}
