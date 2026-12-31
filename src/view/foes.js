import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { cutout, flashing } from './art.js';
import { createPool } from './pool.js';
import { createShadow, layFlat, lerp, oval, shadowMaterial } from './shapes.js';

const SNAKE = {
  scale: 1.05, joints: 16, gap: 0.16, width: 0.46, sway: 0.24, swaySpeed: 9, swayPhase: 0.48, height: 0.12,
};
const SNAKE_HEAD = { width: 1, height: 1.2, ahead: 0.25 };
const HOPPER = { tilt: 0.9, lift: 0.4 };
const HOPPER_SIZES = { leap: { width: 1.7, height: 1.7 }, rest: { width: 1.4, height: 0.72 } };
const LANDING_SIZE = 1.8;
const LANDING_HEIGHT = 0.03;
const WARNING = 0xd4141c;

const createSkin = (texture) => ({ plain: cutout(texture), hurt: flashing(texture) });

const wear = (mesh, { plain, hurt }, foe) => {
  mesh.material = foe.hurt > 0 ? hurt : plain;
};

const createSnakes = (art) => {
  const length = SNAKE.joints * SNAKE.gap;
  const headGeometry = layFlat(new PlaneGeometry(SNAKE_HEAD.width, SNAKE_HEAD.height));
  const skins = { head: createSkin(art['snake-head']), body: createSkin(art['snake-body']) };
  const shade = shadowMaterial.clone();
  shade.map = art['snake-body'];
  const pool = createPool(() => {
    const head = new Mesh(headGeometry);
    const ribbon = new PlaneGeometry(SNAKE.width, length, 1, SNAKE.joints).translate(0, -length / 2, 0);
    const body = new Mesh(layFlat(ribbon));
    const object = new Group().add(createShadow(ribbon, shade), body, head);
    object.scale.setScalar(SNAKE.scale);
    head.position.set(0, SNAKE.height + 0.05, -SNAKE_HEAD.ahead);
    body.position.y = SNAKE.height;
    head.renderOrder = 7;
    body.renderOrder = 7;
    for (const mesh of object.children) mesh.frustumCulled = false;
    return { object, head, body };
  });
  return { ...pool, pose: (figure, foe, alpha) => poseSnake(figure, skins, foe, alpha) };
};

// Sway each row of the ribbon in turn, less toward the head.
const bend = ({ attributes: { position } }, age) => {
  for (let i = 0; i <= SNAKE.joints; i++) {
    const spread = Math.min(i / 4, 1) * SNAKE.sway;
    const middle = Math.sin(age * SNAKE.swaySpeed - i * SNAKE.swayPhase) * spread;
    position.setX(2 * i, middle - SNAKE.width / 2);
    position.setX(2 * i + 1, middle + SNAKE.width / 2);
  }
  position.needsUpdate = true;
};

const poseSnake = ({ object, head, body }, skins, foe, alpha) => {
  object.position.x = lerp(foe.lastX, foe.x, alpha);
  object.position.z = -lerp(foe.lastY, foe.y, alpha);
  object.rotation.y = -foe.facing;
  bend(body.geometry, foe.age);
  wear(head, skins.head, foe);
  wear(body, skins.body, foe);
};

const createHoppers = (art) => {
  const looks = Object.fromEntries(Object.entries(HOPPER_SIZES).map(([phase, { width, height }]) =>
    [phase, { geometry: new PlaneGeometry(width, height), skin: createSkin(art[`hopper-${phase}`]) }]));
  const discGeometry = layFlat(oval(0, 0, 1, 1));
  const zoneMaterial = new MeshBasicMaterial({
    color: WARNING, transparent: true, opacity: 0.4, depthWrite: false,
  });
  const fillMaterial = new MeshBasicMaterial({
    color: WARNING, transparent: true, opacity: 0.6, depthWrite: false,
  });
  const pool = createPool(() => {
    const body = new Mesh();
    const shadow = createShadow(discGeometry);
    const zone = new Mesh(discGeometry, zoneMaterial);
    const fill = new Mesh(discGeometry, fillMaterial);
    const object = new Group().add(shadow, zone, fill, body);
    body.rotation.order = 'YXZ';
    body.renderOrder = 7;
    zone.scale.setScalar(LANDING_SIZE);
    return { object, body, shadow, zone, fill };
  });
  const pose = (figure, foe, alpha, cameraFacing) => poseHopper(figure, looks, foe, alpha, cameraFacing);
  return { ...pool, pose };
};

const poseHopper = ({ body, shadow, zone, fill }, looks, foe, alpha, cameraFacing) => {
  const x = lerp(foe.lastX, foe.x, alpha);
  const y = lerp(foe.lastY, foe.y, alpha);
  const height = lerp(foe.lastHeight, foe.height, alpha);
  body.position.set(x, HOPPER.lift + height, -y);
  // Face the camera, since a flat shape vanishes when seen from behind.
  body.rotation.set(HOPPER.tilt - Math.PI / 2, -cameraFacing, 0);
  body.scale.x = Math.sin(foe.facing - cameraFacing) < 0 ? -1 : 1;
  body.geometry = looks[foe.phase].geometry;
  wear(body, looks[foe.phase].skin, foe);
  shadow.position.set(x, shadow.position.y, -y);
  shadow.scale.setScalar(0.8 / (1 + height * 0.2));
  zone.visible = fill.visible = foe.phase === 'leap';
  zone.position.set(foe.landX, LANDING_HEIGHT, -foe.landY);
  fill.position.copy(zone.position);
  fill.scale.setScalar(LANDING_SIZE * leapShare(foe, x, y));
};

const leapShare = ({ fromX, fromY, landX, landY }, x, y) =>
  Math.hypot(x - fromX, y - fromY) / Math.hypot(landX - fromX, landY - fromY);

export const createFoes = (art) => {
  const flocks = { snake: createSnakes(art), grasshopper: createHoppers(art) };
  const object = new Group().add(...Object.values(flocks).map((flock) => flock.object));

  const place = (foes, alpha, cameraFacing) => {
    for (const [name, { show, pose }] of Object.entries(flocks)) {
      show(foes.filter(({ kind }) => kind === name), (figure, foe) => pose(figure, foe, alpha, cameraFacing));
    }
  };

  return { object, place };
};
