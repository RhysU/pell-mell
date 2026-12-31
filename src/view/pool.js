import { Group } from 'three';

// Keep one reusable figure per item, and hide the spare ones.
export const createPool = (createFigure) => {
  const object = new Group();
  const figures = [];

  const show = (items, pose) => {
    while (figures.length < items.length) {
      const figure = createFigure();
      figures.push(figure);
      object.add(figure.object);
    }
    figures.forEach((figure, i) => {
      figure.object.visible = i < items.length;
      if (i < items.length) pose(figure, items[i]);
    });
  };

  return { object, show };
};
