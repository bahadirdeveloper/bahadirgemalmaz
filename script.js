// Girişteki sahne: aynı parçalar altta dağınık, pencerenin içinde düzenli.
// JavaScript yoksa yalnızca düzenli hâl görünür.
const stage = document.getElementById('stage');
const order = document.getElementById('order');
const frame = document.getElementById('frame');
const grip = document.getElementById('grip');
const toggle = document.getElementById('toggle');
const small = matchMedia('(max-width: 760px)');

const chaos = order.cloneNode(true);
chaos.removeAttribute('id');
chaos.className = 'layer chaos';
stage.prepend(chaos);

// Pencerenin sol üst köşesi ve boyutu, sahnenin yüzdesi olarak
const home = () => (small.matches ? { x: 2, y: 2, w: 49.5, h: 74 } : { x: 26, y: 2.5, w: 48, h: 82 });
let win = home();

function draw({ x, y, w, h }) {
  stage.style.setProperty('--l', `${x}%`);
  stage.style.setProperty('--t', `${y}%`);
  stage.style.setProperty('--r', `${100 - x - w}%`);
  stage.style.setProperty('--b', `${100 - y - h}%`);
}

function moveTo(x, y) {
  win.x = Math.min(Math.max(x, 0), 100 - win.w);
  win.y = Math.min(Math.max(y, 0), 100 - win.h);
  draw(win);
}

toggle.addEventListener('click', () => {
  const full = stage.classList.toggle('full');
  toggle.textContent = full ? 'Yeniden dağıt' : 'Hepsini düzene sok';
  draw(full ? { x: 0, y: 0, w: 100, h: 100 } : win);
});

let start = null;
frame.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  start = { px: e.clientX, py: e.clientY, x: win.x, y: win.y };
  frame.setPointerCapture(e.pointerId);
  stage.classList.add('drag');
});
frame.addEventListener('pointermove', (e) => {
  if (!start) return;
  const box = stage.getBoundingClientRect();
  moveTo(
    start.x + ((e.clientX - start.px) / box.width) * 100,
    start.y + ((e.clientY - start.py) / box.height) * 100,
  );
});
const stop = () => {
  start = null;
  stage.classList.remove('drag');
};
frame.addEventListener('pointerup', stop);
frame.addEventListener('pointercancel', stop);

const STEPS = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] };
grip.addEventListener('keydown', (e) => {
  const step = STEPS[e.key];
  if (!step) return;
  e.preventDefault();
  moveTo(win.x + step[0], win.y + step[1]);
});

small.addEventListener('change', () => {
  win = home();
  if (!stage.classList.contains('full')) draw(win);
});

// Açılış: pencere ortadan büyüyerek açılır
stage.classList.add('drag');
draw({ x: win.x + win.w / 2, y: win.y + win.h / 2, w: 0, h: 0 });
stage.getBoundingClientRect();
frame.hidden = false;
toggle.hidden = false;
requestAnimationFrame(() => {
  stage.classList.remove('drag');
  draw(win);
});
