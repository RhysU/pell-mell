import { CORRIDOR_HALF_WIDTH } from './config.js';
import { atan2, cos, hypot, sin } from './trig.js';

export function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

export function approach(value, target, step) {
  return clamp(target, value - step, value + step);
}

export function clampToCorridor(x) {
  return clamp(x, -CORRIDOR_HALF_WIDTH, CORRIDOR_HALF_WIDTH);
}

export function distanceBetween(a, b) {
  return hypot(a.x - b.x, a.y - b.y);
}

export function angleTo(from, to) {
  return atan2(to.x - from.x, to.y - from.y);
}

// Return the shortest turn from one angle to another.
export function turnBetween(from, to) {
  return atan2(sin(to - from), cos(to - from));
}

// Find a spot at this distance inside the corridor, sliding along a wall if need be.
export function spotAround({ x, y }, angle, distance) {
  const spotX = clampToCorridor(x + sin(angle) * distance);
  const along = Math.sqrt(Math.max(0, distance * distance - (spotX - x) * (spotX - x)));
  return { x: spotX, y: y + (cos(angle) < 0 ? -along : along) };
}

export function placeAt({ x, y }) {
  return { x, y, lastX: x, lastY: y };
}

export function launch(spot, angle, speed) {
  return { ...placeAt(spot), vx: sin(angle) * speed, vy: cos(angle) * speed };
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
