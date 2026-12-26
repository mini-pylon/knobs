import { canvasVisual, curvePreview, defineControls, fit, mountKnobs, specimenPreview, swatchPreview, typePreview } from 'knobs';
import { bindReact } from 'knobs/react';
import plugin from 'knobs/vite';

export const knobs = defineControls([
  { name: 'hero', about: 'Homepage hero', controls: [
    { key: 'variant', type: 'select', value: 'split', options: ['split', 'full'] },
    { key: 'title', type: 'text', value: 'Words' },
    { key: 'overlay', type: 'number', value: 0.4, min: 0, max: 1, step: 0.01, unit: '%', presets: [0.2, 0.4, 0.8] },
    { key: 'badge', type: 'toggle', value: 1, labels: ['Off', 'On'] },
    { key: 'accent', type: 'color', value: '#e8c547' },
    { type: 'section', label: 'Tools' },
    { type: 'readout', label: 'Overlay', value: get => `${get('hero.overlay')}`, copy: true },
    { type: 'actions', buttons: [{ label: 'Reset', run: s => s.reset() }, { label: 'Copy', copy: s => String(s.control('hero.title')) }] },
  ] },
  { name: 'hidden', hidden: true, controls: [] },
], {});
export const { control, onControl } = knobs;
export const allValues: Record<string, string | number> = knobs.values();
export const useControl = bindReact(knobs);
export const read: string | number = control('hero.title');
export const stop: () => void = onControl('hero.title', value => { void value; });
export const unmount: () => void = mountKnobs(knobs, { name: 'x', status: () => 'ok', visuals: { hero: canvasVisual('x', () => () => {}) }, stats: () => ({ a: 1 }) });
export const unmountHud: () => void = mountKnobs(knobs, { name: 'x', layout: 'hud', theme: 'plank' });
export const unmountPlankLight: () => void = mountKnobs(knobs, { name: 'x', layout: 'drawer', theme: 'plank-light' });
export const unmountDial: () => void = mountKnobs(knobs, { name: 'x', layout: 'hud', theme: 'dial' });
export const unmountDialLight: () => void = mountKnobs(knobs, { name: 'x', layout: 'hud', theme: 'dial-light' });
export const unmountDialAuto: () => void = mountKnobs(knobs, { name: 'x', layout: 'hud', theme: 'dial-auto' });
export const unmountEdges: () => void = mountKnobs(knobs, { name: 'x', layout: 'drawer-right', theme: 'plank' });
export const unmountTop: () => void = mountKnobs(knobs, { name: 'x', layout: 'drawer-top' });
export const unmountLeft: () => void = mountKnobs(knobs, { name: 'x', layout: 'drawer-left' });
export const handle = mountKnobs(knobs, {
  name: 'x',
  layout: 'hud',
  theme: 'auto',
  anchor: 'bottom-right',
  defaultOpen: true,
  trigger: 'pill',
  shortcut: 'k',
  persist: 'session',
  urlSync: true,
  initialTab: 'changes',
  font: 'Inter, sans-serif',
  accent: '#00e58a',
  copy: true,
  footer: 'Drag header to move · ` to toggle',
  presets: { bold: { about: 'high contrast', values: { 'hero.overlay': 0.8 } } },
  previews: {
    hero: specimenPreview({ svg: () => '<svg/>', lockup: { label: 'Mark' } }),
    swatch: swatchPreview({ value: s => String(s.control('hero.accent')) }),
    curve: curvePreview({ bezier: () => [0.2, 0, 0, 1], duration: () => 250, onChange: () => {} }),
    type: typePreview({ text: s => String(s.control('hero.title')), size: 14 }),
  },
  tabs: { console: true, performance: false, changes: true, presets: true, settings: true, notes: true, debug: true },
});
handle.open();
handle.close();
handle.toggle();
handle.setTab('hero');
export const unmountFull: () => void = handle;
export const point: number = fit([0, 1, 0, 1], 10, 0, 10).x(0);
export const vitePlugin = plugin({ controls: 'controls.ts', origins: ['https://a.test'], valuesFile: 'proto/values.json' });

// @ts-expect-error a number control needs a range
defineControls([{ name: 'a', controls: [{ key: 'x', type: 'number', value: 1 }] }]);
// @ts-expect-error a select control needs options
defineControls([{ name: 'a', controls: [{ key: 'x', type: 'select', value: 'y' }] }]);
// @ts-expect-error mounting needs a name
mountKnobs(knobs, {});
// @ts-expect-error unknown layout
mountKnobs(knobs, { name: 'x', layout: 'sidebar' });
// @ts-expect-error unknown theme
mountKnobs(knobs, { name: 'x', theme: 'neon' });
// @ts-expect-error the plugin needs the controls path
plugin({});
