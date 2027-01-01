import { BERCEUSE } from './berceuse.js';
import { cuesOf } from './cues.js';
import { renderPiece, SAMPLE_RATE } from './piano.js';
import { PRELUDES } from './preludes.js';
import { strike } from './tone.js';

// Build each sound from tones, each delayed by its own moment.
const EFFECTS = {
  thud: [
    { type: 'triangle', from: 190, to: 70, time: 0.2, level: 0.5 },
    { from: 750, to: 1250, delay: 0.05, time: 0.09, level: 0.07 },
  ],
  tick: [
    { type: 'triangle', from: 950, to: 800, time: 0.035, level: 0.09 },
  ],
  pop: [
    { from: 520, to: 560, time: 0.07, level: 0.16 },
    { from: 780, to: 840, delay: 0.06, time: 0.1, level: 0.16 },
  ],
  dash: [
    { type: 'triangle', from: 140, to: 620, time: 0.35, level: 0.3 },
    { from: 300, to: 1100, delay: 0.06, time: 0.3, level: 0.08 },
  ],
};

const fillBuffer = (piece) => {
  const samples = renderPiece(piece);
  const buffer = new AudioBuffer({ length: samples.length, sampleRate: SAMPLE_RATE });
  buffer.copyToChannel(samples, 0);
  return buffer;
};

export const createSound = ({ prelude, lullaby }) => {
  const context = new AudioContext();
  context.suspend();
  const outputs = { music: new GainNode(context), effects: new GainNode(context) };
  for (const output of Object.values(outputs)) output.connect(context.destination);
  const opening = fillBuffer(PRELUDES[prelude]);
  const closing = lullaby && fillBuffer(BERCEUSE);
  let music;
  let closed;

  const perform = (buffer, loop) => {
    music?.disconnect();
    music = new AudioBufferSourceNode(context, { buffer, loop });
    music.connect(outputs.music);
    music.start();
  };

  // Start the prelude over. A suspended context holds it until play.
  const restart = () => {
    closed = false;
    perform(opening, true);
  };

  // End the prelude. Sing him to sleep once if the level has a lullaby.
  const close = () => {
    if (closed) return;
    closed = true;
    if (closing) perform(closing, false);
    else music.disconnect();
  };

  const sound = (name) => {
    for (const { delay = 0, ...tone } of EFFECTS[name]) {
      strike(context, outputs.effects, { ...tone, at: context.currentTime + delay });
    }
  };

  restart();

  return {
    restart,
    sound,
    setVolume(name, share) { outputs[name].gain.value = share; },
    play: () => context.resume(),
    pause: () => context.suspend(),
    // Sound out the last tick, and close the music with a win.
    follow(world) {
      cuesOf(world).forEach(sound);
      if (world.won) close();
    },
  };
};
