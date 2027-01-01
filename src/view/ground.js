import {
  BoxGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry,
} from 'three';
import { FENCE_LINE, OPEN_REACH } from '../logic/config.js';
import { dessertSpot, goalOf, halfWidthAt, middleAt } from '../logic/path.js';
import { createRandom, nextRandom } from '../logic/random.js';
import { cutout, tile } from './art.js';
import { createRibbon } from './ribbon.js';
import { scatter, scatterCrossed } from './scatter.js';
import { layFlat } from './shapes.js';
import { keepLevel } from './terrain.js';

const REACH = 108;
const PERIOD = 12;
const EDGE_WIDTH = 0.45;
const POST_GAP = 2;
const POST = { width: 0.22, height: 0.9 };
const SPREAD = 60;
// Cut wide ground this finely, so it bends.
const COLUMNS = 72;
const TURF_ROW = 4;
const FADE = 4;
const PLANTS = [
  { name: 'tuft', count: 150, size: 0.7, margin: 0 },
  { name: 'daisy', count: 36, size: 0.55, margin: 1 },
  { name: 'marigold', count: 24, size: 0.55, margin: 1 },
];
const PATH_HALF_WIDTH = 6;
const LOOKS = {
  fence: { path: 'path' },
  meadow: { path: 'path', flowers: { names: ['daisy', 'marigold'], count: 120, spread: 6 } },
  road: { path: 'road' },
  bridge: { path: 'planks', water: 'water' },
  grass: { path: 'lush', sides: 'lush' },
  hill: {
    path: 'slope',
    sides: 'slope',
    trail: 'clay',
    flowers: { names: ['daisy', 'daisy', 'thistle', 'aster', 'marigold'], count: 110, spread: 32 },
    trees: 9,
  },
  yard: {},
};
const ORDER = { turf: 0, sides: 1, path: 2, plants: 3, trail: 3.1, water: 3.2, planks: 3.4, flowers: 3.6, edges: 4, props: 6 };
// Draw foes and shots over the trees, so none can hide.
const TREE = { width: 4.5, height: 5.5, least: 13, most: 34, hides: false };
const TRAIL = { period: 24, short: 9 };
const HILLTOP = 40;
// Stand one tree in each square, but none near the dessert and the start of the fight.
const GROVE = { gap: 25, clear: 18, ahead: 10 };
const FENCE = { y: FENCE_LINE, width: 72, longer: 240, height: 1.7, aspect: 4 };
const HOLE = { reach: 0.7, width: 2.6, height: 1.3 };
const DESSERT_SIZE = 5;

// Skip depth on the ground, so coplanar layers never flicker.
const FLAT = { depthTest: false, depthWrite: false };

export const groundMaterial = (color) => new MeshBasicMaterial({ color, ...FLAT });

const strip = (width, length, material, order, columns, rows) => {
  const mesh = new Mesh(layFlat(new PlaneGeometry(width, length, columns, rows)), material);
  mesh.renderOrder = order;
  return mesh;
};

const createTurf = (texture, width) => {
  const map = tile(texture, width / PERIOD, (2 * REACH) / PERIOD);
  const material = new MeshBasicMaterial({ map, ...FLAT });
  return strip(width, 2 * REACH, material, ORDER.turf, COLUMNS, (2 * REACH) / TURF_ROW);
};

const steps = (gap, from, to) =>
  Array.from({ length: Math.floor((to - from) / gap) + 1 }, (_, i) => from + i * gap);

// Shift what grows beside the path along with it.
const bend = (level, plant) => ({ ...plant, x: plant.x + middleAt(level, plant.y) });

const flowerGeometry = (size) => layFlat(new PlaneGeometry(size, size));

// Sow one period over and over, well past the goal. Keep it off the path.
const createPlants = (random, level, texture, { count, size, margin }) => {
  const inner = margin && PATH_HALF_WIDTH + margin;
  const pattern = Array.from({ length: count }, () => ({
    x: Math.sign(nextRandom(random) - 0.5) * (inner + nextRandom(random) * (SPREAD - inner)),
    y: nextRandom(random) * PERIOD,
    size: 0.7 + nextRandom(random) * 0.6,
  }));
  const places = steps(PERIOD, -REACH, goalOf(level) + OPEN_REACH + REACH)
    .flatMap((start) => pattern.map((plant) => ({ ...plant, y: plant.y + start })))
    .map((plant) => bend(level, plant));
  const mesh = scatter(flowerGeometry(size), cutout(texture, FLAT), places);
  mesh.renderOrder = ORDER.plants;
  return mesh;
};

const createFlowers = (random, level, texture, { count, spread }, from, to) => {
  const places = Array.from({ length: count }, () => ({
    x: (2 * nextRandom(random) - 1) * spread,
    y: from + nextRandom(random) * (to - from),
    size: 0.7 + nextRandom(random) * 0.6,
  })).map((flower) => bend(level, flower));
  const mesh = scatter(flowerGeometry(0.55), cutout(texture, FLAT), places);
  mesh.renderOrder = ORDER.flowers;
  return mesh;
};

const createTrees = (random, level, texture, count, { start, length }) =>
  scatterCrossed(texture, TREE, Array.from({ length: count }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (TREE.least + nextRandom(random) * (TREE.most - TREE.least)),
    y: start + ((i + nextRandom(random)) / count) * length,
  })).map((tree) => bend(level, tree)));

// Scatter trees sparsely over the hilltop, as far as he can roam.
const createGrove = (random, texture, goal) => {
  const { gap, clear, ahead } = GROVE;
  const places = steps(gap, 0, OPEN_REACH - gap)
    .flatMap((along) => steps(gap, -OPEN_REACH, OPEN_REACH - gap).map((across) => ({
      x: across + nextRandom(random) * gap,
      y: goal + along + nextRandom(random) * gap,
    })))
    .filter(({ x, y }) => Math.hypot(x, y - goal - ahead) > clear);
  return scatterCrossed(texture, TREE, places);
};

// Wind a bare trail up the hill, narrowing to a point near the top.
const createTrail = (texture, level, { start, length }) => {
  const middle = (y) => middleAt(level, y) + 1.8 * Math.sin((y - start) / 7) + 0.9 * Math.sin((y - start) / 3.1);
  const top = start + length - TRAIL.short;
  const reach = (y) => 3 * Math.sqrt((top - y) / (top - start));
  return createRibbon(texture, {
    from: start,
    to: top,
    left: (y) => middle(y) - reach(y),
    right: (y) => middle(y) + reach(y),
    order: ORDER.trail,
    period: TRAIL.period,
    across: 'edge',
    fade: FADE,
  });
};

// Hide ground behind its own crest. Then clear the depth, so it hides nothing else.
const hideBehindItself = (mesh) => {
  Object.assign(mesh.material, { depthTest: true, depthWrite: true });
  mesh.onAfterRender = (renderer) => renderer.clearDepth();
  return mesh;
};

const createStretch = (art, level, random, stretch) => {
  const { path, sides, water, trail, flowers, trees } = LOOKS[stretch.look];
  const last = stretch === level.stretches.at(-1);
  const from = stretch.start;
  const end = from + stretch.length;
  const middle = (y) => middleAt(level, y);
  const width = (y) => halfWidthAt(level, y);
  const far = () => 2 * REACH;
  const lay = (name, reach, order, to, fade, columns) => createRibbon(art[name], {
    from,
    to,
    left: (y) => middle(y) - reach(y),
    right: (y) => middle(y) + reach(y),
    order,
    period: PERIOD,
    fade: from && fade,
    columns,
  });
  const pathEnd = last ? end : end + FADE;
  return [
    sides && hideBehindItself(
      lay(sides, far, ORDER.sides, last ? end + OPEN_REACH + REACH : end, FADE, COLUMNS),
    ),
    path && (water ? lay(path, width, ORDER.planks, end, 0) : lay(path, width, ORDER.path, pathEnd, FADE)),
    water && keepLevel(lay(water, far, ORDER.water, end, 0)),
    trail && createTrail(art[trail], level, stretch),
    ...(flowers?.names ?? []).map((name) =>
      createFlowers(random, level, art[name], flowers, from, last ? end + HILLTOP : end)),
    ...(trees ? createTrees(random, level, art.tree, trees, stretch) : []),
    ...(trees ? createGrove(random, art.tree, end) : []),
  ].filter(Boolean);
};

// Wall only the fence and the bridge. Run the first walls back to the fence.
const wallsOf = ({ stretches }) => stretches
  .filter(({ walled }) => walled)
  .map(({ start, length }) => ({ from: start || FENCE.y, to: start + length }));

const createEdges = (texture, level) => wallsOf(level).flatMap(({ from, to }) => {
  const inner = (y) => halfWidthAt(level, y);
  const outer = (y) => inner(y) + EDGE_WIDTH;
  const shape = { from, to, order: ORDER.edges, period: PERIOD, across: 'edge' };
  return [
    createRibbon(texture, { ...shape, left: (y) => -outer(y), right: (y) => -inner(y) }),
    createRibbon(texture, { ...shape, left: inner, right: outer }),
  ];
});

const createPosts = (map, level) => {
  const height = POST.height / 2;
  const places = wallsOf(level).flatMap(({ from, to }) => steps(POST_GAP, from, to));
  const along = places.flatMap((y) => {
    const x = halfWidthAt(level, y) + EDGE_WIDTH;
    return [-x, x].map((side) => ({ x: side, y, height }));
  });
  const geometry = new BoxGeometry(POST.width, POST.height, POST.width);
  const mesh = scatter(geometry, new MeshBasicMaterial({ map }), along);
  mesh.renderOrder = ORDER.props;
  return mesh;
};

const createFence = (texture, width) => {
  const map = tile(texture, width / (FENCE.height * FENCE.aspect), 1);
  const mesh = new Mesh(new PlaneGeometry(width, FENCE.height), cutout(map, { side: DoubleSide }));
  mesh.position.set(0, FENCE.height / 2, -FENCE.y);
  mesh.renderOrder = ORDER.props;
  return mesh;
};

// Dig a mouth on each side of the fence.
const createHoles = (texture) => [-1, 1].map((side) => {
  const mesh = strip(HOLE.width, HOLE.height, cutout(texture, FLAT), ORDER.edges);
  mesh.position.z = -(FENCE.y + side * HOLE.reach);
  if (side > 0) mesh.rotation.y = Math.PI;
  return mesh;
});

const createDessert = (texture, level) => {
  const mesh = new Mesh(new PlaneGeometry(DESSERT_SIZE, DESSERT_SIZE), cutout(texture, { side: DoubleSide }));
  const { x, y } = dessertSpot(level);
  mesh.position.set(x, DESSERT_SIZE / 2, -y);
  mesh.renderOrder = ORDER.props;
  return mesh;
};

export const createGround = (art, level) => {
  const random = createRandom(1);
  const turf = createTurf(art.meadow, 4 * REACH);
  const fence = createFence(art.fence, level.phases ? FENCE.longer : FENCE.width);
  const object = new Group().add(
    turf,
    ...PLANTS.map((plant) => createPlants(random, level, art[plant.name], plant)),
    ...level.stretches.flatMap((stretch) => createStretch(art, level, random, stretch)),
    ...createEdges(art.verge, level),
    createPosts(art.board, level),
    fence,
    ...(level.phases ? [] : createHoles(art.hole)),
    ...(level.dessert ? [createDessert(art[level.dessert], level)] : []),
  );
  // Jump by whole periods, so the endless turf looks still.
  const follow = (y) => {
    turf.position.z = -Math.round(y / PERIOD) * PERIOD;
  };
  return { object, fence, follow };
};
