import { defineControls, mountKnobs } from '../src/index.js';
import { groups, previews, mark, fonts, points } from '../skills/knobs/recipes.js';

const layout = { name: 'layout', controls: [
  { key: 'order', type: 'select', value: 'Normal', options: ['Normal', 'Reverse'] },
  { key: 'width', type: 'number', value: 90, min: 74, max: 96, step: 1, unit: '%' },
] };
const store = defineControls([...groups, layout].map(group => ({
  ...group, controls: group.controls.map(c => ({ ...c, source: 'site/main.js' })),
})));
const { control } = store;
const defaults = store.values();
const presets = {
  Studio: { values: defaults },
  Press: { values: {
    ...defaults, 'type.face': 'Serif', 'type.size': 106, 'mark.folds': 3, 'mark.depth': 26,
    'mark.lines': 92, 'palette.paper': '#f9e8d6', 'palette.ink': '#bd3516', 'motion.duration': 1250,
  } },
  'After dark': { values: {
    ...defaults, 'type.face': 'Mono', 'type.size': 74, 'mark.folds': 7, 'mark.depth': 35,
    'mark.lines': 160, 'palette.paper': '#14171b', 'palette.ink': '#b7f675', 'motion.duration': 500,
  } },
};
const $ = selector => document.querySelector(selector);
const art = $('#art');
function replay() {
  art.getAnimations().forEach(animation => animation.cancel());
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  art.animate([{ transform: 'rotate(-65deg) scale(.8)' }, { transform: 'rotate(0) scale(1)' }], {
    easing: 'cubic-bezier(' + points(store).join(',') + ')', duration: Number(control('motion.duration')),
  });
}
function foreground(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(v => parseInt(v, 16));
  return r * .3 + g * .59 + b * .11 > 142 ? '#161713' : '#fff';
}
const buttons = [...document.querySelectorAll('[data-look]')];
function render() {
  const style = document.body.style;
  const paper = control('palette.paper');
  const ink = control('palette.ink');
  style.setProperty('--paper', paper);
  style.setProperty('--ink', ink);
  style.setProperty('--text', foreground(paper));
  style.setProperty('--button-ink', foreground(ink));
  style.setProperty('--scale', Number(control('type.size')) / 96);
  $('.sheet').style.width = control('layout.width') + '%';
  document.body.dataset.layout = control('layout.order');
  $('h1').textContent = control('type.headline');
  $('h1').style.fontFamily = fonts[control('type.face')];
  art.innerHTML = mark(store);
  $('#spec').textContent = control('mark.folds') + ' folds  /  ' + control('mark.lines') + ' lines';
  for (const button of buttons) {
    const values = presets[button.dataset.look].values;
    button.style.setProperty('--swatch', values['palette.ink']);
    button.setAttribute('aria-pressed', String(Object.entries(values).every(([key, value]) => control(key) === value)));
  }
}
let frame, animate = false;
store.subscribe((_, path) => {
  animate ||= path.startsWith('motion.');
  if (!frame) frame = requestAnimationFrame(() => {
    frame = null;
    render();
    if (animate) replay();
    animate = false;
  });
});
for (const button of buttons) button.onclick = () => store.batch(presets[button.dataset.look].values);
$('#replay').onclick = art.onclick = replay;
let timer;
$('#install').onclick = async () => {
  clearTimeout(timer);
  try {
    await navigator.clipboard.writeText($('code').textContent);
    $('#message').textContent = 'Install command copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('code'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    $('#message').textContent = 'Select and copy the command above';
  }
  timer = setTimeout(() => { $('#message').textContent = ''; }, 2200);
};
const panel = mountKnobs(store, {
  name: 'Knobs', layout: innerWidth <= 1000 ? 'drawer' : 'hud', theme: 'plank', anchor: 'bottom-right',
  persist: false, urlSync: true, initialTab: 'mark', previews, presets,
  tabs: { console: false, performance: false, presets: false, notes: true },
  onFocus: ({ open }) => {
    document.body.toggleAttribute('data-open', open);
    $('#open span').textContent = open ? 'Close controls' : 'Tune this page';
    $('#open').setAttribute('aria-expanded', String(open));
  },
});
$('#open').onclick = () => panel.toggle();
$('#notes').onclick = () => { panel.setTab('notes'); panel.open(); };
render();
