import { createCaterpillar } from './caterpillar.js';
import {
  CATERPILLAR_DISTANCE,
  DAWDLE_TIME,
  HIDDEN_DISTANCE,
  LIZARD_AHEAD_DISTANCE,
  LIZARD_BEHIND_DISTANCE,
  MAX_HASTE,
  MAX_STRAY_HASTE,
  PATIENCE,
  SNAKE_AHEAD_DISTANCE,
  SNAKE_BEHIND_DISTANCE,
  STRAY_STEP,
  TOAD_DISTANCE,
} from './config.js';
import { clamp } from './geometry.js';
import { nearestClump } from './grass.js';
import { createGrasshopper } from './grasshopper.js';
import { createLizard } from './lizard.js';
import { halfWidthAt, keepInside, strayFrom, stretchAt } from './path.js';
import { nextRandom } from './random.js';
import { createSnake, hideSnake } from './snake.js';
import { createSpider } from './spider.js';
import { createToad } from './toad.js';

const ENTRANCES = {
  snakeAhead: (world) => createSnake(spotAlong(world, SNAKE_AHEAD_DISTANCE), world.puppy),
  snakeBehind: (world) => createSnake(spotAlong(world, -SNAKE_BEHIND_DISTANCE), world.puppy),
  snakeHidden: (world) => hideSnake(nearestClump(world, spotAlong(world, HIDDEN_DISTANCE)), world.puppy),
  grasshopper: createGrasshopper,
  grasshopperBehind: (world) => createGrasshopper(world, 1),
  toad: (world) => createToad(spotAlong(world, TOAD_DISTANCE)),
  spider: (world) => createSpider(world, 0),
  spiderBehind: (world) => createSpider(world, Math.PI),
  caterpillar: (world) => createCaterpillar(spotAlong(world, CATERPILLAR_DISTANCE), world.puppy),
  lizard: (world) => createLizard(world, spotAlong(world, LIZARD_AHEAD_DISTANCE)),
  lizardBehind: (world) => createLizard(world, spotAlong(world, -LIZARD_BEHIND_DISTANCE)),
};

export function stepSpawner(world, elapsed) {
  const { spawnGap, maxFoes, foes } = stretchAt(world.level, world.progress);
  const dawdle = dawdleOf(world);
  const haste = Math.min(MAX_HASTE, dawdle * strayOf(world));
  world.spawnClock -= elapsed * haste;
  if (world.spawnClock > 0) return;
  world.spawnClock += spawnGap;
  if (world.foes.length >= Math.floor(maxFoes * haste)) return;
  const entrances = dawdle > 1 ? world.level.crowd : foes;
  const entrance = entrances[Math.floor(nextRandom(world.random) * entrances.length)];
  world.foes.push(ENTRANCES[entrance](world));
}

// Crowd a puppy who dawdles, from both sides.
function dawdleOf({ idle }) {
  return clamp(1 + (idle - PATIENCE) / DAWDLE_TIME, 1, MAX_HASTE);
}

// Send more of the same foes the farther he strays from the path.
function strayOf({ level, puppy }) {
  return Math.min(MAX_STRAY_HASTE, 1 + strayFrom(level, puppy) / STRAY_STEP);
}

// Send a foe ahead when the first fence leaves no room behind.
function spotAlong({ level, random, puppy }, along) {
  const y = puppy.y + (puppy.y + along < 0 ? -along : along);
  const x = puppy.x + (nextRandom(random) * 2 - 1) * halfWidthAt(level, y);
  return keepInside(level, { x, y });
}
