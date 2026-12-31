const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'forward', Space: 'poky' };

const distanceTo = ({ left, right, top, bottom }, x, y) =>
  Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));

export const createInput = (controls) => {
  const buttons = [...controls.querySelectorAll('[data-button]')];
  const holds = new Map();
  const held = { left: false, right: false, forward: false, poky: false };

  const refresh = () => {
    const names = new Set(holds.values());
    for (const button of buttons) {
      const name = button.dataset.button;
      held[name] = names.has(name);
      button.classList.toggle('held', held[name]);
    }
  };
  const hold = (id, name) => {
    holds.set(id, name);
    refresh();
  };
  const drop = (id) => {
    holds.delete(id);
    refresh();
  };
  const release = () => {
    holds.clear();
    refresh();
  };

  // Pick the nearest, so a thumb that drifts off a button keeps it.
  const buttonAt = ({ clientX, clientY }) => {
    const distances = buttons.map((button) => distanceTo(button.getBoundingClientRect(), clientX, clientY));
    return buttons[distances.indexOf(Math.min(...distances))].dataset.button;
  };

  controls.addEventListener('pointerdown', (event) => hold(event.pointerId, buttonAt(event)));
  addEventListener('pointermove', (event) => {
    if (holds.has(event.pointerId)) hold(event.pointerId, buttonAt(event));
  });
  addEventListener('pointerup', (event) => drop(event.pointerId));
  addEventListener('pointercancel', (event) => drop(event.pointerId));

  addEventListener('keydown', (event) => {
    if (KEYS[event.code] && !event.repeat) hold(event.code, KEYS[event.code]);
  });
  addEventListener('keyup', (event) => drop(event.code));

  return { held, release };
};
