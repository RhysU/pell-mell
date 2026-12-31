import {
  BoxGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry,
} from 'three';
import { ARENA_DEPTH } from '../logic/config.js';
import { goalOf, halfWidthAt } from '../logic/path.js';
import { createRandom, nextRandom } from '../logic/random.js';
import { cutout, tile } from './art.js';
import { createRibbon } from './ribbon.js';
import { layFlat } from './shapes.js';

const REACH = 108;
const PERIOD = 12;
const EDGE_WIDTH = 0.45;
const POST_GAP = 2;
const POST = { width: 0.22, height: 0.9 };
const SPREAD = 60;
const FADE = 4;
const PLANTS = [
  { name: 'tuft', count: 150, size: 0.7, margin: 0 },
  { name: 'daisy', count: 36, size: 0.55, margin: 1 },
  { name: 'marigold', count: 24, size: 0.55, margin: 1 },
];
const PATH_HALF_WIDTH = 6;
const LOOKS = {
  fence: { path: 'path' },
  meadow: { path: 'path', flowers: 120 },
  road: { path: 'road' },
  bridge: { path: 'planks', water: 'water' },
  grass: { path: 'lush', sides: 'lush', clumps: 60 },
  hill: { path: 'gold', sides: 'gold' },
};
const ORDER = { turf: 0, sides: 1, path: 2, plants: 3, water: 3.2, planks: 3.4, edges: 4, props: 6 };
const CLUMP_SIZE = 1.7;
const FENCE = { y: -3.6, width: 72, height: 1.7, aspect: 4 };
const HOLE = { y: -2.9, width: 2.6, height: 1.3 };
const DESSERT = { beyond: 4, size: 5 };

// Skip depth on the ground, so coplanar layers never flicker.
const FLAT = { depthTest: false, depthWrite: false };

export const groundMaterial = (color) => new MeshBasicMaterial({ color, ...FLAT });

const strip = (width, length, material, order) => {
  const mesh = new Mesh(layFlat(new PlaneGeometry(width, length)), material);
  mesh.renderOrder = order;
  return mesh;
};

const createTurf = (texture, width) => {
  const map = tile(texture, width / PERIOD, (2 * REACH) / PERIOD);
  return strip(width, 2 * REACH, new MeshBasicMaterial({ map, ...FLAT }), ORDER.turf);
};

const scatter = (geometry, material, places) => {
  const mesh = new InstancedMesh(geometry, material, places.length);
  const spot = new Object3D();
  places.forEach(({ x, y, height = 0, size = 1 }, i) => {
    spot.position.set(x, height, -y);
    spot.scale.setScalar(size);
    spot.updateMatrix();
    mesh.setMatrixAt(i, spot.matrix);
  });
  mesh.frustumCulled = false;
  return mesh;
};

const steps = (gap, from, to) =>
  Array.from({ length: Math.floor((to - from) / gap) + 1 }, (_, i) => from + i * gap);

const flowerGeometry = (size) => layFlat(new PlaneGeometry(size, size));

const createPlants = (random, texture, { count, size, margin }) => {
  const inner = margin && PATH_HALF_WIDTH + margin;
  const pattern = Array.from({ length: count }, () => ({
    x: Math.sign(nextRandom(random) - 0.5) * (inner + nextRandom(random) * (SPREAD - inner)),
    y: nextRandom(random) * PERIOD,
    size: 0.7 + nextRandom(random) * 0.6,
  }));
  const places = steps(PERIOD, -REACH, REACH - PERIOD)
    .flatMap((start) => pattern.map((plant) => ({ ...plant, y: plant.y + start })));
  const mesh = scatter(flowerGeometry(size), cutout(texture, FLAT), places);
  mesh.renderOrder = ORDER.plants;
  return mesh;
};

const createFlowers = (random, texture, count, { start, length, halfWidth }) => {
  const places = Array.from({ length: count }, () => ({
    x: (2 * nextRandom(random) - 1) * halfWidth,
    y: start + nextRandom(random) * length,
    size: 0.7 + nextRandom(random) * 0.6,
  }));
  const mesh = scatter(flowerGeometry(0.55), cutout(texture, FLAT), places);
  mesh.renderOrder = ORDER.plants;
  return mesh;
};

// Cross two planes, so a clump shows from any side.
const createClumps = (random, texture, count, { start, length, halfWidth }) => {
  const places = Array.from({ length: count }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (halfWidth + 1 + nextRandom(random) * 6),
    y: start + nextRandom(random) * length,
    height: CLUMP_SIZE / 2,
    size: 0.8 + nextRandom(random) * 0.6,
  }));
  return [-1, 1].map((side) => {
    const geometry = new PlaneGeometry(CLUMP_SIZE, CLUMP_SIZE).rotateY((side * Math.PI) / 4);
    const mesh = scatter(geometry, cutout(texture, { side: DoubleSide }), places);
    mesh.renderOrder = ORDER.props;
    return mesh;
  });
};

const createStretch = (art, level, random, stretch) => {
  const { path, sides, water, flowers, clumps } = LOOKS[stretch.look];
  const last = stretch === level.stretches.at(-1);
  const from = stretch.start;
  const end = from + stretch.length;
  const width = (y) => halfWidthAt(level, y);
  const far = () => 2 * REACH;
  const lay = (name, reach, order, to, fade) => createRibbon(art[name], {
    from, to, left: (y) => -reach(y), right: reach, order, period: PERIOD, fade: from && fade,
  });
  const pathEnd = last ? end + ARENA_DEPTH : end + FADE;
  return [
    sides && lay(sides, far, ORDER.sides, last ? end + REACH : end, FADE),
    water ? lay(path, width, ORDER.planks, end, 0) : lay(path, width, ORDER.path, pathEnd, FADE),
    water && lay(water, far, ORDER.water, end, 0),
    flowers && createFlowers(random, art.daisy, flowers, stretch),
    flowers && createFlowers(random, art.marigold, flowers, stretch),
    ...(clumps ? createClumps(random, art.clump, clumps, stretch) : []),
  ].filter(Boolean);
};

const createEdges = (texture, level) => {
  const to = goalOf(level) + ARENA_DEPTH;
  const inner = (y) => halfWidthAt(level, y);
  const outer = (y) => inner(y) + EDGE_WIDTH;
  const shape = { from: FENCE.y, to, order: ORDER.edges, period: PERIOD, across: 'edge' };
  return [
    createRibbon(texture, { ...shape, left: (y) => -outer(y), right: (y) => -inner(y) }),
    createRibbon(texture, { ...shape, left: inner, right: outer }),
  ];
};

const createPosts = (map, level) => {
  const end = goalOf(level) + ARENA_DEPTH;
  const height = POST.height / 2;
  const along = steps(POST_GAP, FENCE.y, end).flatMap((y) => {
    const x = halfWidthAt(level, y) + EDGE_WIDTH;
    return [-x, x].map((side) => ({ x: side, y, height }));
  });
  const reach = halfWidthAt(level, end);
  const across = steps(1, -reach, reach).map((x) => ({ x, y: end + EDGE_WIDTH, height }));
  const geometry = new BoxGeometry(POST.width, POST.height, POST.width);
  const mesh = scatter(geometry, new MeshBasicMaterial({ map }), [...along, ...across]);
  mesh.renderOrder = ORDER.props;
  return mesh;
};

const createFence = (texture) => {
  const map = tile(texture, FENCE.width / (FENCE.height * FENCE.aspect), 1);
  const mesh = new Mesh(new PlaneGeometry(FENCE.width, FENCE.height), cutout(map, { side: DoubleSide }));
  mesh.position.set(0, FENCE.height / 2, -FENCE.y);
  mesh.renderOrder = ORDER.props;
  return mesh;
};

const createHole = (texture) => {
  const mesh = strip(HOLE.width, HOLE.height, cutout(texture, FLAT), ORDER.edges);
  mesh.position.z = -HOLE.y;
  return mesh;
};

// Mark the crest, since he cannot go back once he meets the boss.
const createCrest = (texture, level) => {
  const goal = goalOf(level);
  const reach = halfWidthAt(level, goal);
  return createRibbon(texture, {
    from: goal - EDGE_WIDTH, to: goal, left: () => -reach, right: () => reach, order: ORDER.edges, period: PERIOD,
  });
};

const createDessert = (texture, level) => {
  const mesh = new Mesh(new PlaneGeometry(DESSERT.size, DESSERT.size), cutout(texture));
  mesh.position.set(0, DESSERT.size / 2, -(goalOf(level) + ARENA_DEPTH + DESSERT.beyond));
  mesh.renderOrder = ORDER.props;
  return mesh;
};

export const createGround = (art, level) => {
  const random = createRandom(1);
  const endless = new Group().add(
    createTurf(art.meadow, 4 * REACH),
    ...PLANTS.map((plant) => createPlants(random, art[plant.name], plant)),
  );
  const object = new Group().add(
    endless,
    ...level.stretches.flatMap((stretch) => createStretch(art, level, random, stretch)),
    ...createEdges(art.verge, level),
    createPosts(art.board, level),
    createFence(art.fence),
    createHole(art.hole),
    createCrest(art.road, level),
    createDessert(art[level.dessert], level),
  );
  // Jump by whole periods, so the endless ground looks still.
  const follow = (y) => {
    endless.position.z = -Math.round(y / PERIOD) * PERIOD;
  };
  return { object, follow };
};
