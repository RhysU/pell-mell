import { shed } from './caterpillar.js';
import {
  BERRY_COUNT,
  BERRY_GAP,
  BERRY_SPREAD,
  BLANKET_BOW,
  BLANKET_SPEED,
  BLANKET_WINDUP,
  BOSS_SHED_SPEED,
  BOWL_GAP,
  BOWLS,
  BULLY_DISTANCE,
  COOK_DISTANCE,
  CREAM_COUNT,
  CREAM_FAN,
  CREAM_GUST,
  CREAM_LIFE,
  CREAM_OUT_TIME,
  CREAM_REACH,
  CREAM_WINDUP,
  CROAK_BEAT,
  CROAK_BEATS,
  CUSTARD_GAP,
  CUSTARDS,
  FAN_GAP,
  FANS,
  LOB_SCATTER,
  PROWL_DISTANCE,
  PUDDING_BOWLS,
  PUDDING_GAP,
  PUDDINGS,
  RING_GAP,
  RINGS,
  SHED_RING_GAP,
  SHED_RINGS,
  SNAKE_WEAVE_ANGLE,
  SNAP_GAP,
  SNAPS,
  STREAM_COUNT,
  STREAM_GAP,
  STREAM_WEAVE,
} from './config.js';
import { angleTo, distanceBetween, spotToward } from './geometry.js';
import { burst } from './grasshopper.js';
import { snap } from './lizard.js';
import { lob } from './lobs.js';
import { nextRandom } from './random.js';
import { fireShot } from './shots.js';
import { fireStream } from './snake.js';
import { spit } from './spider.js';
import { croakBeat } from './toad.js';
import { sin } from './trig.js';

// Shoot like the caterpillar or the lizard.
const LAST_PATTERNS = {
  bristles: { count: SHED_RINGS, gap: SHED_RING_GAP, launch: (world, foe) => shed(world, foe, BOSS_SHED_SPEED) },
  snaps: { count: SNAPS, gap: SNAP_GAP, launch: snap },
};

// Arm each sibling with his level's dessert, and have him shoot like its monsters. Pounces and shoves need no arms.
export const ARMS = {
  thrower: {
    distance: PROWL_DISTANCE,
    // Let the cream wear off before the next blanket. It would speed that too.
    routine: ['shoot', 'berries', 'blanket', 'shoot', 'pounce', 'cream', 'encore', 'berries', 'pounce'],
    patterns: ['stream', 'rings'],
    volleys: {
      stream: { count: STREAM_COUNT, gap: STREAM_GAP, launch: weaveStream },
      rings: { count: RINGS, gap: RING_GAP, launch: burst },
      berries: { count: BERRY_COUNT, gap: BERRY_GAP, launch: lobBerry },
      cream: { count: 1, gap: CREAM_WINDUP, launch: sprayCream },
      blanket: { count: 1, gap: BLANKET_WINDUP, launch: throwBlanket },
    },
  },
  shover: {
    distance: PROWL_DISTANCE,
    // Throw more bowls than dollops. A bowl bursts into one more pattern to dodge.
    routine: ['shoot', 'bowls', 'shove', 'shoot', 'custards', 'shove'],
    patterns: ['fans', 'spiral'],
    volleys: {
      fans: { count: FANS, gap: FAN_GAP, launch: spit },
      spiral: { count: CROAK_BEATS, gap: CROAK_BEAT, launch: croakBeat },
      bowls: { count: BOWLS, gap: BOWL_GAP, launch: lobAround('bowl') },
      custards: { count: CUSTARDS, gap: CUSTARD_GAP, launch: lobAround('dollop', 'bowl') },
    },
  },
  cook: {
    distance: COOK_DISTANCE,
    routine: ['shoot', 'puddings', 'shoot', 'bowls'],
    patterns: Object.keys(LAST_PATTERNS),
    volleys: {
      ...LAST_PATTERNS,
      puddings: { count: PUDDINGS, gap: PUDDING_GAP, launch: lobAround('dollop') },
      bowls: { count: PUDDING_BOWLS, gap: BOWL_GAP, launch: lobAround('bowl') },
    },
  },
  bully: {
    distance: BULLY_DISTANCE,
    herds: true,
    routine: ['shoot', 'shove', 'blanket', 'shoot', 'shove', 'shove'],
    patterns: Object.keys(LAST_PATTERNS),
    volleys: {
      ...LAST_PATTERNS,
      blanket: { count: 1, gap: BLANKET_WINDUP, launch: throwBlanket },
    },
  },
};

// Aim the first lob at him, and scatter the rest around him. Take the kinds in turn.
function lobAround(...kinds) {
  return (world, sibling, thrown) => {
    const { random, puppy } = world;
    const angle = nextRandom(random) * 2 * Math.PI;
    const distance = thrown === 0 ? 0 : nextRandom(random) * LOB_SCATTER;
    lob(world, kinds[thrown % kinds.length], sibling, spotToward(puppy, angle, distance));
  };
}

// Aim the first berry at him, and one to each side, so their slicks lie apart.
function lobBerry(world, sibling, thrown) {
  const { puppy } = world;
  const side = [0, -1, 1][thrown];
  lob(world, 'strawberry', sibling, spotToward(puppy, angleTo(puppy, sibling) + Math.PI / 2, side * BERRY_SPREAD));
}

// Weave the stream as a snake does, and follow the puppy with it.
function weaveStream(world, sibling, thrown) {
  fireStream(world, sibling, angleTo(sibling, world.puppy) + sin(thrown * STREAM_WEAVE) * SNAKE_WEAVE_ANGLE);
}

// Scatter the puffs before him, all to blow his way at once.
function sprayCream(world, sibling) {
  const { random, puppy } = world;
  const heading = angleTo(sibling, puppy);
  const speed = distanceBetween(sibling, puppy) / CREAM_OUT_TIME;
  const gust = spotToward({ x: 0, y: 0 }, heading, CREAM_GUST);
  const { least, most } = CREAM_REACH;
  for (let index = 0; index < CREAM_COUNT; index += 1) {
    const sweep = ((index + nextRandom(random)) / CREAM_COUNT - 0.5) * CREAM_FAN;
    const reach = least + nextRandom(random) * (most - least);
    fireShot(world, sibling, heading + sweep, { kind: 'cream', speed: speed * reach, life: CREAM_LIFE, gust });
  }
}

// Throw it like a boomerang: one full circle out through him, and back to the thrower.
function throwBlanket(world, sibling) {
  const { random, puppy } = world;
  const side = nextRandom(random) < 0.5 ? -1 : 1;
  const radius = distanceBetween(sibling, puppy) / (2 * sin(BLANKET_BOW));
  const turning = BLANKET_SPEED / radius;
  fireShot(world, sibling, angleTo(sibling, puppy) - side * BLANKET_BOW, {
    speed: BLANKET_SPEED, kind: 'blanket', bend: side * turning, life: (2 * Math.PI) / turning,
  });
}
