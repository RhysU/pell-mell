const PRINT_SPACING = 0.8;
const PRINT_SIDE = 0.18;

const TRACKS = [
  { lane: -2.7, sway: 0.7, wavelength: 23, start: 0 },
  { lane: -0.9, sway: 0.8, wavelength: 31, start: 0.3 },
  { lane: 1, sway: 0.7, wavelength: 27, start: 0.55 },
  { lane: 2.8, sway: 0.8, wavelength: 37, start: 0.15 },
];

// Return the prints within range of y, on either side.
export function pawPrintsNear(y, range) {
  return TRACKS.flatMap((track) => trackPrints(track, y - range, y + range));
}

function trackPrints(track, low, high) {
  const first = Math.max(0, Math.ceil((low - track.start) / PRINT_SPACING));
  const last = Math.floor((high - track.start) / PRINT_SPACING);
  const count = Math.max(0, last - first + 1);
  return Array.from({ length: count }, (_, offset) => pawPrint(track, first + offset));
}

function pawPrint({ lane, sway, wavelength, start }, index) {
  const y = start + index * PRINT_SPACING;
  const frequency = (2 * Math.PI) / wavelength;
  const phase = y * frequency + lane;
  const left = index % 2 === 0;
  return {
    x: lane + sway * Math.sin(phase) + (left ? -PRINT_SIDE : PRINT_SIDE),
    y,
    facing: Math.atan(sway * frequency * Math.cos(phase)),
    left,
  };
}
