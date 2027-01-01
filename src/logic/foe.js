import { placeAt } from './geometry.js';

// Start each foe with what all share, then add its own traits.
export function createFoe(kind, spot, traits) {
  return { kind, ...placeAt(spot), age: 0, hurt: 0, height: 0, lastHeight: 0, clock: 0, ...traits };
}
