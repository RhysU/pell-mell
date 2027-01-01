// Pair a slider with a mute button that slides it to nothing and back.
export const createVolume = (row, level, { set, preview }) => {
  const button = row.querySelector('button');
  const slider = row.querySelector('input');
  let loud = level || Number(slider.max);

  const show = (value) => {
    slider.value = value;
    slider.style.setProperty('--share', `${value}%`);
    row.classList.toggle('muted', value === 0);
    // Square the share, since ears hear ratios.
    set((value / slider.max) ** 2);
  };

  slider.addEventListener('input', () => {
    const value = Number(slider.value);
    if (value > 0) loud = value;
    show(value);
  });
  // Wait for the thumb to lift, since a browser allows no sound sooner.
  slider.addEventListener('change', preview);
  button.addEventListener('click', () => {
    show(Number(slider.value) > 0 ? 0 : loud);
    preview();
  });
  show(level);

  return { get level() { return Number(slider.value); } };
};
