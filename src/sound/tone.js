const ATTACK = 0.004;
const SILENCE = 0.0001;

// Strike one tone that bends from one frequency to another as it dies away.
export const strike = (context, output, { type = 'sine', from, to = from, at = 0, time, level }) => {
  const oscillator = new OscillatorNode(context, { type, frequency: from });
  const gain = new GainNode(context, { gain: 0 });
  oscillator.frequency.setValueAtTime(from, at);
  oscillator.frequency.exponentialRampToValueAtTime(to, at + time);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + ATTACK);
  gain.gain.exponentialRampToValueAtTime(SILENCE, at + time);
  oscillator.connect(gain).connect(output);
  oscillator.start(at);
  oscillator.stop(at + time);
};
