import { createDrift, stepDrift } from './drift.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { LIVES } from './logic/config.js';
import { clamp } from './logic/geometry.js';
import { LEVELS } from './logic/levels.js';
import { createRun, inputAt, packRun, stepRun } from './logic/run.js';
import { createLoop } from './loop.js';
import { loadArt } from './view/art.js';
import { createView } from './view/view.js';

const MASHING_TIME = 600;
const MAX_LIVES = 9;

const element = (id) => document.getElementById(id);
const canvas = element('game');
const curtain = element('curtain');
const message = element('message');
const sign = element('sign');
const dessert = element('dessert');
const verdict = element('verdict');
const choices = element('choices');
const replayButton = element('replay');
const copyButton = element('copy');
const replaying = element('replaying');
const rate = element('rate');

const query = new URLSearchParams(location.search);
const level = Number(query.get('level') ?? 1);
const lives = clamp(Math.trunc(query.get('lives')) || LIVES, 1, MAX_LIVES);
if (!LEVELS[level]) message.textContent = `There is no level ${level} yet`;
let run = createRun({
  level,
  lives,
  boss: query.has('boss'),
  seed: Number(query.get('seed') ?? 1),
  god: query.has('god'),
});
// A replay plays into a new run and leaves the recording as it was.
let recording = run;
const drift = createDrift(Number(query.get('shots') ?? 0), run.world.puppy);
const view = createView(canvas, await loadArt(), LEVELS[level]);
const hud = createHud(lives);
const input = createInput(element('controls'));

// Show the level and the lives left in the address, so anyone can see how to change them.
const showAddress = () => {
  query.set('level', level);
  query.set('lives', run.world.lives);
  const address = `?${query}`.replaceAll(/=(?=&|$)/g, '');
  if (address !== location.search) history.replaceState(history.state, '', address);
};

const isReplay = () => run !== recording;

const isDone = () => run.world.over || (isReplay() && run.world.tick >= recording.inputs.length);

const judgeReplay = () => {
  const second = recording.checks.findIndex((check, index) => check !== run.checks[index]) + 1;
  return second ? `Replay differed at ${second} s` : 'Replay matched';
};

const showCurtain = (text) => {
  loop.stop();
  input.release();
  message.textContent = text;
  verdict.textContent = '';
  sign.hidden = true;
  dessert.hidden = true;
  choices.hidden = true;
  curtain.hidden = false;
};

const finish = () => {
  const { won } = run.world;
  showCurtain(won ? 'Tap to play again' : 'Tap to try again');
  dessert.hidden = !won;
  if (won) verdict.textContent = 'You won the strawberry shortcake.';
  if (isReplay()) verdict.textContent = judgeReplay();
  replaying.hidden = true;
  copyButton.textContent = 'Copy run';
  choices.hidden = false;
  // Ignore taps at first, since thumbs are still mashing.
  curtain.inert = true;
  setTimeout(() => { curtain.inert = false; }, MASHING_TIME);
};

const step = () => {
  stepRun(run, isReplay() ? inputAt(recording, run.world.tick) : input.held);
  stepDrift(drift, run.world.puppy);
  if (isDone()) finish();
};
const draw = (alpha) => {
  showAddress();
  view.draw(run.world, alpha, drift.shots);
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
  if (curtain.hidden) showCurtain('Tap to resume');
};

const play = () => {
  curtain.hidden = true;
  input.release();
  loop.start();
  if (!history.state?.guard) history.pushState({ guard: true }, '');
  document.documentElement.requestFullscreen({ navigationUI: 'hide' });
};

const startReplay = () => {
  run = createRun(recording.options);
  replaying.hidden = false;
  play();
};

const startNext = () => {
  const { options } = recording;
  run = createRun({ ...options, seed: options.seed + 1 });
  recording = run;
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
  else startNext();
};

// Ignore a click, since lifting a thumb held through a pause makes one here.
curtain.addEventListener('pointerup', tap);
addEventListener('resize', resize);
addEventListener('blur', pause);
addEventListener('pagehide', pause);
addEventListener('popstate', pause);
addEventListener('popstate', showAddress);
addEventListener('contextmenu', (event) => event.preventDefault());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) pause();
});

resize();
sign.hidden = false;
message.textContent = 'Tap to start';
window.pellMell = {
  get run() { return run; },
  view,
};
