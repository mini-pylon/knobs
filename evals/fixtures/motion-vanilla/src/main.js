import './styles.css';

const card = document.getElementById('motion-card');
const replay = document.getElementById('replay');
const readout = document.getElementById('readout');
const canvas = document.getElementById('light-canvas');
const ctx = canvas.getContext('2d');

const state = {
  duration: 420,
  overshoot: 1.12,
  delay: 60,
  angle: 35,
  intensity: 0.72,
  tint: '#66d9ef',
};

function drawLight() {
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0f131b';
  ctx.fillRect(0, 0, w, h);

  const rad = (state.angle * Math.PI) / 180;
  const lx = w / 2 + Math.cos(rad) * 76;
  const ly = h / 2 - Math.sin(rad) * 58;

  const grad = ctx.createRadialGradient(lx, ly, 4, w / 2, h / 2, 130);
  grad.addColorStop(0, state.tint);
  grad.addColorStop(1, 'rgba(15, 19, 27, 0)');
  ctx.globalAlpha = state.intensity;
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = state.tint;
  ctx.beginPath();
  ctx.arc(lx, ly, 6, 0, Math.PI * 2);
  ctx.fill();
}

function playEntrance() {
  card.style.transition = 'none';
  card.style.transform = 'translateY(28px) scale(0.94)';
  card.style.opacity = '0.25';
  void card.offsetWidth;
  card.style.transition = `transform ${state.duration}ms cubic-bezier(0.22, ${state.overshoot}, 0.36, 1) ${state.delay}ms, opacity ${state.duration}ms ease ${state.delay}ms`;
  card.style.transform = 'translateY(0px) scale(1)';
  card.style.opacity = '1';
  readout.textContent = `duration ${state.duration}ms · overshoot ${state.overshoot.toFixed(2)} · delay ${state.delay}ms`;
}

replay.addEventListener('click', playEntrance);
drawLight();
playEntrance();
