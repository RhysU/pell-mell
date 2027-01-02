import { DoubleSide, DynamicDrawUsage, Group, InstancedMesh, MathUtils, Mesh, PlaneGeometry } from 'three';
import { BLANKET_RADIUS, FENCE_LINE, TICK } from '../logic/config.js';
import { lerp } from '../logic/geometry.js';
import { cutout } from './art.js';
import { createPool } from './pool.js';
import { layFlat, oval, SHADOW_HEIGHT, shadowMaterial, spotOf } from './shapes.js';

const FIRST_CAPACITY = 512;
const HEIGHT = 0.4;
const SIZES = { pellet: 0.49, bark: 0.44, cream: 0.8 };
// Color each pellet for how it moves.
const PELLETS = { blue: ['ring', 'spiral', 'bristle'], orange: ['stream', 'fan'], pink: ['chase'] };
const FLICKER_TICKS = 5;
const BLANKET = { height: 0.8, tilt: 0.85, spin: 6, folds: 8 };
const RIPPLE = { depth: 0.2, across: 4, along: 2.5, rate: 11 };
// Lift a blanket clear of the fence as it crosses.
const CLEAR = { height: 2, near: 1, far: 6 };

const createLayer = (geometry, material, capacity) => {
  const mesh = new InstancedMesh(geometry, material, capacity);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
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

// Ripple the cloth as it spins.
const createBlankets = (texture) => {
  const geometry = layFlat(new PlaneGeometry(2 * BLANKET_RADIUS, 2 * BLANKET_RADIUS, BLANKET.folds, BLANKET.folds));
  const material = cutout(texture, { side: DoubleSide });
  const pool = createPool(() => {
    const mesh = new Mesh(geometry, material);
    mesh.rotation.x = BLANKET.tilt;
    mesh.renderOrder = 8;
    return { object: mesh };
  });
  const cloth = geometry.getAttribute('position');
  const ripple = (clock) => {
    for (let i = 0; i < cloth.count; i += 1) {
      const phase = cloth.getX(i) * RIPPLE.across + cloth.getZ(i) * RIPPLE.along - clock * RIPPLE.rate;
      cloth.setY(i, Math.sin(phase) * RIPPLE.depth);
    }
    cloth.needsUpdate = true;
  };
  const pose = ({ object }, shot, alpha) => {
    const { x, y } = spotOf(shot, alpha);
    const clearance = 1 - MathUtils.smoothstep(Math.abs(y - FENCE_LINE), CLEAR.near, CLEAR.far);
    object.position.set(x, BLANKET.height + CLEAR.height * clearance, -y);
    object.rotation.y = shot.life * BLANKET.spin;
  };
  const place = (shots, alpha, tick) => {
    if (shots.length > 0) ripple(tick * TICK);
    pool.show(shots, (figure, shot) => pose(figure, shot, alpha));
  };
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

  const place = ({ shots, barks: fired, tick }, alpha, camera) => {
    const ofKind = (...names) => shots.filter(({ kind }) => names.includes(kind));
    for (const { kinds, swarm } of pellets) swarm.place(ofKind(...kinds), alpha, camera, tick);
    creams.place(ofKind('cream'), alpha, camera);
    blankets.place(ofKind('blanket'), alpha, tick);
    barks.place(fired, alpha, camera);
  };

  return { object: group, place };
};
