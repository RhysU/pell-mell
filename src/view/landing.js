import { Group, Mesh, MeshBasicMaterial } from 'three';
import { layFlat, oval } from './shapes.js';

const HEIGHT = 0.03;
const WARNING = 0xd4141c;

const discGeometry = layFlat(oval(0, 0, 1, 1));

const createMaterial = (opacity) => new MeshBasicMaterial({
  color: WARNING, transparent: true, opacity, depthWrite: false,
});
const zoneMaterial = createMaterial(0.55);
const fillMaterial = createMaterial(0.6);

const leapShare = ({ fromX, fromY, landX, landY }, x, y) =>
  Math.hypot(x - fromX, y - fromY) / (Math.hypot(landX - fromX, landY - fromY) || 1);

// Mark where a leaper will land, and fill the mark as it nears.
export const createLanding = (size) => {
  const zone = new Mesh(discGeometry, zoneMaterial);
  const fill = new Mesh(discGeometry, fillMaterial);
  const object = new Group().add(zone, fill);
  zone.scale.setScalar(size);
  // Warn on top of Mother's shadow.
  zone.renderOrder = fill.renderOrder = 1;

  const place = (leaper, x, y, share = leapShare(leaper, x, y)) => {
    object.position.set(leaper.landX, HEIGHT, -leaper.landY);
    fill.scale.setScalar(size * share);
  };

  return { object, place };
};
