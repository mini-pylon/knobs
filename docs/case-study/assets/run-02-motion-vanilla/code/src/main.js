import './styles.css';
import { mountKnobs } from 'knobs';
import { knobs, control, onControl } from './controls.js';
import { cssBezier, entranceBezier } from './entrance.js';
import { drawLight } from './light.js';
import entrancePicture from './knobs/entrance.js';
import lightPicture from './knobs/light.js';

const card = document.getElementById('motion-card');
const replay = document.getElementById('replay');
const readout = document.getElementById('readout');
const canvas = document.getElementById('light-canvas');
const ctx = canvas.getContext('2d');

function readEntrance() {
  return {
    duration: Number(control('entrance.duration')),
    overshoot: Number(control('entrance.overshoot')),
    delay: Number(control('entrance.delay')),
  };
}

function paintLight() {
  drawLight(ctx, canvas.width, canvas.height);
}

function showReadout() {
  const { duration, overshoot, delay } = readEntrance();
  readout.textContent = `duration ${duration}ms · overshoot ${overshoot.toFixed(2)} · delay ${delay}ms`;
}

function playEntrance() {
  const { duration, overshoot, delay } = readEntrance();
  card.style.transition = 'none';
  card.style.transform = 'translateY(28px) scale(0.94)';
  card.style.opacity = '0.25';
  void card.offsetWidth;
  card.style.transition = `transform ${duration}ms ${cssBezier(entranceBezier(overshoot))} ${delay}ms, opacity ${duration}ms ease ${delay}ms`;
  card.style.transform = 'translateY(0px) scale(1)';
  card.style.opacity = '1';
  showReadout();
}

// A drag sends many values. The readout follows each one, and the card
// replays once the drag rests, so it is not held at its starting pose.
let replayTimer;
function entranceChanged() {
  showReadout();
  clearTimeout(replayTimer);
  replayTimer = setTimeout(playEntrance, 150);
}

for (const key of ['duration', 'overshoot', 'delay']) onControl(`entrance.${key}`, entranceChanged);
for (const key of ['angle', 'intensity', 'tint']) onControl(`light.${key}`, paintLight);

replay.addEventListener('click', playEntrance);
paintLight();
playEntrance();

// The drawer mounts after load, never at module top level.
function mountDrawer() {
  mountKnobs(knobs, {
    name: 'eval-motion-vanilla',
    visuals: { entrance: entrancePicture(), light: lightPicture() },
  });
}
if (document.readyState === 'complete') mountDrawer();
else window.addEventListener('load', mountDrawer, { once: true });
