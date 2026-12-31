import { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { PUFF_TIME } from '../logic/config.js';
import { createPool } from './pool.js';

const HEIGHT = 0.6;
const SIZE = { first: 0.9, last: 3 };

export const createPuffs = ({ puff: map }) => {
  const geometry = new PlaneGeometry(1, 1);
  const pool = createPool(() => {
    const material = new MeshBasicMaterial({ map, transparent: true, depthTest: false });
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
