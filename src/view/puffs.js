import { Mesh, MeshBasicMaterial } from 'three';
import { PUFF_TIME } from '../logic/config.js';
import { createPool } from './pool.js';
import { oval, stack } from './shapes.js';

const HEIGHT = 0.6;
const PETALS = 9;
const SIZE = { first: 0.5, last: 2 };
const COLORS = { rim: 0x5a4a3a, cloud: 0xfffbe8 };

const createBurst = () => {
  const petal = (size, color) => (_, i) => {
    const angle = (i / PETALS) * 2 * Math.PI;
    return oval(Math.sin(angle) * 0.75, Math.cos(angle) * 0.75, size, size, color);
  };
  return stack([
    ...Array.from({ length: PETALS }, petal(0.46, COLORS.rim)),
    ...Array.from({ length: PETALS }, petal(0.34, COLORS.cloud)),
  ]);
};

export const createPuffs = () => {
  const geometry = createBurst();
  const pool = createPool(() => {
    const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false });
    const mesh = new Mesh(geometry, material);
    mesh.renderOrder = 9;
    return { object: mesh };
  });

  const place = (puffs, camera) => pool.show(puffs, ({ object }, { x, y, age }) => {
    const spent = Math.min(age / PUFF_TIME, 1);
    object.position.set(x, HEIGHT, -y);
    object.quaternion.copy(camera.quaternion);
    object.scale.setScalar(SIZE.first + (SIZE.last - SIZE.first) * Math.sqrt(spent));
    object.material.opacity = 1 - spent * spent;
  });

  return { object: pool.object, place };
};
