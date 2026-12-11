// The controls file: the one place the schema is registered. Every read in
// the project is imported from here.
import { defineControls } from 'knobs';
import values from '../knobs.values.json';

export const knobs = defineControls([
  { name: 'entrance', about: 'How the card eases in', controls: [
    { key: 'duration', type: 'number', value: 420, min: 100, max: 2000, step: 10, about: 'How long the move takes, in ms.' },
    { key: 'overshoot', type: 'number', value: 1.12, min: 0.5, max: 2.5, step: 0.01, about: 'The curve\'s first lift. Above 1 the card passes its resting place.' },
    { key: 'delay', type: 'number', value: 60, min: 0, max: 1000, step: 10, about: 'Wait before the move starts, in ms.' },
  ]},
  { name: 'light', about: 'The light on the stage canvas', controls: [
    { key: 'angle', type: 'number', value: 35, min: 0, max: 360, step: 1, about: 'Direction of the light, in degrees. 0 is right, and it runs counter-clockwise.' },
    { key: 'intensity', type: 'number', value: 0.72, min: 0, max: 1, step: 0.01, about: 'How bright the light is, as a fraction.' },
    { key: 'tint', type: 'color', value: '#66d9ef', about: 'Colour of the light.' },
  ]},
], values);

export const { control, onControl } = knobs;
