import { defineControls } from 'knobs';
import { bindReact } from 'knobs/react';
import fileValues from '../knobs.values.json';

export const knobs = defineControls([
  {
    name: 'hero',
    about: 'Hero layout, copy, and accent',
    controls: [
      { key: 'variant', type: 'select', value: 'split', options: ['split', 'centered'], about: 'hero arrangement' },
      { key: 'headline', type: 'text', value: 'Ship interfaces you can actually tune', about: 'main headline' },
      { key: 'overlay', type: 'number', value: 0.4, min: 0, max: 1, step: 0.05, about: 'backdrop tint opacity' },
      { key: 'accent', type: 'color', value: '#e8c547', about: 'primary highlight' },
    ],
  },
], fileValues);

export const { control, onControl } = knobs;
export const useControl = bindReact(knobs);
