import {
  BLANKET_RADIUS,
  CREAM_RADIUS,
  FOE_SHOT_LIFE,
  MISS_CHARGE,
  MISS_RADIUS,
  PUPPY_RADIUS,
} from './config.js';
import { distanceBetween, fly, launch } from './geometry.js';
import { blanketPuppy, creamPuppy } from './hindrance.js';
import { chargePokiness, hurtPuppy } from './puppy.js';
import { nextRandom } from './random.js';
import { hypot } from './trig.js';

const KINDS = {
  shot: { radius: 0, land: (world, { from }) => hurtPuppy(world, from) },
  cream: { radius: CREAM_RADIUS, land: creamPuppy },
  blanket: { radius: BLANKET_RADIUS, land: blanketPuppy },
};

export function fireShot(world, foe, angle, speed, { kind = 'shot', life = FOE_SHOT_LIFE } = {}) {
  const flight = launch(foe, angle, speed);
  world.shots.push({ kind, from: foe.kind, ...flight, life, missed: false });
}

export function fireRing(world, foe, count, speed) {
  const phase = nextRandom(world.random);
  for (let index = 0; index < count; index += 1) {
    fireShot(world, foe, ((index + phase) / count) * 2 * Math.PI, speed);
  }
}

export function moveShots(world, elapsed) {
  for (const shot of world.shots) {
    fly(shot, elapsed);
    shot.life -= elapsed;
  }
  world.shots = world.shots.filter(({ life }) => life > 0);
}

export function landShots(world) {
  const { puppy } = world;
  const touches = (shot) => distanceBetween(shot, puppy) <= PUPPY_RADIUS + KINDS[shot.kind].radius;
  for (const shot of world.shots) if (touches(shot)) KINDS[shot.kind].land(world, shot);
  world.shots = world.shots.filter((shot) => !touches(shot));
  for (const shot of world.shots) creditMiss(shot, puppy);
}

function creditMiss(shot, puppy) {
  if (shot.missed || !isPassing(shot, puppy)) return;
  shot.missed = true;
  chargePokiness(puppy, MISS_CHARGE);
}

function isPassing(shot, puppy) {
  const distance = distanceBetween(shot, puppy);
  const before = hypot(shot.lastX - puppy.lastX, shot.lastY - puppy.lastY);
  const leaving = shot.vx * (shot.x - puppy.x) + shot.vy * (shot.y - puppy.y) > 0;
  return leaving && distance <= MISS_RADIUS && distance > before;
}
