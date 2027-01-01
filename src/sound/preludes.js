// Chopin's Opus 28, pared down for a worn old piano. The melody comes first.
// Write a note as E4, a chord as E3+G3, and a rest as -.
// Add :2 for its length in beats, and *4 to repeat it.
export const PRELUDES = {
  4: {
    tempo: 60,
    beats: 4,
    voices: [
      `-:3 B4
      | B4:3 C5 | B4:3 C5 | B4:3 C5 | B4:3 Bb4
      | A4:3 B4 | A4:3 B4 | A4:3 B4 | A4:3 G#4
      | - A4:.5 B4:.5 D5:.5 C5:.5 E4:.5 A4:.5 | F#4:3 A4 | F#4:3 A4
      | G4 F#4:.5 C4:.5 B3:.5 D#4:.33 F#4:.33 D5:.34 C5:.5
      | B4:3 C5 | B4:3 C5 | B4:3 C5 | B4 A#4 G5 F#5
      | E5:.5 D#5:.75 C6:.25 D#5 E5:.5 G5:.5 B4:.5 | D5:.5 C5:.5 E5:.33 E4:.33 A4:.34 F#4:1.5 A4:.5
      | F#4:3 A4 | F#4:3.5 E4:.5 | E4:3 F#4 | E4:3 F#4 | E4:4 | E4:2 D#4:2 | E4:4`,
      `-:4
      | G3+B3+E4*4 | F#3+A3+E4*2 F#3+A3+D#4*2 | F3+A3+D#4*2 F3+A3+D4 F3+G#3+D4 | E3+G#3+D4*2 E3+G3+D4 E3+G3+C#4
      | E3+G3+C4*2 E3+F#3+C4*2 | E3+F#3+C4*2 D#3+F#3+C4*2 | D3+F#3+C4*4 | D3+F3+C4*2 D3+F3+B3*2
      | C3+E3+B3 C3+E3+A3*3 | B2+E3+A3 B2+D#3+A3 C3+E3+A3*2 | B2+D#3+A3*2 C3+E3+A3*2
      | B2+D#3+A3 -:3
      | G3+B3+E4*4 | F#3+A3+E4*2 F3+A3+D#4*2 | F3+G#3+D#4 F3+G#3+D4 E3+G#3+D4*2 | E3+G3+D4 E3+G3+C#4 C#3+E3+A#3 C3+E3+A3
      | B2 A3+C4+F#4 G3+B3+E4*2 | A3+C4+E4 A2 B2+E3+B3 C3+E3+A3
      | B2+E3+B3*2 C3+E3+A3*2 | B2+E3+B3*2 B2+D#3+B3 B2+D#3+A3 | C3+G3*2 C3+Bb3 C3+E3+A3
      | B2+E3+A3 B2+E3+G#3 B2+E3+G3*2 | Bb2+C3+G3:4 | B2+F#3+B3:2 B2+F#3+B3:2 | E2+G3+B3:4`,
    ],
  },
  7: {
    tempo: 84,
    beats: 3,
    voices: [
      `-:2 E4
      | C#5:.75 D5:.25 B4*2 | B4:2 D5+F#5 | C5+D#5:.75 C#5+E5:.25 C#5+A5*2 | C#5+A5:2 C#5
      | A#4:.75 B4:.25 F#4+D5*2 | F#4+D5:2 G#4 | G#4:.75 A4:.25 C#5*2 | C#5:2 E4
      | C#5:.75 D5:.25 B4*2 | B4:2 D5+F#5 | C5+D#5:.75 C#5+E5:.25 A5+C#6*2 | A#5+C#6:2 A#4+C#5
      | A#4+C#5:.75 B4+D5:.25 B4+F#5 A4+F#5 | G#4+F#5:2 D4+G#4 | D4+B4:.75 C#4+A4:.25 C#5+A5*2 | C#5+A5:3`,
      `-:3
      | E2 E3+D4+G#4*2 | E3+D4+G#4:3 | A2 A3+E4*2 | A3+E4:3
      | E2 E3+B3*2 | E3+B3:3 | A1 E3+A3+E4*2 | E3+A3+E4:3
      | E2 E3+D4+G#4*2 | E3+D4+G#4:3 | A2 A3+E4+A4*2 | F#3+C#4+E4:3
      | B1 F#3+D4*2 | E3+B3+D4:3 | A1 E3+A3+E4*2 | A3+E4:3`,
    ],
  },
  15: {
    tempo: 72,
    beats: 4,
    voices: [
      `F5:.75 Db5:.25 Ab4:2 Bb4 | C5:3 Db5 | Eb5:.75 F5:.25 Gb5:2 F5 | F5 Gb4:.5 Eb5:.5 Db5 Eb5:.5 F5:.25 Gb5:.25
      | F5:.75 Db5:.25 Ab4:2 Bb4 | C5:3 Db5 | Eb5:.75 F5:.25 Gb5:2 F5 | F5 Gb4:.5 Eb5:.5 Db5 C5:.75 Db5:.25
      | Eb5 Eb5:2 F5 | Gb5:.5 F5:.5 Eb5:.5 Db5:.5 F5:2 | Eb5:.75 Cb5:.25 Bb4:.5 Ab4:.5 Bb4 Bb4:.75 Cb5:.25 | Ab4 Eb5 Db5 Fb5
      | Eb5 Eb5:2 F5 | Gb5:.5 F5:.5 Eb5:.5 Db5:.5 F5:2 | -:.75 Db5:.25 C5:.5 Bb4:.5 C5 C5:.75 Db5:.25 | Bb4 F5 Eb5 Gb5
      | F5:.75 Db5:.25 C5:.5 Bb4:.5 C5 C5:.75 Db5:.25 | Bb4 Eb5 F5 Eb5 | F5:3 Eb5 | F5:4`,
      `Db3 Db4+F4:3 | Eb4+Gb4:3 Db4+F4 | C4+Gb4 Bb4:2 Db4+Ab4 | C4+Ab4:2 Db4+F4 C4+Gb4
      | Db3 Db4+F4:3 | Eb4+Gb4:3 Db4+F4 | C4+Gb4 Bb4:2 Db4+Ab4 | C4+Ab4:2 Db4+F4*2
      | Ab2 C4+Eb4 Cb4+Eb4 Db3+Cb4+F4 | Gb3+Bb3 Bb3+Gb4 Db3 Db4+F4 | Eb3 Cb4+Eb4 Eb3 Db4+Eb4 | Ab2 Cb4+Eb4 Bb3 Db4+Fb4
      | Ab2 Cb4+Eb4:2 Cb4+F4 | Eb3 Bb3+Gb4 Bb2 Bb3+Db4 | F2 Bb3+Db4 F2 A3+Eb4 | Bb2 Db4+F4 C4+Eb4 Eb4+Gb4
      | Db4+F4 Bb3+Db4 A3+Eb4 Eb4+F4 | Bb2 C4+Eb4 Db4+F4 C4+Eb4 | Db4+F4:3 C4+Eb4 | Db3+Db4:4`,
      `-:.5 Ab3:.5*7 | Ab3:.5*8 | Ab3:.5*8 | Ab3:.5*8
      | Ab3:.5*8 | Ab3:.5*8 | Ab3:.5*8 | Ab3:.5*8
      | Ab3:.5*8 | -:.5 Db4:.5 -:.5 Db4:.5 Ab3:.5*4 | Ab3:.5*4 G3:.5*4 | Ab3:.5*8
      | Ab3:.5*8 | Gb3:.5*4 F3:.5*4 | F3:.5*8 | F3:.5*8
      | F3:.5*8 | F3:.5*8 | F3:.5*5 Gb3:.5*2 Ab3:.5 | Ab3:4`,
    ],
  },
  20: {
    tempo: 54,
    beats: 4,
    voices: [
      `G4 Ab4 G4:.75 F4:.25 Eb4 | Eb4 F4 Eb4:.75 Db4:.25 C4 | D4 E4 G4:.75 F4:.25 E4 | D4 G4 B4:.75 A4:.25 G4
      | Eb5*2 D5*2 | C5 D5 B4:.75 A4:.25 G4 | C5 Ab4 G4:.75 F4:.25 Eb4 | Eb4 F4 Eb4:.75 D4:.25 C4
      | Eb5*2 D5*2 | C5 D5 B4:.75 A4:.25 G4 | C5 Ab4 G4:.75 F4:.25 Eb4 | Eb4 F4 Eb4:.75 D4:.25 C4
      | C5:4`,
      `C3+G3+Eb4 F2+Ab3+C4 G2+B3+Eb4 C3+G3+C4 | Ab2+Ab3+C4 Db2+F3+Ab3 Eb2+Db3+G3 Ab2+Eb3+Ab3 | G2+F3+B3 C2+Bb3+C4 F2+Ab3+C4 C2+G3+C4 | D2+F#3+C4 G2+B3+D4 D2+C4+F#4 G2+B3+D4
      | C3+Eb4+G4 C3+Eb4+Ab4 B2+D4+Ab4 Bb2+D4+G4 | A2+C4+G4 Ab2+C4+F#4 G2+D4+G4 F2+B3+D4 | Eb2+C4+G4 F2+Ab3+C4 B2+G3+D4 C3+G3+C4 | Ab2+Eb3+C4 Db2+F3+Ab3 G2+F3+B3 C2+Eb3+G3
      | C3+Eb4+G4 C3+Eb4+Ab4 B2+D4+Ab4 Bb2+D4+G4 | A2+C4+G4 Ab2+C4+F#4 G2+D4+G4 F2+B3+D4 | Eb2+C4+G4 F2+Ab3+C4 B2+G3+D4 C3+G3+C4 | Ab2+Eb3+C4 Db2+F3+Ab3 G2+F3+B3 C2+Eb3+G3
      | C3+G3+Eb4:4`,
    ],
  },
};
