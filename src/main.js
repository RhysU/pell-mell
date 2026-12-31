import { BUILD } from './build.js';
import { createInput } from './input.js';
import { createRun, stepRun } from './logic/run.js';
import { createLoop } from './loop.js';
import { createView } from './view/view.js';

const PAW_MARGIN = 28;

const element = (id) => document.getElementById(id);
const canvas = element('game');
const curtain = element('curtain');
const paw = element('paw');
const pad = element('pad');
const rate = element('rate');

const query = new URLSearchParams(location.search);
const run = createRun({
  seed: Number(query.get('seed') ?? 1),
  shotCount: Number(query.get('shots') ?? 0),
});
const view = createView(canvas);
const input = createInput(element('controls'));

const poseOf = ({ puppy, shots }) => ({
  puppy: { ...puppy },
  shots: shots.map((shot) => ({ ...shot })),
});
let previous = poseOf(run.world);

const placePaw = (hint) => {
  paw.toggleAttribute('hidden', !hint);
  if (!hint) return;
  const middleX = innerWidth / 2;
  const middleY = pad.getBoundingClientRect().top / 2;
  const across = Math.sin(hint.angle);
  const down = -Math.cos(hint.angle);
  const reach = Math.min(
    (middleX - PAW_MARGIN) / Math.abs(across),
    (middleY - PAW_MARGIN) / Math.abs(down),
  );
  const x = middleX + across * reach;
  const y = middleY + down * reach;
  paw.style.transform = `translate(${x}px, ${y}px) rotate(${hint.angle}rad)`;
};

const step = () => {
  previous = poseOf(run.world);
  stepRun(run, input.held);
};
const draw = (alpha) => {
  view.draw(previous, run.world, alpha);
  placePaw(view.trailHint());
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
  if (!curtain.hidden) return;
  loop.stop();
  input.release();
  curtain.textContent = 'Tap to resume';
  curtain.hidden = false;
};

// Each thumb of a two-thumb tap lands here, so play only once.
const play = () => {
  if (curtain.hidden) return;
  curtain.hidden = true;
  input.release();
  loop.start();
  if (!history.state?.guard) history.pushState({ guard: true }, '');
  document.documentElement.requestFullscreen({ navigationUI: 'hide' });
};

// Ignore a click, since lifting a thumb held through a pause makes one here.
curtain.addEventListener('pointerup', play);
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

element('build').textContent = BUILD;
resize();
window.pellMell = { run, view };
