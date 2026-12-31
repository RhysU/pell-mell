import { Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D } from 'three';
import { groundMaterial } from './ground.js';
import { createPool } from './pool.js';
import { layFlat, lerp, oval, stack } from './shapes.js';

const SNAKE = { scale: 1.35, joints: 8, gap: 0.3, sway: 0.24, swaySpeed: 9, swayPhase: 0.9, height: 0.12 };
const HOPPER = { tilt: 0.9, lift: 0.6 };
const LANDING_SIZE = 2.4;
const LANDING_HEIGHT = 0.03;
const SHADOW = 0x4d6330;
const WARNING = 0xd4141c;
const SNAKE_COLORS = { rim: 0x1c0b3a, coat: 0x7a3fd0, band: 0xffd23c, eye: 0xffffff };
const HOPPER_COLORS = { rim: 0x06251f, leg: 0x0d6b58, coat: 0x16a085, belly: 0xf4e04d, eye: 0xffffff };

const skin = new MeshBasicMaterial({ vertexColors: true });
const flash = new MeshBasicMaterial({ color: 0xffffff });
const spot = new Object3D();

const createSnakeHead = () => layFlat(stack([
  oval(0, 0.1, 0.62, 0.76, SNAKE_COLORS.rim),
  oval(0, 0.1, 0.48, 0.62, SNAKE_COLORS.coat),
  oval(-0.15, 0.22, 0.17, 0.2, SNAKE_COLORS.eye),
  oval(0.15, 0.22, 0.17, 0.2, SNAKE_COLORS.eye),
  oval(-0.15, 0.26, 0.08, 0.1, SNAKE_COLORS.rim),
  oval(0.15, 0.26, 0.08, 0.1, SNAKE_COLORS.rim),
]));

const createSnakeJoint = () => layFlat(stack([
  oval(0, 0, 0.44, 0.54, SNAKE_COLORS.rim),
  oval(0, 0, 0.3, 0.44, SNAKE_COLORS.coat),
  oval(0, 0, 0.2, 0.14, SNAKE_COLORS.band),
]));

const createHopperBody = () => {
  const legs = (width, height, color) => [-1, 1].map((side) =>
    oval(side * 0.52, -0.05, width, height, color));
  const eyes = (size, color) => [-1, 1].map((side) => oval(side * 0.2, 0.52, size, size, color));
  return stack([
    ...legs(0.36, 1.1, HOPPER_COLORS.rim),
    ...legs(0.22, 0.96, HOPPER_COLORS.leg),
    oval(0, 0, 0.74, 1.24, HOPPER_COLORS.rim),
    oval(0, 0, 0.6, 1.1, HOPPER_COLORS.coat),
    oval(0, -0.2, 0.36, 0.56, HOPPER_COLORS.belly),
    ...eyes(0.36, HOPPER_COLORS.rim),
    ...eyes(0.26, HOPPER_COLORS.eye),
    ...eyes(0.11, HOPPER_COLORS.rim),
  ]);
};

const createSnakes = () => {
  const headGeometry = createSnakeHead();
  const jointGeometry = createSnakeJoint();
  return createPool(() => {
    const head = new Mesh(headGeometry, skin);
    const body = new InstancedMesh(jointGeometry, skin, SNAKE.joints);
    const object = new Group().add(body, head);
    object.position.y = SNAKE.height;
    object.scale.setScalar(SNAKE.scale);
    head.position.y = 0.05;
    head.renderOrder = 7;
    body.renderOrder = 7;
    body.frustumCulled = false;
    return { object, head, body };
  });
};

const poseSnake = ({ object, head, body }, foe, alpha) => {
  object.position.x = lerp(foe.lastX, foe.x, alpha);
  object.position.z = -lerp(foe.lastY, foe.y, alpha);
  object.rotation.y = -foe.facing;
  for (let i = 0; i < SNAKE.joints; i++) {
    const spread = Math.min(i / 2, 1) * SNAKE.sway;
    const taper = 1 - (i / SNAKE.joints) * 0.6;
    spot.position.set(
      Math.sin(foe.age * SNAKE.swaySpeed - i * SNAKE.swayPhase) * spread,
      0,
      (i + 1) * SNAKE.gap,
    );
    spot.scale.set(taper, 1, 1);
    spot.updateMatrix();
    body.setMatrixAt(i, spot.matrix);
  }
  body.instanceMatrix.needsUpdate = true;
  head.material = body.material = foe.hurt > 0 ? flash : skin;
};

const createHoppers = () => {
  const bodyGeometry = createHopperBody();
  const discGeometry = layFlat(oval(0, 0, 1, 1, 0).geometry);
  const shadowMaterial = groundMaterial(SHADOW);
  const zoneMaterial = new MeshBasicMaterial({
    color: WARNING, transparent: true, opacity: 0.4, depthWrite: false,
  });
  const fillMaterial = new MeshBasicMaterial({
    color: WARNING, transparent: true, opacity: 0.6, depthWrite: false,
  });
  return createPool(() => {
    const body = new Mesh(bodyGeometry, skin);
    const shadow = new Mesh(discGeometry, shadowMaterial);
    const zone = new Mesh(discGeometry, zoneMaterial);
    const fill = new Mesh(discGeometry, fillMaterial);
    const object = new Group().add(shadow, zone, fill, body);
    body.rotation.order = 'YXZ';
    body.renderOrder = 7;
    shadow.renderOrder = 5;
    zone.scale.setScalar(LANDING_SIZE);
    return { object, body, shadow, zone, fill };
  });
};

const poseHopper = ({ body, shadow, zone, fill }, foe, alpha, cameraFacing) => {
  const x = lerp(foe.lastX, foe.x, alpha);
  const y = lerp(foe.lastY, foe.y, alpha);
  const height = lerp(foe.lastHeight, foe.height, alpha);
  body.position.set(x, HOPPER.lift + height, -y);
  // Face the camera, since a flat shape vanishes when seen from behind.
  body.rotation.set(HOPPER.tilt - Math.PI / 2, -cameraFacing, 0);
  body.material = foe.hurt > 0 ? flash : skin;
  shadow.position.set(x, 0, -y);
  shadow.scale.setScalar(1.2 / (1 + height * 0.2));
  zone.visible = fill.visible = foe.phase === 'leap';
  zone.position.set(foe.landX, LANDING_HEIGHT, -foe.landY);
  fill.position.copy(zone.position);
  fill.scale.setScalar(LANDING_SIZE * leapShare(foe, x, y));
};

const leapShare = ({ fromX, fromY, landX, landY }, x, y) =>
  Math.hypot(x - fromX, y - fromY) / Math.hypot(landX - fromX, landY - fromY);

export const createFoes = () => {
  const snakes = createSnakes();
  const hoppers = createHoppers();
  const object = new Group().add(snakes.object, hoppers.object);

  const place = (foes, alpha, cameraFacing) => {
    snakes.show(foes.filter(({ kind }) => kind === 'snake'), (figure, foe) =>
      poseSnake(figure, foe, alpha));
    hoppers.show(foes.filter(({ kind }) => kind === 'grasshopper'), (figure, foe) =>
      poseHopper(figure, foe, alpha, cameraFacing));
  };

  return { object, place };
};
