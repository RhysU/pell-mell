import { DynamicDrawUsage, Group, InstancedMesh, MeshBasicMaterial } from 'three';
import { layFlat, lerp, oval, stack } from './shapes.js';

const FIRST_CAPACITY = 512;
const HEIGHT = 0.4;
const SHADOW_HEIGHT = 0.02;
const SHADOW = 0x1c2a10;
const ORB = { rim: 0x2b0030, glow: 0xff2fa0, core: 0xffffff };
const BARK = { rim: 0x1b5fa8, glow: 0xd8f6ff };

const createOrb = () => stack([
  oval(0, 0, 0.5, 0.5, ORB.rim),
  oval(0, 0, 0.4, 0.4, ORB.glow),
  oval(0, 0, 0.18, 0.18, ORB.core),
]);

const createBark = () => stack([
  oval(0, 0, 0.36, 0.36, BARK.rim),
  oval(0, 0, 0.25, 0.25, BARK.glow),
]);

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

const createSwarm = (orbGeometry, shadowSize) => {
  const group = new Group();
  const shadowGeometry = layFlat(oval(0, 0, shadowSize, shadowSize, 0).geometry);
  const orbMaterial = new MeshBasicMaterial({ vertexColors: true });
  const shadowMaterial = new MeshBasicMaterial({
    color: SHADOW, transparent: true, opacity: 0.35, depthWrite: false,
  });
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

  const fill = (shots, start, alpha) => {
    for (let i = 0; i < shots.length; i++) {
      const shot = shots[i];
      const x = lerp(shot.lastX, shot.x, alpha);
      const y = lerp(shot.lastY, shot.y, alpha);
      setPlace(orbs, start + i, x, HEIGHT, y);
      setPlace(shadows, start + i, x, SHADOW_HEIGHT, y);
    }
  };

  const place = (shots, others, alpha, camera) => {
    const count = shots.length + others.length;
    if (count > capacity) grow(count);
    setAxes(orbs, camera.matrixWorld.elements, count);
    fill(shots, 0, alpha);
    fill(others, shots.length, alpha);
    publish(orbs, count);
    publish(shadows, count);
  };

  grow(FIRST_CAPACITY);
  return { object: group, place };
};

const NONE = [];

export const createShots = () => {
  const group = new Group();
  const orbs = createSwarm(createOrb(), 0.4);
  const barks = createSwarm(createBark(), 0.28);
  group.add(orbs.object, barks.object);

  const place = (world, alpha, camera) => {
    orbs.place(world.shots, world.drift, alpha, camera);
    barks.place(world.barks, NONE, alpha, camera);
  };

  return { object: group, place };
};
