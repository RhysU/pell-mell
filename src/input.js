const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'forward', Space: 'poky' };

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

  // Pick by column, so a thumb that drifts up or down keeps its button.
  const buttonAt = (x) =>
    (buttons.find((button) => x < button.getBoundingClientRect().right) ?? buttons.at(-1)).dataset.button;

  controls.addEventListener('pointerdown', (event) => hold(event.pointerId, buttonAt(event.clientX)));
  addEventListener('pointermove', (event) => {
    if (holds.has(event.pointerId)) hold(event.pointerId, buttonAt(event.clientX));
  });
  addEventListener('pointerup', (event) => drop(event.pointerId));
  addEventListener('pointercancel', (event) => drop(event.pointerId));

  addEventListener('keydown', (event) => {
    if (KEYS[event.code] && !event.repeat) hold(event.code, KEYS[event.code]);
  });
  addEventListener('keyup', (event) => drop(event.code));

  return { held, release };
};
