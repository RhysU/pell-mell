import { BARK_GAP, BARK_RANGE, BARK_SPEED, TICK } from './config.js';
import { distanceBetween, fly, launch } from './geometry.js';

export function stepBarks(world) {
  const { puppy } = world;
  for (const bark of world.barks) fly(bark, TICK);
  world.barks = world.barks.filter((bark) => distanceBetween(bark, puppy) <= BARK_RANGE);
  if (puppy.blanketed || puppy.shoved > 0) return;
  puppy.reload -= TICK;
  if (puppy.reload > 0) return;
  puppy.reload += BARK_GAP;
  world.barks.push(launch(puppy, puppy.facing, BARK_SPEED));
}
