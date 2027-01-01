import { HILLTOP_REACH } from './config.js';
import { clamp } from './geometry.js';
import { cos, sin } from './trig.js';

// The boss waits past the goal, at the top of the hill.
export function goalOf({ stretches }) {
  const { start, length } = stretches.at(-1);
  return start + length;
}

export function stretchAt({ stretches }, y) {
  return stretches.findLast(({ start }) => start <= y) ?? stretches[0];
}

// Taper into a narrow stretch, a step in for each step along. Keep the first width behind the start.
export function halfWidthAt({ stretches }, spotY) {
  const y = Math.max(0, spotY);
  let narrowest = Infinity;
  for (const { start, length, halfWidth } of stretches) {
    narrowest = Math.min(narrowest, halfWidth + Math.max(0, start - y, y - start - length));
  }
  return narrowest;
}

export function clampToPath(level, { x, y }) {
  const halfWidth = halfWidthAt(level, y);
  return clamp(x, -halfWidth, halfWidth);
}

export function clampToHilltop(level, { x, y }) {
  const goal = goalOf(level);
  return {
    x: clamp(x, -HILLTOP_REACH, HILLTOP_REACH),
    y: clamp(y, goal - HILLTOP_REACH, goal + HILLTOP_REACH),
  };
}

// Find a spot at this distance on the path, sliding along a wall if need be.
export function spotAround(level, { x, y }, angle, distance) {
  const spotX = clampToPath(level, { x: x + sin(angle) * distance, y });
  const along = Math.sqrt(Math.max(0, distance * distance - (spotX - x) * (spotX - x)));
  const spotY = y + (cos(angle) < 0 ? -along : along);
  return { x: clampToPath(level, { x: spotX, y: spotY }), y: spotY };
}
