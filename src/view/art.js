import { MeshBasicMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three';

const NAMES = [
  'aster',
  'bark',
  'board',
  'bowl',
  'bully-leap',
  'bully-stand',
  'caterpillar',
  'caterpillar-hump',
  'clay',
  'clump',
  'cook-leap',
  'cook-stand',
  'cream',
  'custard',
  'daisy',
  'daze',
  'dollop',
  'draped',
  'dust',
  'empty',
  'fence',
  'heart',
  'hole',
  'hopper-leap',
  'hopper-rest',
  'horizon',
  'lizard',
  'lush',
  'marigold',
  'meadow',
  'mother',
  'mother-ear',
  'mire',
  'path',
  'pellet-blue',
  'pellet-blue-lit',
  'pellet-orange',
  'pellet-orange-lit',
  'pellet-pink',
  'pellet-pink-lit',
  'planks',
  'pudding',
  'puddle',
  'puff',
  'puppy-curl',
  'puppy-ear',
  'puppy-front',
  'puppy-haunch-left',
  'puppy-haunch-right',
  'puppy-head',
  'puppy-leg',
  'puppy-sit',
  'puppy-splay',
  'puppy-stand',
  'puppy-tail',
  'puppy-torso',
  'quilt',
  'road',
  'shortcake',
  'shover-leap',
  'shover-stand',
  'sign',
  'slope',
  'snake-body',
  'snake-coil',
  'snake-head',
  'spider',
  'splat',
  'strand',
  'strawberry',
  'thistle',
  'thrower-leap',
  'thrower-stand',
  'toad-croak',
  'toad-hop',
  'toad-squat',
  'tree',
  'tucked',
  'tuft',
  'verge',
  'water',
];
// Serve these from the level's own dish, if it has one.
const DISHES = { pudding: ['bowl', 'dollop', 'mire', 'puddle'] };
const FLASH = 8;

// Pass on this script's version, so a new build misses the cache.
const { search } = new URL(import.meta.url);
export const addressOf = (name) => new URL(`../../art/${name}.webp${search}`, import.meta.url).href;

const loadTexture = async (loader, name) => {
  const texture = await loader.loadAsync(addressOf(name));
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

export const loadArt = async ({ dessert }) => {
  const loader = new TextureLoader();
  const dish = DISHES[dessert] ?? [];
  const imageOf = (name) => (dish.includes(name) ? `${dessert}-${name}` : name);
  // Mother's signs are lettered as textures, so the font must come first.
  await document.fonts.load('700 16px Grandstander');
  const textures = await Promise.all(NAMES.map((name) => loadTexture(loader, imageOf(name))));
  return Object.fromEntries(NAMES.map((name, i) => [name, textures[i]]));
};

export const tile = (texture, across, along) => {
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(across, along);
  return texture;
};

// Skip depth on the ground, so coplanar layers never flicker.
export const FLAT = { depthTest: false, depthWrite: false };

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
