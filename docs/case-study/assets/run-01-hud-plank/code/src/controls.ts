// The controls file: the one place the schema is registered. Every read in
// the project is imported from here.
import { defineControls } from 'knobs';
import { bindReact } from 'knobs/react';
import values from '../knobs.values.json';

export const knobs = defineControls([
  { name: 'hero', about: 'Hero layout and accent', controls: [
    { key: 'layout', type: 'select', value: 'split', options: ['split', 'centered'], about: 'Copy beside the card, or stacked and centered.' },
    { key: 'columns', type: 'number', value: 1.15, min: 0.8, max: 1.6, step: 0.05, about: 'Copy column share of the split, in fr out of 2.' },
    { key: 'gap', type: 'number', value: 40, min: 0, max: 96, step: 4, about: 'Space between copy and card, in px.' },
    { key: 'accent', type: 'color', value: '#e8c547', about: 'Eyebrow, tag, button and card highlights.' },
  ]},
  { name: 'copy', about: 'Hero copy', controls: [
    { key: 'eyebrow', type: 'text', value: 'Design engineering toolkit' },
    { key: 'headline', type: 'text', value: 'Ship interfaces you can actually tune' },
    { key: 'subhead', type: 'text', value: 'Adjust layout, copy, contrast, and interaction feel directly on the live page before committing.' },
    { key: 'cta', type: 'text', value: 'Start building' },
    { key: 'meta', type: 'text', value: 'Zero runtime overhead in production' },
  ]},
  { name: 'hover', about: 'How the preview card responds to hover', controls: [
    { key: 'lift', type: 'number', value: 6, min: 0, max: 16, step: 1, about: 'How far the card rises, in px.' },
    { key: 'scale', type: 'number', value: 1.02, min: 1, max: 1.2, step: 0.01, about: 'How much the card grows.' },
    { key: 'shadow', type: 'number', value: 60, min: 0, max: 96, step: 2, about: 'Shadow blur, in px. The drop follows at 0.4x.' },
    { key: 'shadowAlpha', type: 'number', value: 0.45, min: 0, max: 1, step: 0.01, about: 'Shadow opacity.' },
    { key: 'duration', type: 'number', value: 220, min: 0, max: 600, step: 10, about: 'Transition time, in ms.' },
  ]},
], values);

export const { control, onControl } = knobs;
export const useControl = bindReact(knobs);
