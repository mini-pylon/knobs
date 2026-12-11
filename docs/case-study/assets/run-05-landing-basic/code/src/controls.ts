// The controls file: the one place the schema is registered. Every read in
// the project is imported from here.
import { defineControls } from 'knobs';
import { bindReact } from 'knobs/react';
import values from '../knobs.values.json';

export const knobs = defineControls([
  { name: 'hero', about: 'Hero layout and copy', controls: [
    { key: 'layout', type: 'select', value: 'split', options: ['split', 'centered'], about: 'Copy beside the card, or stacked and centered.' },
    { key: 'headline', type: 'text', value: 'Ship interfaces you can actually tune' },
    { key: 'cta', type: 'text', value: 'Start building', about: 'Label of the main button.' },
  ]},
  { name: 'card', about: 'How the preview card responds to hover', controls: [
    { key: 'lift', type: 'number', value: 6, min: 0, max: 24, step: 1, about: 'How far the card rises, in px.' },
    { key: 'scale', type: 'number', value: 1.02, min: 1, max: 1.1, step: 0.005, about: 'How much the card grows.' },
    { key: 'shadow', type: 'number', value: 60, min: 0, max: 100, step: 2, about: 'Hover shadow blur, in px. Its drop follows at 0.4 px per px.' },
  ]},
  { name: 'theme', about: 'Page-wide color', controls: [
    { key: 'accent', type: 'color', value: '#e8c547', about: 'Eyebrow, button, tag, dot and bar.' },
  ]},
], values);

export const { control, onControl } = knobs;
export const useControl = bindReact(knobs);
