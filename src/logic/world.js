import { stepBarks } from './barks.js';
import {
  DESSERT_RANGE, ENDING_TIME, FIRST_SPAWN_TIME, LIVES, LULL_TIME, MAX_HEALTH, MAX_POKINESS, TICK, WIN_TIME,
} from './config.js';
import { agePuffs, landBarks, stepFoes, touchPuppy } from './foes.js';
import { distanceBetween } from './geometry.js';
import { cutGrass, growGrass } from './grass.js';
import { paceOf } from './hindrance.js';
import { LEVELS } from './levels.js';
import { dryPatches, stepLobs } from './lobs.js';
import {
  barkAtShadow, createMother, isHeartCaught, isLoved, rouseMother, startScold, stepEnding, stepMother, stepScold,
} from './mother.js';
import { dessertSpot, goalOf } from './path.js';
import { createPuppy, stepPuppy } from './puppy.js';
import { createRandom } from './random.js';
import { landShots, moveShots } from './shots.js';
import { createSiblings } from './sibling.js';
import { stepSpawner } from './spawner.js';
import { blockPuppy } from './webs.js';

export function createWorld({ seed, god = false, level = 1, lives = LIVES, boss = false }) {
  const { phases } = LEVELS[level];
  const world = {
    tick: 0,
    random: createRandom(seed),
    level: LEVELS[level],
    lives,
    atBoss: boss || Boolean(phases),
    mother: phases ? createMother() : null,
    dessert: null,
    won: false,
    over: false,
    god,
    puffs: [],
    felled: 0,
    seed,
    still: false,
  };
  resume(world, { pokiness: phases ? MAX_POKINESS : 0 });
  return world;
}

export function stepWorld(world, input) {
  if (world.over) return;
  const scolded = world.mother?.scold > 0;
  world.still = world.lull > 0 || scolded;
  if (world.lull > 0) rest(world);
  else if (scolded) heed(world);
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
  stepLobs(world, elapsed);
  if (world.mother) stepMother(world, elapsed);
  else if (!world.atBoss) stepSpawner(world, elapsed);
  cutGrass(world);
  landBarks(world);
  if (world.mother) barkAtShadow(world);
  landShots(world);
  touchPuppy(world);
  blockPuppy(world);
  senseDessert(world);
  settle(world);
}

// Sense the dessert once he nears it, and keep track of it through the fight.
function senseDessert(world) {
  const { level, puppy, atBoss, dessert } = world;
  if (!level.dessert) return;
  const spot = dessertSpot(level);
  const isSensed = atBoss || distanceBetween(spot, puppy) <= DESSERT_RANGE;
  world.dessert = isSensed ? { ...spot, age: (dessert?.age ?? 0) + TICK } : null;
}

function settle(world) {
  const { puppy, level, atBoss, foes, mother } = world;
  if (puppy.health === 0) fall(world);
  else if (mother) settleHeart(world);
  else if (atBoss && foes.length === 0) win(world);
  else if (!atBoss && puppy.y >= goalOf(level)) meetBoss(world);
}

// Each heart ends a phase and heals him. The last one wins her love.
function settleHeart(world) {
  if (!isHeartCaught(world)) return;
  const { mother, puffs } = world;
  puffs.push({ x: mother.heart.x, y: mother.heart.y, age: 0 });
  mother.hearts += 1;
  world.puppy.blanketed = false;
  meetBoss(world);
  if (isLoved(world)) mother.health = 0;
  startScold(world);
}

function endIt(world) {
  win(world);
  world.lull = ENDING_TIME;
}

// Let her scold him, then go on or end.
function heed(world) {
  agePuffs(world, TICK);
  world.leaving.age += TICK;
  stepScold(world);
  if (world.mother.scold === 0 && isLoved(world)) endIt(world);
}

function fall(world) {
  world.lives -= 1;
  world.lull = LULL_TIME;
}

function win(world) {
  world.won = true;
  world.lull = WIN_TIME;
}

// Hold still after a fall or a win, then move on.
function rest(world) {
  agePuffs(world, TICK);
  world.leaving.age += TICK;
  if (world.won && world.mother) stepEnding(world);
  world.lull -= TICK;
  if (world.lull > 0) return;
  if (world.won || world.lives === 0) world.over = true;
  else resume(world, world.puppy);
}

// Start at the boss once he has reached it. Grow back the grass. Face Mother's fence.
function resume(world, { pokiness = 0, tapped = false } = {}) {
  const y = world.atBoss ? goalOf(world.level) : 0;
  const puppy = { ...createPuppy(y, world.mother ? Math.PI : 0), pokiness, tapped };
  Object.assign(world, { puppy, progress: y, idle: 0 });
  world.clumps = growGrass(world.level, world.seed);
  clearField(world);
  if (world.atBoss) meetBoss(world);
}

// Send off every foe and shot as the boss arrives. They fade, and harm nobody.
function meetBoss(world) {
  const { foes, shots } = world;
  clearField(world);
  Object.assign(world, { atBoss: true, leaving: { foes, shots, age: 0 } });
  world.puppy.health = MAX_HEALTH;
  if (world.mother) rouseMother(world);
  else world.foes.push(...createSiblings(world));
}

function clearField(world) {
  Object.assign(world, {
    lull: 0,
    slow: false,
    spawnClock: FIRST_SPAWN_TIME,
    foes: [],
    shots: [],
    barks: [],
    lobs: [],
    patches: [],
    leaving: { foes: [], shots: [], age: 0 },
  });
}
