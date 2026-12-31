import {
  BoxGeometry, CircleGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry,
} from 'three';
import { CORRIDOR_HALF_WIDTH } from '../logic/config.js';
import { createRandom, nextRandom } from '../logic/random.js';
import { layFlat } from './shapes.js';

const REACH = 108;
const PERIOD = 12;
const STRIPE = 3;
const EDGE_WIDTH = 0.3;
const POST_GAP = 2;
const POST = { width: 0.22, height: 0.9 };
const TUFTS_PER_PERIOD = 180;
const TUFT_SPREAD = 60;
const COLORS = {
  outside: 0x55793f,
  path: 0xa9c274,
  stripe: 0x9ab466,
  tuft: 0x6d8f4a,
  edge: 0xf6efd8,
  post: 0xffffff,
};

// Skip depth on the ground, so coplanar layers never flicker.
export const groundMaterial = (color) =>
  new MeshBasicMaterial({ color, depthTest: false, depthWrite: false });

const strip = (width, length, color, order) => {
  const mesh = new Mesh(layFlat(new PlaneGeometry(width, length)), groundMaterial(color));
  mesh.renderOrder = order;
  return mesh;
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

const createStripes = () => {
  const geometry = layFlat(new PlaneGeometry(2 * CORRIDOR_HALF_WIDTH, STRIPE / 2));
  const mesh = scatter(geometry, groundMaterial(COLORS.stripe), steps(STRIPE).map((y) => ({ x: 0, y })));
  mesh.renderOrder = 2;
  return mesh;
};

const createTufts = () => {
  const random = createRandom(1);
  const pattern = Array.from({ length: TUFTS_PER_PERIOD }, () => ({
    x: (nextRandom(random) * 2 - 1) * TUFT_SPREAD,
    y: nextRandom(random) * PERIOD,
    size: 0.5 + nextRandom(random),
  }));
  const places = steps(PERIOD).flatMap((start) => pattern.map((tuft) => ({ ...tuft, y: tuft.y + start })));
  const mesh = scatter(layFlat(new CircleGeometry(0.2, 6)), groundMaterial(COLORS.tuft), places);
  mesh.renderOrder = 3;
  return mesh;
};

const createEdge = (side) => {
  const edge = strip(EDGE_WIDTH, 2 * REACH, COLORS.edge, 4);
  edge.position.x = side * (CORRIDOR_HALF_WIDTH + EDGE_WIDTH / 2);
  return edge;
};

const createPosts = () => {
  const x = CORRIDOR_HALF_WIDTH + EDGE_WIDTH;
  const places = steps(POST_GAP).flatMap((y) =>
    [-x, x].map((side) => ({ x: side, y, height: POST.height / 2 })));
  const geometry = new BoxGeometry(POST.width, POST.height, POST.width);
  const mesh = scatter(geometry, new MeshBasicMaterial({ color: COLORS.post }), places);
  mesh.renderOrder = 6;
  return mesh;
};

export const createGround = () => {
  const group = new Group();
  group.add(
    strip(4 * REACH, 2 * REACH, COLORS.outside, 0),
    strip(2 * CORRIDOR_HALF_WIDTH, 2 * REACH, COLORS.path, 1),
    createStripes(),
    createTufts(),
    createEdge(-1),
    createEdge(1),
    createPosts(),
  );
  // Jump by whole periods, so the endless ground looks still.
  const follow = (y) => {
    group.position.z = -Math.round(y / PERIOD) * PERIOD;
  };
  return { object: group, follow };
};
