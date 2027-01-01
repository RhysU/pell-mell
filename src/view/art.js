import { MeshBasicMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three';

const NAMES = [
  'bark',
  'board',
  'bowl',
  'clump',
  'cream',
  'custard',
  'daisy',
  'daze',
  'dollop',
  'draped',
  'dust',
  'fence',
  'gold',
  'hole',
  'hopper-leap',
  'hopper-rest',
  'horizon',
  'lush',
  'marigold',
  'meadow',
  'mire',
  'path',
  'pellet-blue',
  'pellet-blue-lit',
  'pellet-orange',
  'pellet-orange-lit',
  'pellet-pink',
  'pellet-pink-lit',
  'planks',
  'puddle',
  'puff',
  'puppy-curl',
  'puppy-left',
  'puppy-right',
  'puppy-splay',
  'puppy-stand',
  'quilt',
  'road',
  'shortcake',
  'shover-leap',
  'shover-stand',
  'sibling-leap',
  'sibling-stand',
  'snake-body',
  'snake-head',
  'spider',
  'splat',
  'strand',
  'strawberry',
  'toad-croak',
  'toad-hop',
  'toad-squat',
  'tuft',
  'verge',
  'water',
];
const FLASH = 8;

// Pass on this script's version, so a new build misses the cache.
const { search } = new URL(import.meta.url);
export const addressOf = (name) => new URL(`../../art/${name}.webp${search}`, import.meta.url).href;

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

const flashing = (map, options) => {
  const material = cutout(map, options);
  material.color.setScalar(FLASH);
  return material;
};

export const createSkin = (texture, options) =>
  ({ plain: cutout(texture, options), hurt: flashing(texture, options) });

export const wear = (mesh, { plain, hurt }, foe) => {
  mesh.material = foe.hurt > 0 ? hurt : plain;
};
