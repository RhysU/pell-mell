import { CIRCLE_TIME, TUCK_TIME, TUCKED_TIME } from '../logic/config.js';
import { clamp } from '../logic/geometry.js';

export const ENTRANCE_TIME = 3.8;
const START = -8;
const MOUTH = -4.5;
const BURROW = -2.9;
const DEPTH = 1.6;
const HALF_TURN = Math.PI;

const ease = (share) => share * share * (3 - 2 * share);

const during = (time, from, to) => ease(clamp((time - from) / (to - from), 0, 1));

// Crawl under the fence as the camera circles him, past his face and back behind.
export const enter = (time) => {
  const out = during(time, 0, 1.3);
  const back = during(time, 2.4, ENTRANCE_TIME);
  return {
    turn: (out + back) * HALF_TURN,
    near: out - back,
    lift: 1 - out,
    y: START
      + (MOUTH - START) * during(time, 0, 1.1)
      + (BURROW - MOUTH) * during(time, 1.1, 1.6)
      - BURROW * during(time, 2.3, 3.6),
    sunk: DEPTH * (during(time, 0.9, 1.3) - during(time, 1.4, 2)),
    isWalking: time > 0,
    face: 'front',
  };
};

// Swing round to find him sitting.
export const sit = (time) => {
  const out = during(time, 0, 1.3);
  return { turn: out * HALF_TURN, near: out, lift: 0, y: 0, sunk: 0, isWalking: false, face: 'sit' };
};

// Circle him twice up close. Settle him as the quilt comes up, then draw back a little.
export const bask = (time, rounds = 2) => {
  const near = during(time, CIRCLE_TIME, CIRCLE_TIME + 1.5) - during(time, TUCKED_TIME, TUCKED_TIME + 1.5) / 2;
  return {
    turn: rounds * 2 * Math.PI * during(time, CIRCLE_TIME, TUCK_TIME),
    near,
    lift: 0,
    y: 0,
    sunk: DEPTH * during(time, TUCK_TIME, TUCKED_TIME),
    isWalking: false,
    face: 'sit',
    swivel: 0.6,
  };
};

export const PLAY = { turn: 0, near: 0, lift: 0, y: 0, sunk: 0, isWalking: false, face: 'front' };
