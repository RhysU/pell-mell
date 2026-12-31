// Hash what play depends on with FNV-1a, to compare runs.
export function digest(world) {
  let hash = 0x811c9dc5;
  for (const character of JSON.stringify(essence(world))) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

// Name each field, so that adding one spoils no recording.
function essence({ random, puppy, foes, shots }) {
  const { x, y, facing, health, pokiness } = puppy;
  return [random.state, x, y, facing, health, pokiness, foes.map(placeOf), shots.map(placeOf)];
}

function placeOf({ x, y }) {
  return [x, y];
}
