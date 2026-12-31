// Hash what play depends on with FNV-1a, to compare runs.
export function digest(world) {
  let hash = 0x811c9dc5;
  for (const character of JSON.stringify(essence(world))) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

// Name each field, so that adding one spoils no recording.
function essence({ random, lives, puppy, foes, shots, berries, patches }) {
  const { x, y, facing, health, pokiness, cream, spun } = puppy;
  return [
    random.state, lives, x, y, facing, health, pokiness, cream, spun,
    foes.map(({ health }) => health), ...[foes, shots, berries, patches].map((all) => all.map(placeOf)),
  ];
}

function placeOf({ x, y }) {
  return [x, y];
}
