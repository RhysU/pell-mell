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
  CROAK_BEAT,
  CROAK_BEATS,
  CUSTARD_GAP,
  CUSTARDS,
  FAN_GAP,
  FANS,
  LOB_SCATTER,
  RING_GAP,
  RINGS,
  SNAKE_WEAVE_ANGLE,
  STREAM_COUNT,
  STREAM_GAP,
  STREAM_WEAVE,
} from './config.js';
import { angleTo, spotToward } from './geometry.js';
import { burst } from './grasshopper.js';
import { lob } from './lobs.js';
import { nextRandom } from './random.js';
import { fireShot } from './shots.js';
import { fireStream } from './snake.js';
import { spit } from './spider.js';
import { croakBeat } from './toad.js';
import { sin } from './trig.js';

// Arm a sibling with his level's dessert, and have him shoot like its monsters. Pounces and shoves need no arms.
export const DESSERTS = {
  shortcake: {
    // Let the cream wear off before the next blanket. It would speed that too.
    routine: ['shoot', 'berries', 'blanket', 'shoot', 'pounce', 'cream', 'shoot', 'berries', 'pounce'],
    patterns: ['stream', 'rings'],
    volleys: {
      stream: { count: STREAM_COUNT, gap: STREAM_GAP, launch: weaveStream },
      rings: { count: RINGS, gap: RING_GAP, launch: burst },
      berries: { count: BERRY_COUNT, gap: BERRY_GAP, launch: lobAround('strawberry') },
      cream: { count: CREAM_COUNT, gap: CREAM_GAP, launch: sprayCream },
      blanket: { count: 1, gap: BLANKET_WINDUP, launch: throwBlanket },
    },
  },
  custard: {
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

// Weave the stream as a snake does, and follow the puppy with it.
function weaveStream(world, sibling, thrown) {
  fireStream(world, sibling, angleTo(sibling, world.puppy) + sin(thrown * STREAM_WEAVE) * SNAKE_WEAVE_ANGLE);
}

function sprayCream(world, sibling, thrown) {
  const sweep = (thrown / (CREAM_COUNT - 1) - 0.5) * CREAM_FAN;
  fireShot(world, sibling, angleTo(sibling, world.puppy) + sweep, { speed: CREAM_SPEED, kind: 'cream' });
}

function throwBlanket(world, sibling) {
  fireShot(world, sibling, angleTo(sibling, world.puppy), { speed: BLANKET_SPEED, kind: 'blanket' });
}
