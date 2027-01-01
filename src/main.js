import { readAddress, writeAddress } from './address.js';
import { createDrift, stepDrift } from './drift.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { TICK } from './logic/config.js';
import { LEVELS, nameLevel } from './logic/levels.js';
import { createRun, inputAt, packRun, stepRun } from './logic/run.js';
import { createLoop } from './loop.js';
import { createSound } from './sound/sound.js';
import { createVolume } from './sound/volume.js';
import { addressOf, loadArt } from './view/art.js';
import { ENTRANCE_TIME } from './view/stance.js';
import { createView } from './view/view.js';

const MASHING_TIME = 600;
const PRESS_KEYS = ['Space', 'Enter'];

const element = (id) => document.getElementById(id);
const canvas = element('game');
const curtain = element('curtain');
const message = element('message');
const title = element('title');
const sign = element('sign');
const volumes = element('volumes');
const dessert = element('dessert');
const verdict = element('verdict');
const choices = element('choices');
const replayButton = element('replay');
const copyButton = element('copy');
const replaying = element('replaying');
const rate = element('rate');

const { shots, music, effects, ...asked } = readAddress(location.search);
// Draw a fresh seed, so no two visits play alike.
const options = { ...asked, seed: asked.seed ?? crypto.getRandomValues(new Uint32Array(1))[0] };
const level = LEVELS[options.level];
let run = createRun(options);
// A replay plays into a new run and leaves the recording as it was.
let recording = run;
// Crawl in under the fence, unless he starts at the boss, goes home to Mother, or asks for less motion.
const isStill = ({ boss }) => boss || level.phases || matchMedia('(prefers-reduced-motion: reduce)').matches;
const startEntrance = () => (isStill(run.options) ? ENTRANCE_TIME : 0);
let entered = startEntrance();

// Show the level and the lives in the address, so anyone can see how to change them.
history.replaceState(history.state, '', writeAddress({ ...asked, shots, music, effects }));

const drift = createDrift(shots, run.world.puppy);
const view = createView(canvas, await loadArt(level), level);
const hud = createHud(level, options.lives);
const input = createInput(element('controls'), () => begin());
const sound = createSound(level);
const musicVolume = createVolume(element('music'), music, {
  set: (share) => sound.setVolume('music', share),
  preview: sound.play,
});
const effectsVolume = createVolume(element('effects'), effects, {
  set: (share) => sound.setVolume('effects', share),
  preview: () => {
    sound.play();
    sound.sound('thud');
  },
});

const hasNextLevel = options.level + 1 in LEVELS;
const winPrompt = hasNextLevel ? 'Tap to go on' : 'Tap to play again';

const isReplay = () => run !== recording;

const isDone = () => run.world.over || (isReplay() && run.world.tick >= recording.inputs.length);

const judgeReplay = () => {
  const second = recording.checks.findIndex((check, index) => check !== run.checks[index]) + 1;
  return second ? `Replay differed at ${second} s` : 'Replay matched';
};

const showCurtain = (text) => {
  loop.stop();
  sound.pause();
  input.release();
  message.textContent = text;
  verdict.textContent = '';
  sign.hidden = true;
  volumes.hidden = true;
  dessert.hidden = true;
  choices.hidden = true;
  message.hidden = false;
  message.disabled = false;
  curtain.hidden = false;
};

const finish = () => {
  const { won } = run.world;
  showCurtain(won ? winPrompt : 'Tap to try again');
  dessert.hidden = !won || !level.dessert;
  if (won) verdict.textContent = level.triumph ?? '';
  if (isReplay()) verdict.textContent = judgeReplay();
  replaying.hidden = true;
  copyButton.textContent = 'Copy run';
  choices.hidden = false;
  // Ignore taps at first, since thumbs are still mashing.
  curtain.inert = true;
  setTimeout(() => { curtain.inert = false; }, MASHING_TIME);
};

const playOn = () => {
  stepRun(run, isReplay() ? inputAt(recording, run.world.tick) : input.held);
  stepDrift(drift, run.world.puppy);
  sound.follow(run.world);
  if (isDone()) finish();
};

const step = () => {
  if (entered < ENTRANCE_TIME) entered += TICK;
  else playOn();
};
const draw = (alpha) => {
  // Hold the last step once play stops, rather than blend toward it again.
  const { lull, over } = run.world;
  view.draw(run.world, lull > 0 || over ? 1 : alpha, drift.shots, entered);
  hud.draw(run.world, { trail: view.trailHint(), threats: view.threats(), notice: view.notice() });
};
const showRate = (framesPerSecond) => {
  rate.textContent = Math.round(framesPerSecond);
};
const loop = createLoop({ step, draw, showRate });

const resize = () => {
  view.resize();
  draw(1);
};

const pause = () => {
  sound.pause();
  if (curtain.hidden) showCurtain('Tap to resume');
};

const fillScreen = () => {
  if (!history.state?.guard) history.pushState({ guard: true }, '');
  document.documentElement.requestFullscreen({ navigationUI: 'hide' });
};

const play = () => {
  curtain.hidden = true;
  input.release();
  loop.start();
  sound.play();
  fillScreen();
};

const lift = () => {
  if (!curtain.hidden) return;
  sound.play();
  fillScreen();
};

// Begin on the first press of a control, which already counts.
// Play the sound and fill the screen as the thumb lifts, since a browser allows neither sooner.
const begin = () => {
  if (!document.body.classList.contains('waiting')) return;
  document.body.classList.remove('waiting');
  curtain.hidden = true;
  sound.play();
  loop.start();
  addEventListener('pointerup', lift, { once: true });
};

const startReplay = () => {
  run = createRun(recording.options);
  sound.restart();
  replaying.hidden = false;
  play();
};

// Load the next level afresh, sign and all. Keep the volumes.
const goOn = () => {
  const volumesNow = { music: musicVolume.level, effects: effectsVolume.level };
  location.replace(writeAddress({ ...asked, shots, ...volumesNow, level: asked.level + 1, boss: false }));
};

// Try again at the boss once he has reached it.
const startNext = () => {
  const { options: { seed }, world: { won, atBoss } } = recording;
  run = createRun({ ...options, seed: (seed + 1) >>> 0, boss: won ? options.boss : atBoss });
  recording = run;
  entered = startEntrance();
  sound.restart();
  play();
};

const copyRun = async () => {
  await navigator.clipboard.writeText(packRun(recording));
  copyButton.textContent = 'Copied';
};

// Each thumb of a two-thumb tap lands here, so act only on the first.
const tap = ({ target }) => {
  if (curtain.hidden) return;
  if (choices.hidden) play();
  else if (target === replayButton) startReplay();
  else if (target === copyButton) copyRun();
  else if (hasNextLevel && recording.world.won) goOn();
  else startNext();
};

// Press the focused button, or else tap.
const pressKey = (event) => {
  if (PRESS_KEYS.includes(event.code) && !event.repeat && !curtain.inert) tap(event);
};

// Ignore a click, since lifting a thumb held through a pause makes one here.
curtain.addEventListener('pointerup', tap);
addEventListener('keydown', pressKey);
// Set the volumes without starting.
for (const name of ['pointerup', 'keydown']) volumes.addEventListener(name, (event) => event.stopPropagation());
// Hand the keys back to the game once a thumb or mouse lifts.
volumes.addEventListener('pointerup', () => document.activeElement.blur());
// Follow the link without starting.
element('source').addEventListener('pointerdown', (event) => event.stopPropagation());
addEventListener('resize', resize);
addEventListener('blur', pause);
addEventListener('pagehide', pause);
addEventListener('popstate', pause);
addEventListener('contextmenu', (event) => event.preventDefault());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) pause();
});

resize();
if (level.dessert) dessert.src = addressOf(level.dessert);
title.querySelector('p').textContent = nameLevel(options.level);
sign.querySelector('p').textContent = level.sign;
sign.hidden = false;
volumes.hidden = false;
message.hidden = true;
document.body.classList.add('waiting');
window.pellMell = {
  get run() { return run; },
  view,
};
