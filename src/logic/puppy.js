import {
  GRACE_TIME,
  HIT_CHARGE,
  HIT_DAMAGE,
  MAX_HEALTH,
  MAX_POKINESS,
  POKY_DRAIN,
  PROGRESS_CHARGE,
  RUN_SPEED,
  TICK,
  TURN_ACCELERATION,
  TURN_BRAKING,
  TURN_SPEED,
  WALK_ACCELERATION,
} from './config.js';
import { approach, clampToCorridor, placeAt, rememberPlace } from './geometry.js';
import { cos, sin } from './trig.js';

export function createPuppy() {
  return {
    ...placeAt({ x: 0, y: 0 }),
    facing: 0,
    lastFacing: 0,
    turnRate: 0,
    speed: 0,
    health: MAX_HEALTH,
    pokiness: 0,
    grace: 0,
    reload: 0,
  };
}

export function stepPuppy(world, input) {
  const { puppy } = world;
  rememberPlace(puppy);
  puppy.lastFacing = puppy.facing;
  puppy.grace = Math.max(0, puppy.grace - TICK);
  turn(puppy, input);
  walk(puppy, input);
  spendPokiness(world, input);
  advanceProgress(world, input);
}

export function hurtPuppy(world) {
  const { puppy } = world;
  if (puppy.grace > 0) return;
  if (!world.god) puppy.health = Math.max(0, puppy.health - HIT_DAMAGE);
  puppy.grace = GRACE_TIME;
  chargePokiness(puppy, HIT_CHARGE);
  world.over = puppy.health === 0;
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
  puppy.x = clampToCorridor(puppy.x + sin(puppy.facing) * distance);
  puppy.y = Math.max(0, puppy.y + cos(puppy.facing) * distance);
}

function spendPokiness(world, { poky }) {
  const { puppy } = world;
  world.slow = poky && puppy.pokiness > 0;
  if (world.slow) puppy.pokiness = Math.max(0, puppy.pokiness - POKY_DRAIN * TICK);
}

// Charge nothing while Poky is held, or walking on an empty meter slows every other tick.
function advanceProgress(world, { poky }) {
  const { puppy } = world;
  const gained = Math.max(0, puppy.y - world.progress);
  world.progress = Math.max(world.progress, puppy.y);
  if (!poky) chargePokiness(puppy, gained * PROGRESS_CHARGE);
}
