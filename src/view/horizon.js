import { BackSide, CylinderGeometry, Mesh, MeshBasicMaterial } from 'three';
import { tile } from './art.js';

const RADIUS = 90;
const HEIGHT = 17.6;
const REPEATS = 4;

export const createHorizon = (art) => {
  const geometry = new CylinderGeometry(RADIUS, RADIUS, HEIGHT, 48, 1, true).translate(0, HEIGHT / 2, 0);
  const map = tile(art.horizon, REPEATS, 1);
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ map, side: BackSide, fog: false }));
  mesh.renderOrder = 5;
  const follow = ({ x, y }) => mesh.position.set(x, 0, -y);
  return { object: mesh, follow };
};
