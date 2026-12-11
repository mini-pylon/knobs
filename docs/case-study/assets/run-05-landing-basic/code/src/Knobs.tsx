// Mounts knobs after the first render. Rendered once, beside <App /> in main.tsx.
import { useEffect } from 'react';
import { mountKnobs } from 'knobs';
import { knobs } from './controls';
import { cardPicture } from './knobs/card';

export function Knobs() {
  useEffect(() => mountKnobs(knobs, {
    name: 'Signal',
    visuals: { card: cardPicture },
  }), []);
  return null;
}
