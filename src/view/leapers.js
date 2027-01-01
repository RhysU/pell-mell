import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { createSkin, wear } from './art.js';
import { createLanding } from './landing.js';
import { createPool } from './pool.js';
import { createShadow, layFlat, lerp, oval } from './shapes.js';

export const TILT = 0.9;
const LIFT = 0.4;
const LANDING_SIZE = 1.8;
const SILK = { width: 0.06, above: 0.4, length: 14, color: 0xe4ecf0 };

const silkGeometry = new PlaneGeometry(SILK.width, SILK.length).translate(0, SILK.above + SILK.length / 2, 0);
const silkMaterial = new MeshBasicMaterial({ color: SILK.color });

// Show foes that leave the ground. Name the phase that ends in a landing, to warn of it.
export const createLeapers = (art, { looks, lookOf, landsAfter, shareOf, lift = LIFT, onSilk = false }) => {
  const dressed = Object.fromEntries(Object.entries(looks).map(([name, { image, width, height }]) =>
    [name, { geometry: new PlaneGeometry(width, height), skin: createSkin(art[image]) }]));
  const discGeometry = layFlat(oval(0, 0, 1, 1));
  const pool = createPool(() => {
    const body = new Mesh();
    const shadow = createShadow(discGeometry);
    const landing = createLanding(LANDING_SIZE);
    const silk = new Mesh(silkGeometry, silkMaterial);
    const object = new Group().add(shadow, landing.object, body, silk);
    body.rotation.order = 'YXZ';
    body.renderOrder = 7;
    silk.renderOrder = 7;
    silk.visible = onSilk;
    return { object, body, shadow, landing, silk };
  });

  const pose = ({ body, shadow, landing, silk }, foe, alpha, cameraFacing) => {
    const x = lerp(foe.lastX, foe.x, alpha);
    const y = lerp(foe.lastY, foe.y, alpha);
    const height = lerp(foe.lastHeight, foe.height, alpha);
    const { geometry, skin } = dressed[lookOf(foe)];
    body.position.set(x, lift + height, -y);
    // Face the camera, since a flat shape vanishes when seen from behind.
    body.rotation.set(TILT - Math.PI / 2, -cameraFacing, 0);
    body.scale.x = Math.sin(foe.facing - cameraFacing) < 0 ? -1 : 1;
    body.geometry = geometry;
    wear(body, skin, foe);
    silk.position.copy(body.position);
    silk.rotation.y = -cameraFacing;
    shadow.position.set(x, shadow.position.y, -y);
    shadow.scale.setScalar(0.8 / (1 + height * 0.2));
    landing.object.visible = foe.phase === landsAfter;
    landing.place(foe, x, y, shareOf?.(height));
  };

  return { ...pool, pose };
};
