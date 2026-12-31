import { DynamicDrawUsage, Group, InstancedMesh, PlaneGeometry } from 'three';
import { cutout } from './art.js';
import { layFlat, lerp, oval, SHADOW_HEIGHT, shadowMaterial } from './shapes.js';

const FIRST_CAPACITY = 512;
const HEIGHT = 0.4;
const SIZES = { shot: 0.49, bark: 0.44 };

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

const createSwarm = (texture, size, shadowSize) => {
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
    fill(shots, alpha);
    publish(orbs, count);
    publish(shadows, count);
  };

  grow(FIRST_CAPACITY);
  return { object: group, place };
};

export const createShots = ({ shot, bark }) => {
  const group = new Group();
  const orbs = createSwarm(shot, SIZES.shot, 0.32);
  const barks = createSwarm(bark, SIZES.bark, 0.22);
  group.add(orbs.object, barks.object);

  const place = ({ shots, barks: fired }, drift, alpha, camera) => {
    orbs.place([...shots, ...drift], alpha, camera);
    barks.place(fired, alpha, camera);
  };

  return { object: group, place };
};
