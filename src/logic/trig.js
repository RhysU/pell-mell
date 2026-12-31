// Browsers and Node round Math.sin and its kin differently, which spoils replays.
const QUARTER = Math.PI / 2;
const SINE = [1, -1 / 6, 1 / 120, -1 / 5040, 1 / 362880, -1 / 39916800, 1 / 6227020800, -1 / 1307674368000];
const COSINE = [1, -1 / 2, 1 / 24, -1 / 720, 1 / 40320, -1 / 3628800, 1 / 479001600, -1 / 87178291200];
const ARCTANGENT = Array.from({ length: 12 }, (_, i) => (i % 2 ? -1 : 1) / (2 * i + 1));

export function sin(angle) {
  return sineAt(angle, 0);
}

export function cos(angle) {
  return sineAt(angle, 1);
}

export function atan2(y, x) {
  if (x === 0 && y === 0) return 0;
  const [rise, run] = [Math.abs(y), Math.abs(x)];
  const steep = rise > run;
  const slope = steep ? arctangent(run / rise) : arctangent(rise / run);
  const acute = steep ? QUARTER - slope : slope;
  const angle = x < 0 ? Math.PI - acute : acute;
  return y < 0 ? -angle : angle;
}

export function hypot(x, y) {
  return Math.sqrt(x * x + y * y);
}

// Reduce to within an eighth turn, then pick the series and sign by quadrant.
function sineAt(angle, shift) {
  const quarters = Math.round(angle / QUARTER);
  const rest = angle - quarters * QUARTER;
  const quadrant = (((quarters + shift) % 4) + 4) % 4;
  const size = quadrant % 2 ? series(COSINE, rest * rest) : rest * series(SINE, rest * rest);
  // Subtract from zero, since JSON loses the sign of a negative zero.
  return quadrant < 2 ? size : 0 - size;
}

// Halve the angle twice, so the series converges fast.
function arctangent(slope) {
  const quarter = halve(halve(slope));
  return 4 * quarter * series(ARCTANGENT, quarter * quarter);
}

function halve(slope) {
  return slope / (1 + Math.sqrt(1 + slope * slope));
}

function series(terms, x) {
  return terms.reduceRight((sum, term) => sum * x + term, 0);
}
