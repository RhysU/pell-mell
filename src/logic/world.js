import { stepBarks } from './barks.js';
import { FIRST_SPAWN_TIME, SLOW_SCALE, TICK } from './config.js';
import { agePuffs, landBarks, stepFoes, touchPuppy } from './foes.js';
import { createPuppy, stepPuppy } from './puppy.js';
import { createRandom } from './random.js';
import { landShots, moveShots } from './shots.js';
import { stepSpawner } from './spawner.js';

export function createWorld({ seed, god = false }) {
  return {
    tick: 0,
    random: createRandom(seed),
    progress: 0,
    slow: false,
    over: false,
    god,
    puppy: createPuppy(),
    spawnClock: FIRST_SPAWN_TIME,
    spawned: 0,
    foes: [],
    shots: [],
    barks: [],
    puffs: [],
  };
}

export function stepWorld(world, input) {
  if (world.over) return;
  stepPuppy(world, input);
  stepBarks(world);
  const elapsed = world.slow ? TICK * SLOW_SCALE : TICK;
  moveShots(world, elapsed);
  agePuffs(world, elapsed);
  stepFoes(world, elapsed);
  stepSpawner(world, elapsed);
  landBarks(world);
  landShots(world);
  touchPuppy(world);
  world.tick += 1;
}
