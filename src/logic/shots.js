import { FOE_SHOT_LIFE, MISS_CHARGE, MISS_RADIUS, PUPPY_RADIUS } from './config.js';
import { distanceBetween, fly, launch } from './geometry.js';
import { chargePokiness, hurtPuppy } from './puppy.js';
import { hypot } from './trig.js';

export function fireShot(world, spot, angle, speed) {
  world.shots.push({ ...launch(spot, angle, speed), life: FOE_SHOT_LIFE, missed: false });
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
  const touches = (shot) => distanceBetween(shot, puppy) <= PUPPY_RADIUS;
  if (world.shots.some(touches)) hurtPuppy(world);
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
