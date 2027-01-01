import { stepBarks } from './barks.js';
import { dryPatches, stepBerries } from './berries.js';
import { FIRST_SPAWN_TIME, LIVES, LULL_TIME, MAX_HEALTH, TICK } from './config.js';
import { agePuffs, landBarks, stepFoes, touchPuppy } from './foes.js';
import { rememberPlace } from './geometry.js';
import { paceOf } from './hindrance.js';
import { LEVELS } from './levels.js';
import { goalOf } from './path.js';
import { createPuppy, stepPuppy } from './puppy.js';
import { createRandom } from './random.js';
import { landShots, moveShots } from './shots.js';
import { createSibling } from './sibling.js';
import { stepSpawner } from './spawner.js';

const BOSSES = { sibling: createSibling };

export function createWorld({ seed, god = false, level = 1, lives = LIVES, boss = false }) {
  const world = {
    tick: 0,
    random: createRandom(seed),
    level: LEVELS[level],
    lives,
    atBoss: boss,
    won: false,
    over: false,
    god,
    puffs: [],
  };
  resume(world);
  return world;
}

export function stepWorld(world, input) {
  if (world.over) return;
  if (world.lull > 0) rest(world);
  else play(world, input);
  world.tick += 1;
}

function play(world, input) {
  stepPuppy(world, input);
  stepBarks(world);
  const elapsed = TICK * paceOf(world);
  moveShots(world, elapsed);
  agePuffs(world, elapsed);
  world.leaving.age += TICK;
  dryPatches(world, elapsed);
  stepFoes(world, elapsed);
  stepBerries(world, elapsed);
  if (!world.atBoss) stepSpawner(world, elapsed);
  landBarks(world);
  landShots(world);
  touchPuppy(world);
  settle(world);
}

function settle(world) {
  const { puppy, level, atBoss, foes } = world;
  if (puppy.health === 0) fall(world);
  else if (atBoss && foes.length === 0) win(world);
  else if (!atBoss && puppy.y >= goalOf(level)) meetBoss(world);
}

function fall(world) {
  world.lives -= 1;
  hush(world);
}

function win(world) {
  world.won = true;
  hush(world);
}

// Stop each mover where it is, or the view keeps drawing its last step.
function hush(world) {
  const { puppy, foes, shots, barks, berries } = world;
  world.lull = LULL_TIME;
  puppy.lastFacing = puppy.facing;
  for (const mover of [puppy, ...foes, ...shots, ...barks, ...berries]) rememberPlace(mover);
  for (const leaper of [...foes, ...berries]) leaper.lastHeight = leaper.height;
}

// Hold still after a fall or a win, then move on.
function rest(world) {
  agePuffs(world, TICK);
  world.lull -= TICK;
  if (world.lull > 0) return;
  if (world.won || world.lives === 0) world.over = true;
  else resume(world, world.puppy);
}

// Start at the boss once he has reached it.
function resume(world, { pokiness = 0, tapped = false } = {}) {
  const y = world.atBoss ? goalOf(world.level) : 0;
  Object.assign(world, { puppy: { ...createPuppy(y), pokiness, tapped }, progress: y, idle: 0 });
  clearField(world);
  if (world.atBoss) meetBoss(world);
}

// Send off every foe and shot as the boss arrives. They fade, and harm nobody.
function meetBoss(world) {
  const { foes, shots } = world;
  clearField(world);
  Object.assign(world, { atBoss: true, leaving: { foes, shots, age: 0 } });
  world.puppy.health = MAX_HEALTH;
  world.foes.push(BOSSES[world.level.boss](world));
}

function clearField(world) {
  Object.assign(world, {
    lull: 0,
    slow: false,
    spawnClock: FIRST_SPAWN_TIME,
    foes: [],
    shots: [],
    barks: [],
    berries: [],
    patches: [],
    leaving: { foes: [], shots: [], age: 0 },
  });
}
