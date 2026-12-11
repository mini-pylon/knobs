// The controls file: the one place the schema is registered. Every read in
// the project is imported from here.
import { defineControls } from 'knobs';
import { bindReact } from 'knobs/react';
import values from '../knobs.values.json';

export const knobs = defineControls([
  // Variants and variables of the hero section.
  { name: 'hero', about: 'Hero layout and headline', controls: [
    { key: 'layout', type: 'select', value: 'split', options: ['split', 'centered'], about: 'Copy beside the card, or everything stacked and centered.' },
    { key: 'headlineScale', type: 'number', value: 1, min: 0.7, max: 1.6, step: 0.05, about: 'Multiplies the responsive headline size.' },
    { key: 'headlineWeight', type: 'number', value: 700, min: 300, max: 900, step: 100, about: 'Headline font weight.' },
    { key: 'gap', type: 'number', value: 40, min: 0, max: 96, step: 4, about: 'Space between the copy and the card, in px.' },
    { key: 'eyebrow', type: 'toggle', value: 1, about: 'Show the eyebrow line above the headline.' },
    { key: 'card', type: 'toggle', value: 1, about: 'Show the preview card.' },
  ]},
  // Colors that set the page's contrast.
  { name: 'color', about: 'Accent and contrast', controls: [
    { key: 'accent', type: 'color', value: '#e8c547', about: 'Eyebrow, tag, button and card highlights.' },
    { key: 'muted', type: 'color', value: '#93a0b4', about: 'Secondary text; lighter reads as higher contrast.' },
    { key: 'surface', type: 'color', value: '#141821', about: 'Preview card fill.' },
  ]},
  { name: 'cta', about: 'Call-to-action button', controls: [
    { key: 'style', type: 'select', value: 'solid', options: ['solid', 'outline'] },
    { key: 'radius', type: 'number', value: 10, min: 0, max: 28, step: 1, about: 'Corner radius, in px.' },
    { key: 'meta', type: 'toggle', value: 1, about: 'Show the reassurance line beside the button.' },
  ]},
  // How the preview card responds to hover. Pictured by src/knobs/hover.ts.
  { name: 'hover', about: 'How the preview card responds to hover', controls: [
    { key: 'lift', type: 'number', value: 6, min: 0, max: 16, step: 1, about: 'How far the card rises, in px.' },
    { key: 'scale', type: 'number', value: 1.02, min: 1, max: 1.2, step: 0.01, about: 'How much the card grows.' },
    { key: 'shadow', type: 'number', value: 60, min: 0, max: 80, step: 2, about: 'Hover shadow blur, in px.' },
    { key: 'duration', type: 'number', value: 220, min: 0, max: 800, step: 10, about: 'Transition time, in ms.' },
  ]},
  // Copy: each default is the text the page has today.
  { name: 'copy', about: 'Visible text', controls: [
    { key: 'eyebrow', type: 'text', value: 'Design engineering toolkit' },
    { key: 'headline', type: 'text', value: 'Ship interfaces you can actually tune' },
    { key: 'subhead', type: 'text', value: 'Adjust layout, copy, contrast, and interaction feel directly on the live page before committing.' },
    { key: 'cta', type: 'text', value: 'Start building' },
    { key: 'meta', type: 'text', value: 'Zero runtime overhead in production' },
  ]},
], values);

export const { control, onControl } = knobs;
export const useControl = bindReact(knobs);
