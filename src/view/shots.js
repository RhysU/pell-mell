import { DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Mesh, PlaneGeometry } from 'three';
import { BLANKET_RADIUS } from '../logic/config.js';
import { cutout } from './art.js';
import { createPool } from './pool.js';
import { layFlat, lerp, oval, SHADOW_HEIGHT, shadowMaterial } from './shapes.js';

const FIRST_CAPACITY = 512;
const HEIGHT = 0.4;
const SIZES = { ring: 0.49, stream: 0.55, fan: 0.62, spiral: 0.49, chase: 0.8, bark: 0.44, cream: 0.8 };
const UPRIGHT = ['ring', 'stream', 'fan', 'spiral'];
const BLANKET = { height: 0.7, tilt: 0.5, spin: 6 };

const createLayer = (geometry, material, capacity) => {
  const mesh = new InstancedMesh(geometry, material, capacity);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  return mesh;
};

const setAxes = (mesh, source, count) => {
  const { array } = mesh.instanceMatrix;
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 12; k++) array[i * 16 + k] = source[k];
    array[i * 16 + 15] = 1;
  }
};

// Point a sprite's top the way its shot flies, as the camera sees it.
const point = (mesh, i, { vx, vy }, source) => {
  const { array } = mesh.instanceMatrix;
  const across = vx * source[0] - vy * source[2];
  const up = vx * source[4] - vy * source[6];
  const length = Math.hypot(across, up) || 1;
  for (let k = 0; k < 3; k++) {
    array[i * 16 + k] = (source[k] * up - source[k + 4] * across) / length;
    array[i * 16 + k + 4] = (source[k] * across + source[k + 4] * up) / length;
  }
};

const setPlace = (mesh, i, x, height, y) => {
  const { array } = mesh.instanceMatrix;
  array[i * 16 + 12] = x;
  array[i * 16 + 13] = height;
  array[i * 16 + 14] = -y;
};

const publish = (mesh, count) => {
  mesh.count = count;
  mesh.instanceMatrix.needsUpdate = true;
};

const createSwarm = (texture, size, shadowSize, pointed = false) => {
  const group = new Group();
  const shadowGeometry = layFlat(oval(0, 0, shadowSize, shadowSize));
  const orbGeometry = new PlaneGeometry(size, size);
  const orbMaterial = cutout(texture);
  const upright = group.matrixWorld.elements;
  let capacity = 0;
  let orbs;
  let shadows;

  const grow = (count) => {
    while (capacity < count) capacity = capacity * 2 || FIRST_CAPACITY;
    group.children.forEach((mesh) => mesh.dispose());
    group.clear();
    orbs = createLayer(orbGeometry, orbMaterial, capacity);
    shadows = createLayer(shadowGeometry, shadowMaterial, capacity);
    setAxes(shadows, upright, capacity);
    orbs.renderOrder = 8;
    group.add(shadows, orbs);
  };

  const fill = (shots, alpha) => {
    for (let i = 0; i < shots.length; i++) {
      const shot = shots[i];
      const x = lerp(shot.lastX, shot.x, alpha);
      const y = lerp(shot.lastY, shot.y, alpha);
      setPlace(orbs, i, x, HEIGHT, y);
      setPlace(shadows, i, x, SHADOW_HEIGHT, y);
    }
  };

  const place = (shots, alpha, camera) => {
    const count = shots.length;
    if (count > capacity) grow(count);
    setAxes(orbs, camera.matrixWorld.elements, count);
    if (pointed) shots.forEach((shot, i) => point(orbs, i, shot, camera.matrixWorld.elements));
    fill(shots, alpha);
    publish(orbs, count);
    publish(shadows, count);
  };

  grow(FIRST_CAPACITY);
  return { object: group, place };
};

const createBlankets = (texture) => {
  const geometry = layFlat(new PlaneGeometry(2 * BLANKET_RADIUS, 2 * BLANKET_RADIUS));
  const material = cutout(texture, { side: DoubleSide });
  const pool = createPool(() => {
    const mesh = new Mesh(geometry, material);
    mesh.rotation.x = BLANKET.tilt;
    mesh.renderOrder = 8;
    return { object: mesh };
  });
  const place = (shots, alpha) => pool.show(shots, ({ object }, shot) => {
    object.position.set(lerp(shot.lastX, shot.x, alpha), BLANKET.height, -lerp(shot.lastY, shot.y, alpha));
    object.rotation.y = shot.life * BLANKET.spin;
  });
  return { object: pool.object, place };
};

export const createShots = ({ bark, cream, quilt, ...art }) => {
  const group = new Group();
  const upright = UPRIGHT.map((kind) => [kind, createSwarm(art[`shot-${kind}`], SIZES[kind], 0.32)]);
  const chases = createSwarm(art['shot-chase'], SIZES.chase, 0.32, true);
  const barks = createSwarm(bark, SIZES.bark, 0.22);
  const creams = createSwarm(cream, SIZES.cream, 0.4);
  const blankets = createBlankets(quilt);
  group.add(...upright.map(([, { object }]) => object), chases.object, barks.object, creams.object, blankets.object);

  const place = ({ shots, barks: fired }, drift, alpha, camera) => {
    const flying = [...shots, ...drift];
    const ofKind = (name) => flying.filter(({ kind }) => kind === name);
    for (const [kind, swarm] of upright) swarm.place(ofKind(kind), alpha, camera);
    chases.place(ofKind('chase'), alpha, camera);
    creams.place(ofKind('cream'), alpha, camera);
    blankets.place(ofKind('blanket'), alpha);
    barks.place(fired, alpha, camera);
  };

  return { object: group, place };
};
