import {
  BERRY_COUNT,
  BERRY_GAP,
  BLANKET_SPEED,
  BLANKET_WINDUP,
  BOWL_GAP,
  BOWLS,
  CREAM_COUNT,
  CREAM_FAN,
  CREAM_GAP,
  CREAM_SPEED,
  DOLLOP_GAP,
  DOLLOPS,
  LOB_SCATTER,
} from './config.js';
import { angleTo, spotToward } from './geometry.js';
import { lob } from './lobs.js';
import { nextRandom } from './random.js';
import { fireShot } from './shots.js';

// Arm a sibling with his level's dessert. Pounces and shoves need no arms.
export const DESSERTS = {
  shortcake: {
    // Let the cream wear off before the next blanket. It would speed that too.
    routine: ['berries', 'blanket', 'pounce', 'cream', 'berries', 'pounce', 'pounce'],
    volleys: {
      berries: { count: BERRY_COUNT, gap: BERRY_GAP, launch: lobAround('strawberry') },
      cream: { count: CREAM_COUNT, gap: CREAM_GAP, launch: sprayCream },
      blanket: { count: 1, gap: BLANKET_WINDUP, launch: throwBlanket },
    },
  },
  custard: {
    routine: ['dollops', 'shove', 'bowls', 'shove'],
    volleys: {
      dollops: { count: DOLLOPS, gap: DOLLOP_GAP, launch: lobAround('dollop') },
      bowls: { count: BOWLS, gap: BOWL_GAP, launch: lobAround('bowl') },
    },
  },
};

// Aim the first lob at him, and scatter the rest around him.
function lobAround(kind) {
  return (world, sibling, thrown) => {
    const { random, puppy } = world;
    const angle = nextRandom(random) * 2 * Math.PI;
    const distance = thrown === 0 ? 0 : nextRandom(random) * LOB_SCATTER;
    lob(world, kind, sibling, spotToward(puppy, angle, distance));
  };
}

function sprayCream(world, sibling, thrown) {
  const sweep = (thrown / (CREAM_COUNT - 1) - 0.5) * CREAM_FAN;
  fireShot(world, sibling, sibling.facing + sweep, { speed: CREAM_SPEED, kind: 'cream' });
}

function throwBlanket(world, sibling) {
  fireShot(world, sibling, angleTo(sibling, world.puppy), { speed: BLANKET_SPEED, kind: 'blanket' });
}
