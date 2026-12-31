import {
  CORRIDOR_HALF_WIDTH,
  GRASSHOPPER_CHANCE,
  MAX_FOES,
  OPENING_SNAKES,
  SNAKE_AHEAD_DISTANCE,
  SNAKE_BEHIND_CHANCE,
  SNAKE_BEHIND_DISTANCE,
  SPAWN_GAP,
} from './config.js';
import { createGrasshopper } from './grasshopper.js';
import { nextRandom } from './random.js';
import { createSnake } from './snake.js';

export function stepSpawner(world, elapsed) {
  world.spawnClock -= elapsed;
  if (world.spawnClock > 0) return;
  world.spawnClock += SPAWN_GAP;
  if (world.foes.length >= MAX_FOES) return;
  world.foes.push(createFoe(world));
  world.spawned += 1;
}

function createFoe(world) {
  const { random, spawned } = world;
  if (spawned < OPENING_SNAKES) return snakeAt(world, SNAKE_AHEAD_DISTANCE);
  if (nextRandom(random) < GRASSHOPPER_CHANCE) return createGrasshopper(world);
  const behind = nextRandom(random) < SNAKE_BEHIND_CHANCE;
  return snakeAt(world, behind ? -SNAKE_BEHIND_DISTANCE : SNAKE_AHEAD_DISTANCE);
}

function snakeAt({ random, puppy }, along) {
  const x = (nextRandom(random) * 2 - 1) * CORRIDOR_HALF_WIDTH;
  return createSnake({ x, y: puppy.y + along }, puppy);
}
