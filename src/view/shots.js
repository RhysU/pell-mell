import { DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Mesh, PlaneGeometry } from 'three';
import { BLANKET_RADIUS } from '../logic/config.js';
import { cutout } from './art.js';
import { createPool } from './pool.js';
import { layFlat, lerp, oval, SHADOW_HEIGHT, shadowMaterial } from './shapes.js';

const FIRST_CAPACITY = 512;
const HEIGHT = 0.4;
const SIZES = { pellet: 0.49, bark: 0.44, cream: 0.8 };
// Color each pellet for how it moves.
const PELLETS = { blue: ['ring', 'spiral', 'bristle'], orange: ['stream', 'fan'], pink: ['chase'] };
const FLICKER_TICKS = 5;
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

// Flicker through the textures, if there are several.
const createSwarm = (textures, size, shadowSize) => {
  const group = new Group();
  const shadowGeometry = layFlat(oval(0, 0, shadowSize, shadowSize));
  const orbGeometry = new PlaneGeometry(size, size);
  const orbMaterial = cutout(textures[0]);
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

  const place = (shots, alpha, camera, tick = 0) => {
    const count = shots.length;
    if (count > capacity) grow(count);
    setAxes(orbs, camera.matrixWorld.elements, count);
    orbs.material.map = textures[Math.floor(tick / FLICKER_TICKS) % textures.length];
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
  const pellets = Object.entries(PELLETS).map(([color, kinds]) =>
    ({ kinds, swarm: createSwarm([art[`pellet-${color}`], art[`pellet-${color}-lit`]], SIZES.pellet, 0.32) }));
  const barks = createSwarm([bark], SIZES.bark, 0.22);
  const creams = createSwarm([cream], SIZES.cream, 0.4);
  const blankets = createBlankets(quilt);
  group.add(...pellets.map(({ swarm }) => swarm.object), barks.object, creams.object, blankets.object);

  const place = ({ shots, barks: fired, tick }, drift, alpha, camera) => {
    const flying = [...shots, ...drift];
    const ofKind = (...names) => flying.filter(({ kind }) => names.includes(kind));
    for (const { kinds, swarm } of pellets) swarm.place(ofKind(...kinds), alpha, camera, tick);
    creams.place(ofKind('cream'), alpha, camera);
    blankets.place(ofKind('blanket'), alpha);
    barks.place(fired, alpha, camera);
  };

  return { object: group, place };
};
