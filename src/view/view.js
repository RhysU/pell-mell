import { Color, Fog, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { WIN_TIME } from '../logic/config.js';
import { distanceBetween, turnBetween } from '../logic/geometry.js';
import { patchUnder } from '../logic/hindrance.js';
import { headOf } from '../logic/mother.js';
import { isTucked } from './bed.js';
import { createDusk } from './dusk.js';
import { createLobs } from './lobs.js';
import { createFoes } from './foes.js';
import { createGrass } from './grass.js';
import { createGround } from './ground.js';
import { createHorizon } from './horizon.js';
import { createLeaving } from './leaving.js';
import { createMother } from './mother.js';
import { createPrints } from './prints.js';
import { createPuffs } from './puffs.js';
import { createPuppy } from './puppy.js';
import { lerp } from './shapes.js';
import { createShots } from './shots.js';
import { ENTRANCE_TIME, PLAY, bask, enter, sit } from './stance.js';
import { createTerrain, drawAlways } from './terrain.js';

const MAX_PIXEL_RATIO = 2;
const HAZE = 0xc3cf95;
const SKY = 0x97b8d1;
const FOG = { near: 45, far: 95 };
const CAMERA = { fov: 80, near: 0.5, far: 150, height: 9, back: 17.2, pitch: 0.688 };
// Come close to see his face. Look up to clear the sign.
const CLOSE = { height: 3.4, back: 4.6 };
const LOOK_UP = 0.4;
// The damage bar and buttons cover this share of the screen, so things there do not count as seen.
const BUTTON_SHARE = 0.29;
const LEGIBLE_RANGE = 16;
const TRAIL_AHEAD = 8;
const TRAIL_AHEAD_DEPTH = 4;
const NOTICE_TIME = 0.6;
const NOTICE_HEIGHT = 1.9;

// Circle him only if the player welcomes motion.
const roundsOf = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2);

const stanceOf = ({ won, lull, mother }, entered) => {
  if (entered < ENTRANCE_TIME) return enter(entered);
  if (!won) return PLAY;
  return mother ? bask(mother.ending, roundsOf()) : sit(WIN_TIME - lull);
};

const lerpAngle = (a, b, t) => a + turnBetween(a, b) * t;

export const createView = (canvas, art, level) => {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.localClippingEnabled = true;
  const scene = new Scene();
  const camera = new PerspectiveCamera(CAMERA.fov, 1, CAMERA.near, CAMERA.far);
  const riseAt = createTerrain(level);
  const ground = createGround(art, level);
  const grass = createGrass(art, level);
  const horizon = createHorizon(art);
  const prints = createPrints(level);
  const puppy = createPuppy(art);
  const foes = createFoes(art);
  const lobs = createLobs(art);
  const shots = createShots(art);
  const puffs = createPuffs(art);
  const leaving = createLeaving(art);
  const mother = level.phases && createMother(art, level);
  const dusk = level.phases && createDusk();
  const pose = { x: 0, y: 0, facing: 0 };
  const point = new Vector3();
  const hint = { angle: 0 };
  let world;
  let stance;

  scene.background = new Color(SKY);
  scene.fog = new Fog(HAZE, FOG.near, FOG.far);
  scene.add(
    ground.object,
    grass.object,
    horizon.object,
    prints.object,
    puppy.object,
    foes.object,
    lobs.object,
    shots.object,
    puffs.object,
    leaving.object,
  );
  if (mother) scene.add(mother.object, dusk.object);
  drawAlways(scene);
  camera.rotation.order = 'YXZ';

  const aimCamera = () => {
    const { x, y } = pose;
    const facing = pose.facing + stance.turn;
    const back = lerp(CAMERA.back, CLOSE.back, stance.near);
    const height = riseAt(x, y) + lerp(CAMERA.height, CLOSE.height, stance.near);
    camera.position.set(x - Math.sin(facing) * back, height, -(y - Math.cos(facing) * back));
    camera.rotation.set(LOOK_UP * stance.lift - CAMERA.pitch, -facing, 0);
    camera.updateMatrixWorld();
  };

  const draw = (current, alpha, drift = [], entered = ENTRANCE_TIME) => {
    world = current;
    stance = stanceOf(world, entered);
    pose.x = lerp(world.puppy.lastX, world.puppy.x, alpha);
    pose.y = lerp(world.puppy.lastY, world.puppy.y, alpha) + stance.y;
    pose.facing = lerpAngle(world.puppy.lastFacing, world.puppy.facing, alpha);
    aimCamera();
    ground.follow(pose.y);
    grass.place(world.clumps);
    horizon.follow(pose);
    prints.follow(pose.y);
    puppy.place(pose, world.puppy, patchUnder(world, 'mire'), stance);
    foes.place(world.foes, alpha, pose.facing);
    lobs.place(world, alpha, camera);
    shots.place(world, drift, alpha, camera);
    puffs.place(world.puffs, camera);
    leaving.place(world.leaving, camera, pose.facing);
    mother?.place(world, pose, alpha, camera);
    dusk?.place(world, pose, alpha);
    puppy.object.visible = !isTucked(world);
    renderer.render(scene, camera);
  };

  const resize = () => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
  };

  const project = (x, height, y) => point.set(x, riseAt(x, y) + height, -y).project(camera);

  const isInView = (x, height, y) => {
    project(x, height, y);
    return Math.abs(point.x) < 1 && point.y < 1 && point.y > 2 * BUTTON_SHARE - 1 && point.z < 1;
  };

  const isLegible = ({ x, y }) =>
    Math.hypot(x - pose.x, y - pose.y) < LEGIBLE_RANGE && isInView(x, 0, y);

  const trailAheadX = () => {
    let sum = 0;
    let count = 0;
    for (const print of prints.near()) {
      if (Math.abs(print.y - pose.y - TRAIL_AHEAD) > TRAIL_AHEAD_DEPTH) continue;
      sum += print.x;
      count += 1;
    }
    return sum / count;
  };

  // Flatten the bearing as the tilted camera flattens the ground.
  const angleTo = (x, y) => {
    const dx = x - pose.x;
    const dy = y - pose.y;
    const sin = Math.sin(pose.facing);
    const cos = Math.cos(pose.facing);
    const right = dx * cos - dy * sin;
    const forward = dx * sin + dy * cos;
    const squash = CAMERA.height / Math.hypot(CAMERA.height, CAMERA.back);
    return Math.atan2(right, forward * squash);
  };

  // Point to the heart, or to the shadow that hides it.
  const loveHint = ({ act, heart, ...shadow }) => {
    const { x, y } = act === 'dangle' ? heart : headOf(shadow);
    if (isInView(x, 0, y)) return null;
    hint.angle = angleTo(x, y);
    return hint;
  };

  const trailHint = () => {
    if (world.mother) return world.won ? null : loveHint(world.mother);
    if (stance !== PLAY || world.atBoss || prints.near().some(isLegible)) return null;
    hint.angle = angleTo(trailAheadX(), pose.y + TRAIL_AHEAD);
    return hint;
  };

  // Alert him to the dessert like a foe, until he wins it.
  const sensed = () => (world.dessert && !world.won ? [world.dessert, ...world.foes] : world.foes);

  const threats = () => sensed()
    .filter(({ x, y, height = 0, hidden }) => !hidden && !isInView(x, height, y))
    .sort((a, b) => distanceBetween(a, pose) - distanceBetween(b, pose))
    .map(({ x, y }) => ({ angle: angleTo(x, y) }));

  // Leave the heart in plain sight.
  const notice = () => {
    if (world.mother?.act === 'dangle') return null;
    const foe = sensed().findLast(({ age, hidden }) => !hidden && age < NOTICE_TIME);
    if (!foe) return null;
    project(pose.x, NOTICE_HEIGHT, pose.y);
    return {
      x: ((1 + point.x) / 2) * canvas.clientWidth,
      y: ((1 - point.y) / 2) * canvas.clientHeight,
      angle: angleTo(foe.x, foe.y),
    };
  };

  resize();
  return { draw, resize, trailHint, threats, notice };
};
