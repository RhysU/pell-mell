import {
  BLANKET_RADIUS,
  BRISTLE_DRAG,
  CHASE_SHOT,
  CREAM_HANG_TIME,
  CREAM_LIFE,
  CREAM_OUT_TIME,
  CREAM_RADIUS,
  FOE_SHOT_LIFE,
  HUMP_RATE,
  MISS_CHARGE,
  MISS_RADIUS,
  PUPPY_RADIUS,
} from './config.js';
import { angleTo, distanceBetween, fly, isBehind, launch, steer } from './geometry.js';
import { blanketPuppy, creamPuppy } from './hindrance.js';
import { chargePokiness, hurtPuppy } from './puppy.js';
import { nextRandom } from './random.js';
import { cos, hypot, sin } from './trig.js';

const STING = { radius: 0, land: (world, { from }) => hurtPuppy(world, from) };

// Name each kind for how it moves, so each can look its own way.
const KINDS = {
  ring: STING,
  stream: STING,
  fan: STING,
  spiral: STING,
  chase: STING,
  bristle: { ...STING, steer: humpAlong },
  cream: { radius: CREAM_RADIUS, land: creamPuppy, steer: billow },
  blanket: { radius: BLANKET_RADIUS, land: blanketPuppy, steer: circle },
};

export function fireShot(world, foe, angle, { kind, speed, life = FOE_SHOT_LIFE, ...traits }) {
  const flight = launch(foe, angle, speed);
  world.shots.push({ kind, from: foe.kind, ...flight, life, missed: false, ...traits });
}

export function fireRing(world, foe, count, flight) {
  const phase = nextRandom(world.random);
  for (let index = 0; index < count; index += 1) {
    fireShot(world, foe, ((index + phase) / count) * 2 * Math.PI, { kind: 'ring', ...flight });
  }
}

// Spread a fan of shots about him.
export function fireFan(world, foe, { count, fan, speed }) {
  const flight = hasten(world, foe, { kind: 'fan', speed });
  for (let index = 0; index < count; index += 1) {
    const sweep = (index / (count - 1) - 0.5) * fan;
    fireShot(world, foe, angleTo(foe, world.puppy) + sweep, flight);
  }
}

// Fire faster from behind, so he cannot outrun the shots.
export function hasten({ puppy }, foe, flight) {
  return isBehind(puppy, foe) ? CHASE_SHOT : flight;
}

export function moveShots(world, elapsed) {
  for (const shot of world.shots) {
    KINDS[shot.kind].steer?.(shot, elapsed);
    fly(shot, elapsed);
    shot.life -= elapsed;
  }
  world.shots = world.shots.filter(({ life }) => life > 0);
}

// Go and stop by turns, each bristle a little after the last, and ease out to a place in the row.
function humpAlong(shot, elapsed) {
  shot.hump += HUMP_RATE * elapsed;
  shot.spread *= 1 - BRISTLE_DRAG * elapsed;
  const { course, spread } = shot;
  const pace = shot.pace * (1 - cos(shot.hump));
  shot.vx = sin(course) * pace + cos(course) * spread;
  shot.vy = cos(course) * pace - sin(course) * spread;
}

function circle(shot, elapsed) {
  steer(shot, shot.bend * elapsed);
}

// Sail out, hang, then blow off faster and faster.
function billow(shot, elapsed) {
  const hung = CREAM_LIFE - shot.life - CREAM_OUT_TIME;
  if (hung < 0) return;
  const push = hung < CREAM_HANG_TIME ? 0 : hung - CREAM_HANG_TIME + elapsed;
  shot.vx = shot.gust.x * push;
  shot.vy = shot.gust.y * push;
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
