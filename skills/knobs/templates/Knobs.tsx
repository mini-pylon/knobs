// Mounts knobs after hydration. Render <Knobs /> once near the root.
// Without React, call mountKnobs(knobs, { name }) after the page loads.
// See options.md for layout, theme, trigger, presets, tabs, persist and urlSync.
import { useEffect } from 'react';
import { mountKnobs } from 'knobs';
import { knobs } from './controls';

export function Knobs() {
  useEffect(() => mountKnobs(knobs, {
    name: 'PROJECT',
    // layout: 'hud',          // 'drawer' | 'drawer-top' | 'drawer-left' | 'drawer-right' | 'hud'
    // theme: 'plank',         // 'terminal' | 'plank' | 'plank-light' | 'auto' | 'dial' | 'dial-light' | 'dial-auto'
    // trigger: 'pill',        // true | 'pill' | 'corner'
    // tabs: { changes: true, settings: true },
  }), []);
  return null;
}
