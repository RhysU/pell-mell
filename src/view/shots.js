import { DynamicDrawUsage, Group, InstancedMesh, MeshBasicMaterial } from 'three';
import { layFlat, oval, stack } from './shapes.js';

const FIRST_CAPACITY = 512;
const HEIGHT = 0.4;
const SHADOW_HEIGHT = 0.02;
// A shot that jumps farther than this in one tick was recycled.
const JUMP = 1;
const COLORS = { rim: 0x2b0030, glow: 0xff2fa0, core: 0xffffff, shadow: 0x1c2a10 };

const createOrb = () => stack([
  oval(0, 0, 0.5, 0.5, COLORS.rim),
  oval(0, 0, 0.4, 0.4, COLORS.glow),
  oval(0, 0, 0.18, 0.18, COLORS.core),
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

export const createShots = () => {
  const group = new Group();
  const orbGeometry = createOrb();
  const shadowGeometry = layFlat(oval(0, 0, 0.4, 0.4, 0).geometry);
  const orbMaterial = new MeshBasicMaterial({ vertexColors: true });
  const shadowMaterial = new MeshBasicMaterial({
    color: COLORS.shadow, transparent: true, opacity: 0.35, depthWrite: false,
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

  const place = (previous, current, alpha, camera) => {
    const count = current.length;
    if (count > capacity) grow(count);
    if (count === 0 && orbs === undefined) return;
    setAxes(orbs, camera.matrixWorld.elements, count);
    for (let i = 0; i < count; i++) {
      const to = current[i];
      const from = previous[i] ?? to;
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const back = Math.abs(dx) + Math.abs(dy) > JUMP ? 0 : 1 - alpha;
      const x = to.x - dx * back;
      const y = to.y - dy * back;
      setPlace(orbs, i, x, HEIGHT, y);
      setPlace(shadows, i, x, SHADOW_HEIGHT, y);
    }
    publish(orbs, count);
    publish(shadows, count);
  };

  return { object: group, place };
};
