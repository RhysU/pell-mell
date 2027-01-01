import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { TICK_RATE } from '../src/logic/config.js';
import { stretchAt } from '../src/logic/path.js';
import { createWorld, stepWorld } from '../src/logic/world.js';
import { createCompetent, createDodger, createSprinter, createTypist, runner, turret } from '../test/bots.js';

// Fail when a bot that stands for a fair player wins less often than this.
const FAIR_SHARES = { competent: 0.9, typist: 0.75 };
const LONGEST = 600 * TICK_RATE;
const games = Number(process.argv[2] ?? 100);
const level = Number(process.argv[3] ?? 1);

const placeOf = ({ level, progress, atBoss, mother }) => {
  if (mother) return `phase ${mother.hearts + 1}`;
  return atBoss ? 'boss' : stretchAt(level, progress).look;
};

// Time each part from the last fresh start, since a fall begins it again.
const play = (createBot, seed) => {
  const world = createWorld({ seed, level });
  const bot = createBot();
  const game = { falls: [], hits: 0, slow: 0, hill: 0, boss: 0 };
  let begun = 0;
  while (!world.over && world.tick < LONGEST) {
    const { lives, atBoss, puppy: { health } } = world;
    stepWorld(world, bot(world));
    if (!atBoss && world.puppy.health < health) game.hits += 1;
    if (world.slow) game.slow += 1 / TICK_RATE;
    if (world.lives < lives) {
      game.falls.push([placeOf(world), world.puppy.hurtBy]);
      begun = world.tick;
    }
    if (world.atBoss && !atBoss) {
      game.hill = (world.tick - begun) / TICK_RATE;
      begun = world.tick;
    }
  }
  if (world.won) game.boss = (world.tick - begun) / TICK_RATE;
  return { ...game, won: world.won, seconds: world.tick / TICK_RATE };
};

const median = (numbers) => Math.round(numbers.toSorted((a, b) => a - b)[Math.floor(numbers.length / 2)] ?? NaN);

const tally = (names) => {
  const counts = {};
  for (const name of names) counts[name] = (counts[name] ?? 0) + 1;
  return Object.entries(counts).sort(([, a], [, b]) => b - a).map(([name, count]) => `${name} ${count}`).join(', ');
};

const report = (name, played) => {
  const wins = played.filter(({ won }) => won).length;
  const falls = played.flatMap((game) => game.falls);
  const spent = (part) => median(played.map((game) => game[part]).filter(Boolean));
  console.log(`${name}: won ${wins} of ${games}`);
  console.log(`  without a fall: ${played.filter((game) => game.won && !game.falls.length).length}`);
  console.log(`  median seconds: game ${spent('seconds')}, path ${spent('hill')}, boss ${spent('boss')}, slowed ${spent('slow')}`);
  console.log(`  hits on the path, per game: ${(played.reduce((sum, { hits }) => sum + hits, 0) / games).toFixed(1)}`);
  console.log(`  falls by place: ${tally(falls.map(([place]) => place))}`);
  console.log(`  falls by cause: ${tally(falls.map(([, cause]) => cause))}`);
  return wins;
};

const BOTS = { runner: () => runner, turret: () => turret, dodger: createDodger, competent: createCompetent, typist: createTypist, sprinter: createSprinter };

const NAMES = Object.keys(BOTS);
const deals = NAMES.flatMap((name) => Array.from({ length: games }, (_, index) => ({ name, seed: index + 1 })));

// Deal the games out in turn, so each thread gets its share of every bot.
const playShare = ({ share, threads }) => deals
  .filter((_, index) => index % threads === share)
  .map(({ name, seed }) => play(BOTS[name], seed));

const playAll = async () => {
  const threads = availableParallelism();
  const shares = await Promise.all(Array.from({ length: threads }, (_, share) => new Promise((resolve, reject) => {
    new Worker(new URL(import.meta.url), { argv: process.argv.slice(2), workerData: { share, threads } })
      .once('message', resolve)
      .once('error', reject);
  })));
  return deals.map((_, index) => shares[index % threads][Math.floor(index / threads)]);
};

if (isMainThread) {
  const played = await playAll();
  for (const [index, name] of NAMES.entries()) {
    const wins = report(name, played.slice(index * games, (index + 1) * games));
    if (wins < (FAIR_SHARES[name] ?? 0) * games) process.exitCode = 1;
  }
} else {
  parentPort.postMessage(playShare(workerData));
}
