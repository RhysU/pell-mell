const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHIFTS = { '#': 1, b: -1, '': 0 };
const CONCERT_A = { pitch: 69, frequency: 440 };

const pitchOf = (name) => {
  const [, step, shift, octave] = /^([A-G])([#b]?)(\d)$/.exec(name);
  return 12 * (Number(octave) + 1) + STEPS[step] + SHIFTS[shift];
};

const frequencyOf = (name) =>
  CONCERT_A.frequency * 2 ** ((pitchOf(name) - CONCERT_A.pitch) / 12);

const readWord = (word) => {
  const [, names, length = 1, count = 1] = /^([^:*]+)(?::([\d.]+))?(?:\*(\d+))?$/.exec(word);
  const frequencies = names === '-' ? [] : names.split('+').map(frequencyOf);
  return Array(Number(count)).fill({ frequencies, length: Number(length) });
};

// List a voice's bars, each as a list of chords with their lengths in beats.
export const readBars = (voice) =>
  voice.split('|').map((bar) => bar.trim().split(/\s+/).flatMap(readWord));

const placeChords = (chords, pace) => {
  let beat = 0;
  return chords.flatMap(({ frequencies, length }) => {
    const at = beat * pace;
    beat += length;
    return frequencies.map((frequency) => ({ frequency, at, length: length * pace }));
  });
};

// List every note of each voice by its start and length in seconds, and the length of the whole.
export const readScore = ({ tempo, beats, voices }) => {
  const pace = 60 / tempo;
  return {
    length: readBars(voices[0]).length * beats * pace,
    voices: voices.map((voice) => placeChords(readBars(voice).flat(), pace)),
  };
};
