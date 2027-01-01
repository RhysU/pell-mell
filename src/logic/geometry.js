import { atan2, cos, hypot, sin } from './trig.js';

export function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

export function lerp(from, to, share) {
  return from + (to - from) * share;
}

// Start and stop gently.
export function ease(share) {
  return share * share * (3 - 2 * share);
}

export function approach(value, target, step) {
  return clamp(target, value - step, value + step);
}

export function distanceBetween(a, b) {
  return hypot(a.x - b.x, a.y - b.y);
}

export function angleTo(from, to) {
  return atan2(to.x - from.x, to.y - from.y);
}

export function isBehind({ x, y, facing }, spot) {
  return cos(angleTo({ x, y }, spot) - facing) < 0;
}

// Return the shortest turn from one angle to another.
export function turnBetween(from, to) {
  return atan2(sin(to - from), cos(to - from));
}

export function spotToward({ x, y }, angle, distance) {
  return { x: x + sin(angle) * distance, y: y + cos(angle) * distance };
}

export function placeAt({ x, y }) {
  return { x, y, lastX: x, lastY: y };
}

export function launch(spot, angle, speed) {
  return { ...placeAt(spot), vx: sin(angle) * speed, vy: cos(angle) * speed };
}

// Bend its course without slowing it.
export function steer(mover, turn) {
  const { vx, vy } = mover;
  mover.vx = vx * cos(turn) + vy * sin(turn);
  mover.vy = vy * cos(turn) - vx * sin(turn);
}

export function rememberPlace(mover) {
  mover.lastX = mover.x;
  mover.lastY = mover.y;
}

export function fly(mover, elapsed) {
  rememberPlace(mover);
  mover.x += mover.vx * elapsed;
  mover.y += mover.vy * elapsed;
}
