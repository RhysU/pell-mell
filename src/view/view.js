import { Color, Fog, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { createGround } from './ground.js';
import { createPrints } from './prints.js';
import { createPuppy } from './puppy.js';
import { createShots } from './shots.js';

const MAX_PIXEL_RATIO = 2;
const SKY = 0xbfe0ea;
const FOG = { near: 45, far: 95 };
const CAMERA = { fov: 80, near: 0.5, far: 150, height: 9, back: 17.2, pitch: 0.688 };
// The buttons cover this share of the screen, so prints there do not count as seen.
const BUTTON_SHARE = 0.25;
const LEGIBLE_RANGE = 16;
const TRAIL_AHEAD = 8;
const TRAIL_AHEAD_DEPTH = 4;

const lerp = (a, b, t) => a + (b - a) * t;

const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

export const createView = (canvas) => {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(CAMERA.fov, 1, CAMERA.near, CAMERA.far);
  const ground = createGround();
  const prints = createPrints();
  const puppy = createPuppy();
  const shots = createShots();
  const pose = { x: 0, y: 0, facing: 0 };
  const point = new Vector3();
  const hint = { angle: 0 };

  scene.background = new Color(SKY);
  scene.fog = new Fog(SKY, FOG.near, FOG.far);
  scene.add(ground.object, prints.object, puppy.object, shots.object);
  camera.rotation.order = 'YXZ';

  const aimCamera = () => {
    const { x, y, facing } = pose;
    camera.position.set(
      x - Math.sin(facing) * CAMERA.back,
      CAMERA.height,
      -(y - Math.cos(facing) * CAMERA.back),
    );
    camera.rotation.set(-CAMERA.pitch, -facing, 0);
    camera.updateMatrixWorld();
  };

  const draw = (previous, current, alpha) => {
    pose.x = lerp(previous.puppy.x, current.puppy.x, alpha);
    pose.y = lerp(previous.puppy.y, current.puppy.y, alpha);
    pose.facing = lerpAngle(previous.puppy.facing, current.puppy.facing, alpha);
    aimCamera();
    ground.follow(pose.y);
    prints.follow(pose.y);
    puppy.place(pose.x, pose.y, pose.facing);
    shots.place(previous.shots, current.shots, alpha, camera);
    renderer.render(scene, camera);
  };

  const resize = () => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
  };

  const isSeen = (print) => {
    if (Math.hypot(print.x - pose.x, print.y - pose.y) > LEGIBLE_RANGE) return false;
    point.set(print.x, 0, -print.y).project(camera);
    return Math.abs(point.x) < 1 && point.y < 1 && point.y > 2 * BUTTON_SHARE - 1 && point.z < 1;
  };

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
  const angleToTrail = () => {
    const dx = trailAheadX() - pose.x;
    const sin = Math.sin(pose.facing);
    const cos = Math.cos(pose.facing);
    const right = dx * cos - TRAIL_AHEAD * sin;
    const forward = dx * sin + TRAIL_AHEAD * cos;
    const squash = CAMERA.height / Math.hypot(CAMERA.height, CAMERA.back);
    return Math.atan2(right, forward * squash);
  };

  const trailHint = () => {
    if (prints.near().some(isSeen)) return null;
    hint.angle = angleToTrail();
    return hint;
  };

  resize();
  return { draw, resize, trailHint };
};
