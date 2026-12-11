// Mounts knobs after hydration. Rendered once near the root.
import { useEffect } from 'react';
import { mountKnobs } from 'knobs';
import { knobs } from './controls';
import hover from './knobs/hover';

export function Knobs() {
  useEffect(() => mountKnobs(knobs, {
    name: 'Signal',
    layout: 'hud',
    theme: 'plank',
    anchor: 'bottom-right',
    trigger: 'pill',
    defaultOpen: true,
    tabs: { changes: true },
    visuals: { hover },
  }), []);
  return null;
}
