import { MeshBasicMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three';

const NAMES = [
  'bark',
  'board',
  'daisy',
  'hopper-leap',
  'hopper-rest',
  'horizon',
  'marigold',
  'meadow',
  'path',
  'puff',
  'puppy-left',
  'puppy-right',
  'puppy-stand',
  'shot',
  'snake-body',
  'snake-head',
  'tuft',
  'verge',
];
const FLASH = 8;

// Pass on this script's version, so a new build misses the cache.
const { search } = new URL(import.meta.url);
const addressOf = (name) => new URL(`../../art/${name}.webp${search}`, import.meta.url).href;

const loadTexture = async (loader, name) => {
  const texture = await loader.loadAsync(addressOf(name));
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

export const loadArt = async () => {
  const loader = new TextureLoader();
  const textures = await Promise.all(NAMES.map((name) => loadTexture(loader, name)));
  return Object.fromEntries(NAMES.map((name, i) => [name, textures[i]]));
};

export const tile = (texture, across, along) => {
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(across, along);
  return texture;
};

// Cut along the outline instead of blending, so sprites need no sorting.
export const cutout = (map, options) =>
  new MeshBasicMaterial({ map, alphaTest: 0.5, alphaToCoverage: true, ...options });

export const flashing = (map) => {
  const material = cutout(map);
  material.color.setScalar(FLASH);
  return material;
};
