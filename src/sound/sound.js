import { cuesOf } from './cues.js';
import { renderPrelude, SAMPLE_RATE } from './piano.js';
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

export const createSound = ({ prelude }) => {
  const context = new AudioContext();
  context.suspend();
  const outputs = { music: new GainNode(context), effects: new GainNode(context) };
  for (const output of Object.values(outputs)) output.connect(context.destination);
  const samples = renderPrelude(PRELUDES[prelude]);
  const buffer = new AudioBuffer({ length: samples.length, sampleRate: SAMPLE_RATE });
  buffer.copyToChannel(samples, 0);
  let music;

  const hush = () => {
    music?.disconnect();
    music = undefined;
  };

  // Start the prelude over. A suspended context holds it until play.
  const restart = () => {
    hush();
    music = new AudioBufferSourceNode(context, { buffer, loop: true });
    music.connect(outputs.music);
    music.start();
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
    // Sound out the last tick, and end the music with a win.
    follow(world) {
      cuesOf(world).forEach(sound);
      if (world.won) hush();
    },
  };
};
