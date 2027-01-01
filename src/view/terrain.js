import { MathUtils, ShaderChunk } from 'three';

const { smoothstep } = MathUtils;
const BRIDGE = { height: 3, near: 10, far: 40 };
const HILL = { height: 10, girth: 30 };

// Write each rise twice, for the camera and for the shader. Keep the two alike.
const RISES = {
  // Level off to either side, so the far shore stays low.
  bridge: (from, to) => {
    const { height, near, far } = BRIDGE;
    const middle = (from + to) / 2;
    const ramp = (y) => smoothstep(y, from, middle) - smoothstep(y, middle, to);
    return {
      at: (x, y) => height * ramp(y) * (1 - smoothstep(Math.abs(x), near, far)),
      shader: `float(${height}) * (smoothstep(float(${from}), float(${middle}), y) - smoothstep(float(${middle}), float(${to}), y))
        * (1. - smoothstep(float(${near}), float(${far}), abs(x)))`,
    };
  },
  // Round the shoulders, and level off at the top.
  hill: (from, to) => {
    const { height, girth } = HILL;
    return {
      at: (x, y) => (height * smoothstep(y, from, to)) / (1 + (x / girth) ** 2),
      shader: `float(${height}) * smoothstep(float(${from}), float(${to}), y) / (1. + x * x / float(${girth * girth}))`,
    };
  },
};

const FLAT_PLACE = 'mvPosition = modelViewMatrix * mvPosition;';
const FLAT_CHUNK = ShaderChunk.project_vertex;

// Hold water level while all else rises.
export const keepLevel = (mesh) => {
  mesh.material.defines = { LEVEL: '' };
  return mesh;
};

// Draw even what three thinks is out of view, since it does not know the rise.
export const drawAlways = (object) => object.traverse((part) => { part.frustumCulled = false; });

// Lift every vertex in the shader, so all that stands on the ground rises with it.
export const createTerrain = ({ stretches }) => {
  const rises = stretches
    .filter(({ look }) => look in RISES)
    .map(({ look, start, length }) => RISES[look](start, start + length));
  ShaderChunk.project_vertex = FLAT_CHUNK.replace(FLAT_PLACE, `
    mvPosition = modelMatrix * mvPosition;
    #ifndef LEVEL
      float x = mvPosition.x;
      float y = -mvPosition.z;
      mvPosition.y += ${['0.', ...rises.map(({ shader }) => shader)].join(' + ')};
    #endif
    mvPosition = viewMatrix * mvPosition;
  `);
  return (x, y) => rises.reduce((sum, { at }) => sum + at(x, y), 0);
};
