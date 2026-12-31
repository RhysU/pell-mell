import { TICK } from './logic/config.js';

const LONGEST_GAP = 0.25;
const RATE_PERIOD = 1000;

export const createLoop = ({ step, draw, showRate }) => {
  let request;
  let last;
  let owed;
  let frames;
  let countedFrom;

  const countFrame = (now) => {
    if (now - countedFrom >= RATE_PERIOD) {
      showRate((frames * 1000) / (now - countedFrom));
      frames = 0;
      countedFrom = now;
    }
    frames += 1;
  };

  const frame = (now) => {
    request = requestAnimationFrame(frame);
    owed += Math.min((now - last) / 1000, LONGEST_GAP);
    last = now;
    while (owed >= TICK) {
      owed -= TICK;
      step();
    }
    draw(owed / TICK);
    countFrame(now);
  };

  const begin = (now) => {
    last = now;
    owed = 0;
    frames = 0;
    countedFrom = now;
    frame(now);
  };

  return {
    start() {
      request = requestAnimationFrame(begin);
    },
    stop() {
      cancelAnimationFrame(request);
      // Drop the owed ticks, since a step can stop the loop midway.
      owed = 0;
    },
  };
};
