import {
  BoxGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry,
} from 'three';
import { CORRIDOR_HALF_WIDTH } from '../logic/config.js';
import { createRandom, nextRandom } from '../logic/random.js';
import { cutout, tile } from './art.js';
import { layFlat } from './shapes.js';

const REACH = 108;
const PERIOD = 12;
const EDGE_WIDTH = 0.45;
const POST_GAP = 2;
const POST = { width: 0.22, height: 0.9 };
const SPREAD = 60;
const PLANTS = [
  { name: 'tuft', count: 150, size: 0.7, margin: 0 },
  { name: 'daisy', count: 36, size: 0.55, margin: 1 },
  { name: 'marigold', count: 24, size: 0.55, margin: 1 },
];

// Skip depth on the ground, so coplanar layers never flicker.
const FLAT = { depthTest: false, depthWrite: false };

export const groundMaterial = (color) => new MeshBasicMaterial({ color, ...FLAT });

const strip = (width, length, material, order) => {
  const mesh = new Mesh(layFlat(new PlaneGeometry(width, length)), material);
  mesh.renderOrder = order;
  return mesh;
};

const createTurf = (texture, width, order) => {
  const map = tile(texture, width / PERIOD, (2 * REACH) / PERIOD);
  return strip(width, 2 * REACH, new MeshBasicMaterial({ map, ...FLAT }), order);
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

const steps = (gap) =>
  Array.from({ length: (2 * REACH) / gap }, (_, i) => i * gap - REACH);

const createPlants = (random, texture, { count, size, margin }) => {
  const inner = margin && CORRIDOR_HALF_WIDTH + margin;
  const pattern = Array.from({ length: count }, () => ({
    x: Math.sign(nextRandom(random) - 0.5) * (inner + nextRandom(random) * (SPREAD - inner)),
    y: nextRandom(random) * PERIOD,
    size: 0.7 + nextRandom(random) * 0.6,
  }));
  const places = steps(PERIOD).flatMap((start) => pattern.map((plant) => ({ ...plant, y: plant.y + start })));
  const mesh = scatter(layFlat(new PlaneGeometry(size, size)), cutout(texture, FLAT), places);
  mesh.renderOrder = 3;
  return mesh;
};

const createEdges = (texture) => {
  const material = cutout(tile(texture, 1, (2 * REACH) / PERIOD), FLAT);
  return [-1, 1].map((side) => {
    const edge = strip(EDGE_WIDTH, 2 * REACH, material, 4);
    edge.position.x = side * (CORRIDOR_HALF_WIDTH + EDGE_WIDTH / 2);
    return edge;
  });
};

const createPosts = (map) => {
  const x = CORRIDOR_HALF_WIDTH + EDGE_WIDTH;
  const places = steps(POST_GAP).flatMap((y) =>
    [-x, x].map((side) => ({ x: side, y, height: POST.height / 2 })));
  const geometry = new BoxGeometry(POST.width, POST.height, POST.width);
  const mesh = scatter(geometry, new MeshBasicMaterial({ map }), places);
  mesh.renderOrder = 6;
  return mesh;
};

export const createGround = (art) => {
  const random = createRandom(1);
  const group = new Group();
  group.add(
    createTurf(art.meadow, 4 * REACH, 0),
    createTurf(art.path, 2 * CORRIDOR_HALF_WIDTH, 1),
    ...PLANTS.map((plant) => createPlants(random, art[plant.name], plant)),
    ...createEdges(art.verge),
    createPosts(art.board),
  );
  // Jump by whole periods, so the endless ground looks still.
  const follow = (y) => {
    group.position.z = -Math.round(y / PERIOD) * PERIOD;
  };
  return { object: group, follow };
};
