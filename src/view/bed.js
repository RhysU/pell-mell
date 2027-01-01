import { MathUtils, Mesh, Plane, PlaneGeometry, Vector3 } from 'three';
import { TUCK_TIME, TUCKED_TIME } from '../logic/config.js';
import { cutout } from './art.js';
import { LEAN } from './shapes.js';

const BED = { width: 4, height: 1.81, lift: 0.67, top: 1.4 };

export const isTucked = ({ mother }) => Boolean(mother) && mother.ending >= TUCKED_TIME;

// Draw his quilt up over him, beside an empty bowl.
export const createBed = (texture) => {
  const hem = new Plane(new Vector3(0, -1, 0));
  const body = new Mesh(new PlaneGeometry(BED.width, BED.height), cutout(texture, { clippingPlanes: [hem] }));
  body.rotation.order = 'YXZ';
  body.renderOrder = 8;
  const place = ({ x, y, facing }, { ending }) => {
    body.visible = ending > TUCK_TIME;
    hem.constant = MathUtils.smoothstep(ending, TUCK_TIME, TUCKED_TIME) * BED.top;
    body.position.set(x, BED.lift, -y);
    body.rotation.set(LEAN, -facing, 0);
  };
  return { object: body, place };
};
