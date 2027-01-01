const PATH = [
  { look: 'fence', name: 'Under the fence', length: 6, halfWidth: 6, walled: true },
  { look: 'meadow', name: 'Through the meadow', length: 62, halfWidth: 6, wanders: true, clumps: { path: 6, sides: 30 } },
  { look: 'road', name: 'Down the road', length: 58, halfWidth: 6, wanders: true },
  { look: 'bridge', name: 'Over the bridge', length: 58, halfWidth: 3, walled: true },
  { look: 'grass', name: 'Across the green grass', length: 58, halfWidth: 6, wanders: true, clumps: { path: 26, sides: 170 } },
  { look: 'hill', name: 'Up the hill', length: 58, halfWidth: 6, wanders: true },
];

// Draw each stretch's foes evenly from its list, so repeat a foe to favor it.
const LEVEL_ONE = {
  sign: 'No desserts ever unless puppies never dig holes under this fence again!',
  sense: 'sight',
  dessert: 'shortcake',
  prelude: 7,
  siblings: ['thrower'],
  bossHealth: 25,
  taunt: 'What in the world are you doing?',
  triumph: 'As happy as a lark',
  crowd: ['snakeAhead', 'snakeBehind', 'grasshopper'],
  stretches: layPath({
    fence: { spawnGap: 3.5, maxFoes: 2, foes: ['snakeAhead'] },
    meadow: { spawnGap: 1.7, maxFoes: 4, foes: ['snakeAhead', 'snakeAhead', 'snakeBehind'] },
    road: { spawnGap: 3, maxFoes: 1, foes: ['grasshopper'] },
    bridge: { spawnGap: 1.7, maxFoes: 3, foes: ['snakeAhead'] },
    grass: { spawnGap: 2.2, maxFoes: 4, foes: ['snakeHidden', 'grasshopperBehind'] },
    hill: { spawnGap: 1.6, maxFoes: 5, foes: ['snakeAhead', 'snakeBehind', 'grasshopper'] },
  }),
};

const LEVEL_TWO = {
  sign: 'Don’t ever ever dig holes under this fence!',
  sense: 'hearing',
  dessert: 'custard',
  prelude: 4,
  siblings: ['shover'],
  bossHealth: 25,
  taunt: 'What in the world are you doing?',
  triumph: 'As happy as a lark',
  crowd: ['toad', 'spider', 'spiderBehind'],
  stretches: layPath({
    fence: { spawnGap: 2.5, maxFoes: 2, foes: ['toad'] },
    meadow: { spawnGap: 1.1, maxFoes: 5, foes: ['toad'] },
    road: { spawnGap: 1.2, maxFoes: 4, foes: ['spider', 'spider', 'toad', 'toad', 'toad'] },
    bridge: { spawnGap: 1.1, maxFoes: 3, foes: ['spider'] },
    grass: { spawnGap: 1.1, maxFoes: 5, foes: ['spiderBehind', 'spiderBehind', 'toad', 'toad', 'toad'] },
    hill: { spawnGap: 0.9, maxFoes: 6, foes: ['toad', 'spider', 'toad', 'spiderBehind'] },
  }),
};

const LEVEL_THREE = {
  sign: 'Don’t ever dig holes under this fence!',
  sense: 'smell',
  dessert: 'pudding',
  prelude: 15,
  siblings: ['cook', 'bully'],
  bossHealth: 19,
  taunt: 'What in the world are you doing?',
  triumph: 'As happy as a lark',
  crowd: ['caterpillar', 'lizard', 'lizardBehind'],
  stretches: layPath({
    fence: { spawnGap: 3, maxFoes: 2, foes: ['caterpillar'] },
    meadow: { spawnGap: 1.5, maxFoes: 5, foes: ['caterpillar'] },
    road: { spawnGap: 1.8, maxFoes: 2, foes: ['lizard'] },
    bridge: { spawnGap: 2.2, maxFoes: 3, foes: ['caterpillar'] },
    grass: { spawnGap: 2, maxFoes: 3, foes: ['lizard', 'lizardBehind'] },
    hill: { spawnGap: 1.5, maxFoes: 5, foes: ['caterpillar', 'caterpillar', 'lizard', 'lizardBehind'] },
  }),
};

// Mother has no stretches to cross. He meets her at the fence, and each heart ends a phase.
const LEVEL_FOUR = {
  sign: 'Your Mother is greatly displeased',
  farewell: 'Dear me.',
  scoldings: ['So you’re the little puppies!', 'What? Good little puppies?'],
  prelude: 20,
  lullaby: true,
  stretches: [{ look: 'yard', name: 'Home', start: 0, length: 20, halfWidth: 6, clumps: { path: 0, sides: 16 } }],
  phases: [
    {
      sign: 'No desserts ever',
      sense: 'sight',
      reach: 3,
      health: 12,
      fells: 1,
      flung: ['snake', 'snake', 'grasshopper'],
      flingGap: 1.6,
      maxFoes: 4,
      teases: true,
      swing: { width: 3, depth: 1, rate: 1, shy: 1.5, speed: 4.5 },
      beat: 8,
    },
    {
      sign: 'Straight to bed.',
      sense: 'hearing',
      reach: 4,
      health: 15,
      fells: 2,
      flung: ['toad', 'toad', 'spider'],
      flingGap: 1.6,
      maxFoes: 4,
      dropped: 'blanket',
      dropGap: 5,
      swing: { width: 4, depth: 1.5, rate: 1.2, shy: 2.5, speed: 6 },
      beat: 9,
    },
    {
      sign: 'What a pity you’re so poky!',
      sense: 'smell',
      reach: 5,
      health: 18,
      fells: 3,
      flung: ['caterpillar', 'lizard'],
      flingGap: 1.5,
      maxFoes: 5,
      dropped: 'empty',
      dropGap: 0.8,
      swing: { width: 5, depth: 2, rate: 1.4, shy: 3.5, speed: 7.5 },
      beat: 10,
    },
  ],
};

export const LEVELS = { 1: LEVEL_ONE, 2: LEVEL_TWO, 3: LEVEL_THREE, 4: LEVEL_FOUR };

// Count the levels before Mother, who is the final boss.
const COUNT = Object.values(LEVELS).filter(({ phases }) => !phases).length;

export const nameLevel = (number) => (LEVELS[number].phases ? 'Final boss' : `Level ${number} of ${COUNT}`);

function layPath(patterns) {
  let start = 0;
  return PATH.map((stretch) => {
    const laid = { ...stretch, ...patterns[stretch.look], start };
    start += stretch.length;
    return laid;
  });
}
