import { cuesOf } from './cues.js';
import { renderPrelude, SAMPLE_RATE } from './music-box.js';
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
};

export const createSound = ({ prelude }, button, muted) => {
  const context = new AudioContext();
  context.suspend();
  const output = new GainNode(context);
  output.connect(context.destination);
  const samples = renderPrelude(PRELUDES[prelude]);
  const buffer = new AudioBuffer({ length: samples.length, sampleRate: SAMPLE_RATE });
  buffer.copyToChannel(samples, 0);
  let music;

  const mute = (isMuted) => {
    muted = isMuted;
    output.gain.value = muted ? 0 : 1;
    button.classList.toggle('muted', muted);
  };

  const hush = () => {
    music?.disconnect();
    music = undefined;
  };

  // Start the prelude over. A suspended context holds it until play.
  const restart = () => {
    hush();
    music = new AudioBufferSourceNode(context, { buffer, loop: true });
    music.connect(output);
    music.start();
  };

  const sound = (name) => {
    for (const { delay = 0, ...tone } of EFFECTS[name]) {
      strike(context, output, { ...tone, at: context.currentTime + delay });
    }
  };

  // Keep this press from the pad beneath.
  button.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
    mute(!muted);
  });
  mute(muted);
  restart();

  return {
    get muted() { return muted; },
    restart,
    play: () => context.resume(),
    pause: () => context.suspend(),
    // Sound out the last tick, and end the music with a win.
    follow(world) {
      cuesOf(world).forEach(sound);
      if (world.won) hush();
    },
  };
};
