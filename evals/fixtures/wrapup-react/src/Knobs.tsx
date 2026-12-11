import { useEffect } from 'react';
import { mountKnobs } from 'knobs';
import { knobs } from './controls';

export function Knobs() {
  useEffect(() => mountKnobs(knobs, {
    name: 'signal',
    layout: 'hud',
    theme: 'plank',
    tabs: { changes: true, notes: true },
  }), []);
  return null;
}
