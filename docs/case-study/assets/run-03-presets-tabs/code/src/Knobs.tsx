// Mounts knobs after hydration. Rendered once, beside <App /> in main.tsx.
import { useEffect } from 'react';
import { mountKnobs } from 'knobs';
import type { Preset } from 'knobs';
import { knobs } from './controls';
import { hoverVisual } from './knobs/hover';

// Each preset names every look control (hero, color, cta, hover), so flipping
// from one to another leaves nothing of the last behind. Copy is left out, so
// edited text survives a preset change.
const presets: Record<string, Preset> = {
  Bold: {
    about: 'Heavy oversized headline, hot accent, punchy hover',
    values: {
      'hero.layout': 'split',
      'hero.headlineScale': 1.25,
      'hero.headlineWeight': 900,
      'hero.gap': 56,
      'hero.eyebrow': 1,
      'hero.card': 1,
      'color.accent': '#ff5a36',
      'color.muted': '#c3cedd',
      'color.surface': '#1a2030',
      'cta.style': 'solid',
      'cta.radius': 6,
      'cta.meta': 1,
      'hover.lift': 12,
      'hover.scale': 1.05,
      'hover.shadow': 80,
      'hover.duration': 160,
    },
  },
  Minimal: {
    about: 'Lighter and smaller, monochrome, outline button, calm hover',
    values: {
      'hero.layout': 'split',
      'hero.headlineScale': 0.85,
      'hero.headlineWeight': 500,
      'hero.gap': 40,
      'hero.eyebrow': 0,
      'hero.card': 1,
      'color.accent': '#eef2f7',
      'color.muted': '#7d899c',
      'color.surface': '#10131a',
      'cta.style': 'outline',
      'cta.radius': 28,
      'cta.meta': 0,
      'hover.lift': 2,
      'hover.scale': 1,
      'hover.shadow': 32,
      'hover.duration': 320,
    },
  },
  Centered: {
    about: 'Single centered column with the card below, pill button',
    values: {
      'hero.layout': 'centered',
      'hero.headlineScale': 1.1,
      'hero.headlineWeight': 700,
      'hero.gap': 48,
      'hero.eyebrow': 1,
      'hero.card': 1,
      'color.accent': '#e8c547',
      'color.muted': '#93a0b4',
      'color.surface': '#141821',
      'cta.style': 'solid',
      'cta.radius': 28,
      'cta.meta': 1,
      'hover.lift': 6,
      'hover.scale': 1.02,
      'hover.shadow': 60,
      'hover.duration': 220,
    },
  },
};

export function Knobs() {
  useEffect(() => mountKnobs(knobs, {
    name: 'signal-landing',
    theme: 'plank',
    // Changed values ride in ?knobs=..., so a tuned page is a shareable link.
    urlSync: true,
    presets,
    tabs: { changes: true, presets: true, notes: true, settings: true },
    visuals: { hover: hoverVisual },
  }), []);
  return null;
}
