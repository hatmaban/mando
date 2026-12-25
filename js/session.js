// The guided session: a bar that stays on top, counts each part down and moves to the next.
import { audio, chime, keepAwake, store } from './audio.js';
import { $ } from './ui.js';

let live = null; // { day, blocks, index, left, spent, paused }
let last = 0;
let timer = 0;
let hooks = null;

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function draw() {
  $('session').hidden = !live;
  document.body.classList.toggle('in-session', Boolean(live));
  if (!live) return;
  const now = live.blocks[live.index];
  const next = live.blocks[live.index + 1];
  $('g-name').textContent = now.name;
  $('g-left').textContent = clock(Math.ceil(live.left));
  $('g-next').textContent = next ? 'Next' : 'Finish';
  $('g-next').setAttribute('aria-label', next ? `Next: ${next.name}` : 'Finish session');
  $('g-pause').textContent = live.paused ? 'Resume' : 'Pause';
  $('g-parts').innerHTML = live.blocks.map((b, i) => {
    const done = i < live.index ? 100 : i > live.index ? 0 : 100 - (live.left / (b.minutes * 60)) * 100;
    return `<i style="flex:${b.minutes}"><b style="width:${done}%"></b></i>`;
  }).join('');
}

const remember = () => store.set('session', live);

function tick() {
  const now = Date.now();
  if (!live.paused) {
    const passed = Math.min(2, (now - last) / 1000); // a locked phone doesn't count as practice
    live.left -= passed;
    live.spent += passed;
    if (live.left <= 0) { advance(true); if (!live) return; }
    remember();
    draw();
  }
  last = now;
}

function run() {
  clearInterval(timer);
  last = Date.now();
  timer = setInterval(tick, 500);
  keepAwake('session', true);
}

async function advance(timeUp) {
  if (timeUp) audio().then(chime).catch(() => {});
  live.index++;
  if (live.index >= live.blocks.length) { end(true); return; }
  live.left = live.blocks[live.index].minutes * 60;
  hooks.open(live.blocks[live.index]);
  draw();
}

function end(finished) {
  const done = live;
  clearInterval(timer);
  keepAwake('session', false);
  live = null;
  store.set('session', null);
  draw();
  hooks.finish({ day: done.day, minutes: Math.round(done.spent / 60), finished, planned: done.blocks.reduce((s, b) => s + b.minutes, 0) });
}

export async function startSession(day, blocks) {
  live = { day, blocks, index: 0, left: blocks[0].minutes * 60, spent: 0, paused: false };
  await audio();
  run();
  remember();
  draw();
  hooks.open(blocks[0]);
}

export function resumeSession() {
  live.paused = false;
  run();
  draw();
  hooks.open(live.blocks[live.index]);
}

export const session = () => live;

export function initSession(callbacks, today) {
  hooks = callbacks;
  const saved = store.get('session', null);
  if (saved && saved.day === today) { live = { ...saved, paused: true }; run(); keepAwake('session', false); }
  $('g-next').onclick = () => advance(false);
  $('g-pause').onclick = () => { live.paused = !live.paused; keepAwake('session', !live.paused); remember(); draw(); };
  $('g-end').onclick = () => end(false);
  draw();
}
