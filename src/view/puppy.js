import { Group, Mesh, MeshBasicMaterial } from 'three';
import { groundMaterial } from './ground.js';
import { layFlat, oval, stack } from './shapes.js';

const TILT = 0.9;
const LIFT = 0.45;
const BLINKS_PER_SECOND = 8;
const COLORS = {
  shadow: 0x4d6330,
  outline: 0x3a2413,
  coat: 0xd9873a,
  ear: 0x7a4520,
  muzzle: 0xfff0d6,
  nose: 0x1d120b,
};

const createShadow = () => {
  const mesh = new Mesh(layFlat(oval(0, 0, 0.8, 1.1, 0).geometry), groundMaterial(COLORS.shadow));
  mesh.renderOrder = 5;
  return mesh;
};

const createBody = () => {
  const geometry = stack([
    oval(0, -0.68, 0.16, 0.46, COLORS.outline),
    oval(0, -0.15, 0.72, 0.98, COLORS.outline),
    oval(0, 0.42, 0.68, 0.62, COLORS.outline),
    oval(0, -0.66, 0.08, 0.38, COLORS.muzzle),
    oval(0, -0.15, 0.62, 0.88, COLORS.coat),
    oval(0, 0.42, 0.58, 0.52, COLORS.coat),
    oval(-0.3, 0.32, 0.2, 0.44, COLORS.ear),
    oval(0.3, 0.32, 0.2, 0.44, COLORS.ear),
    oval(0, 0.66, 0.32, 0.34, COLORS.muzzle),
    oval(0, 0.79, 0.16, 0.12, COLORS.nose),
  ]);
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }));
  mesh.rotation.x = TILT - Math.PI / 2;
  mesh.position.y = LIFT;
  mesh.renderOrder = 7;
  return mesh;
};

export const createPuppy = () => {
  const group = new Group();
  const body = createBody();
  group.add(createShadow(), body);
  const place = ({ x, y, facing }, grace) => {
    body.visible = (grace * BLINKS_PER_SECOND) % 1 < 0.5;
    group.position.set(x, 0, -y);
    group.rotation.y = -facing;
  };
  return { object: group, place };
};
