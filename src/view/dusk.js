import {
  BackSide, Color, CylinderGeometry, Float32BufferAttribute, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry,
} from 'three';
import { FENCE_LINE } from '../logic/config.js';
import { layFlat, lerp } from './shapes.js';

const SHADE = 0x0c1430;
const DEPTH = 0.5;
const TINT = new Color(0x7f88a8);
const SUN = new Color(0xffffff);
// Fall darkest once her shadow reaches this far.
const DEEPEST = 3.5;
const YARD = { width: 480, length: 240, height: 0.01 };
// Stand just inside the horizon, and above it.
const SKY = { radius: 88, height: 70, from: -0.3, to: 0.1 };

const shadeMaterial = (options) =>
  new MeshBasicMaterial({ color: SHADE, transparent: true, depthWrite: false, fog: false, ...options });

const createYard = () => {
  const geometry = layFlat(new PlaneGeometry(YARD.width, YARD.length).translate(0, YARD.length / 2, 0));
  const mesh = new Mesh(geometry, shadeMaterial());
  mesh.position.set(0, YARD.height, -FENCE_LINE);
  return mesh;
};

// Dim the sky behind him, and leave it clear beyond the fence.
const createSky = () => {
  const geometry = new CylinderGeometry(SKY.radius, SKY.radius, SKY.height, 48, 1, true).translate(0, SKY.height / 2, 0);
  const { array, count } = geometry.getAttribute('position');
  const colors = Array.from({ length: count }, (_, i) =>
    [1, 1, 1, MathUtils.smoothstep(-array[3 * i + 2] / SKY.radius, SKY.from, SKY.to)]).flat();
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 4));
  return new Mesh(geometry, shadeMaterial({ side: BackSide, vertexColors: true }));
};

// Cast her over the whole yard, and leave her own side in the sun.
export const createDusk = (shaded) => {
  const yard = createYard();
  const sky = createSky();
  const object = new Group().add(yard, sky);
  for (const mesh of [yard, sky]) mesh.renderOrder = -1;
  const materials = [];
  for (const thing of shaded) thing.traverse(({ material }) => { if (material) materials.push(material); });

  const place = ({ mother: { lastReach, reach } }, { x, y }, alpha) => {
    const share = MathUtils.clamp((lerp(lastReach, reach, alpha) - FENCE_LINE) / (DEEPEST - FENCE_LINE), 0, 1);
    sky.position.set(x, 0, -y);
    yard.material.opacity = sky.material.opacity = DEPTH * share;
    for (const { color } of materials) color.lerpColors(SUN, TINT, share);
  };

  return { object, place };
};
