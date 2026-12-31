// Return plain data, so that a snapshot of the world captures it.
export function createRandom(seed) {
  return { state: seed >>> 0 };
}

// Advance mulberry32 and return a number in [0, 1).
export function nextRandom(random) {
  random.state = (random.state + 0x6d2b79f5) >>> 0;
  let bits = random.state;
  bits = Math.imul(bits ^ (bits >>> 15), bits | 1);
  bits ^= bits + Math.imul(bits ^ (bits >>> 7), bits | 61);
  return ((bits ^ (bits >>> 14)) >>> 0) / 0x100000000;
}
