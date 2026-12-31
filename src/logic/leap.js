export function startLeap(leaper, spot) {
  Object.assign(leaper, {
    clock: 0,
    fromX: leaper.x,
    fromY: leaper.y,
    landX: spot.x,
    landY: spot.y,
  });
}

// Place the leaper along its arc, and return whether it has landed.
export function followArc(leaper, time, height) {
  const { clock, fromX, fromY, landX, landY } = leaper;
  const share = Math.min(1, clock / time);
  leaper.lastHeight = leaper.height;
  leaper.x = fromX + (landX - fromX) * share;
  leaper.y = fromY + (landY - fromY) * share;
  leaper.height = 4 * height * share * (1 - share);
  if (share < 1) return false;
  leaper.x = landX;
  leaper.y = landY;
  return true;
}
