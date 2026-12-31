import {
  CORRIDOR_HALF_WIDTH,
  SHOT_AREA_AHEAD,
  SHOT_AREA_RADIUS,
  SHOT_SPEED,
  TICK,
  TURN_ACCELERATION,
  TURN_BRAKING,
  TURN_SPEED,
  WALK_ACCELERATION,
  WALK_SPEED,
} from './config.js';
import { createRandom, nextRandom } from './random.js';

export function createWorld({ seed, shotCount = 0 }) {
  const world = {
    tick: 0,
    random: createRandom(seed),
    puppy: { x: 0, y: 0, facing: 0, turnRate: 0, speed: 0 },
    progress: 0,
    shots: [],
  };
  const center = shotAreaCenter(world.puppy);
  world.shots = Array.from({ length: shotCount }, () => createShot(world.random, center));
  return world;
}

export function stepWorld(world, input) {
  turn(world.puppy, input);
  walk(world.puppy, input);
  world.progress = Math.max(world.progress, world.puppy.y);
  moveShots(world);
  world.tick += 1;
}

function turn(puppy, { left, right }) {
  const target = (Number(right) - Number(left)) * TURN_SPEED;
  const speedingUp = puppy.turnRate * target >= 0 && target !== 0;
  const change = speedingUp ? TURN_ACCELERATION : TURN_BRAKING;
  puppy.turnRate = approach(puppy.turnRate, target, change * TICK);
  puppy.facing += puppy.turnRate * TICK;
}

function walk(puppy, { forward }) {
  const target = forward ? WALK_SPEED : 0;
  puppy.speed = approach(puppy.speed, target, WALK_ACCELERATION * TICK);
  const distance = puppy.speed * TICK;
  puppy.x = clamp(
    puppy.x + Math.sin(puppy.facing) * distance,
    -CORRIDOR_HALF_WIDTH,
    CORRIDOR_HALF_WIDTH,
  );
  puppy.y = Math.max(0, puppy.y + Math.cos(puppy.facing) * distance);
}

function moveShots(world) {
  const center = shotAreaCenter(world.puppy);
  for (const shot of world.shots) {
    shot.x += shot.vx * TICK;
    shot.y += shot.vy * TICK;
    const distance = Math.hypot(shot.x - center.x, shot.y - center.y);
    if (distance > SHOT_AREA_RADIUS) Object.assign(shot, createShot(world.random, center));
  }
}

function createShot(random, center) {
  const angle = nextRandom(random) * 2 * Math.PI;
  const distance = Math.sqrt(nextRandom(random)) * SHOT_AREA_RADIUS;
  const direction = nextRandom(random) * 2 * Math.PI;
  return {
    x: center.x + Math.sin(angle) * distance,
    y: center.y + Math.cos(angle) * distance,
    vx: Math.sin(direction) * SHOT_SPEED,
    vy: Math.cos(direction) * SHOT_SPEED,
  };
}

function shotAreaCenter({ x, y, facing }) {
  return {
    x: x + Math.sin(facing) * SHOT_AREA_AHEAD,
    y: y + Math.cos(facing) * SHOT_AREA_AHEAD,
  };
}

function approach(value, target, step) {
  return clamp(target, value - step, value + step);
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}
