const PATH = [
  { look: 'fence', name: 'Digging under the fence', length: 60, halfWidth: 6 },
  { look: 'meadow', name: 'Wandering the meadow', length: 60, halfWidth: 6 },
  { look: 'road', name: 'Following the road', length: 60, halfWidth: 6 },
  { look: 'bridge', name: 'Crossing the bridge', length: 60, halfWidth: 3 },
  { look: 'grass', name: 'Cutting through the grass', length: 60, halfWidth: 6 },
  { look: 'hill', name: 'Climbing the hill', length: 60, halfWidth: 6 },
];

// Draw each stretch's foes evenly from its list, so repeat a foe to favor it.
const LEVEL_ONE = {
  dessert: 'shortcake',
  boss: 'sibling',
  taunt: 'What in the world are you doing?',
  crowd: ['snakeAhead', 'snakeBehind', 'grasshopper'],
  stretches: layPath({
    fence: { spawnGap: 4, maxFoes: 2, foes: ['snakeAhead'] },
    meadow: { spawnGap: 2.2, maxFoes: 4, foes: ['snakeAhead', 'snakeAhead', 'snakeBehind'] },
    road: { spawnGap: 3, maxFoes: 1, foes: ['grasshopper'] },
    bridge: { spawnGap: 2.5, maxFoes: 3, foes: ['snakeAhead'] },
    grass: { spawnGap: 2.2, maxFoes: 4, foes: ['snakeHidden', 'grasshopperBehind'] },
    hill: { spawnGap: 1.8, maxFoes: 5, foes: ['snakeAhead', 'snakeBehind', 'grasshopper'] },
  }),
};

export const LEVELS = { 1: LEVEL_ONE };

function layPath(patterns) {
  let start = 0;
  return PATH.map((stretch) => {
    const laid = { ...stretch, ...patterns[stretch.look], start };
    start += stretch.length;
    return laid;
  });
}
