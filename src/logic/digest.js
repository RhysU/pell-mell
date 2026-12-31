// Hash the world with FNV-1a, to compare runs.
export function digest(world) {
  let hash = 0x811c9dc5;
  for (const character of JSON.stringify(world)) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
