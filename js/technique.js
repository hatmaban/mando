import { TECHNIQUES } from './plan.js';
import { click, Clock, keepAwake, store } from './audio.js';
import { $, slider } from './ui.js';

let id = 'alternate';
let clock = null;
let bpm = 70;
let paint = null;

export function stopTechnique() {
  clock?.stop();
  clock = null;
  keepAwake('technique', false);
  $('x-play').textContent = 'Start the beat';
  $('x-play').setAttribute('aria-pressed', 'false');
  $('x-strokes').querySelectorAll('.on').forEach((e) => e.classList.remove('on'));
}

export function setTechnique(next) {
  id = next;
  const t = TECHNIQUES[id];
  stopTechnique();
  bpm = store.get(`technique.${id}`, t.bpm);
  paint(bpm);
  $('h-technique').textContent = t.name;
  $('x-pick').value = id;
  $('x-steps').innerHTML = t.steps.map((s) => `<li>${s}</li>`).join('');
  $('x-strokes').innerHTML = t.strokes.map((s, i) => `<span class="${i % 2 ? '' : 'beat'}">${s}</span>`).join('');
}

async function play() {
  const cells = [...$('x-strokes').children];
  clock = new Clock({
    bpm: bpm * 2, // two strokes to a beat
    onBeat: (n, when) => (n % 2 ? [] : [click(when, n % 8 === 0)]),
    onShow: (n) => cells.forEach((c, i) => c.classList.toggle('on', i === n % 8)),
  });
  $('x-play').textContent = 'Stop';
  $('x-play').setAttribute('aria-pressed', 'true');
  keepAwake('technique', true);
  await clock.start();
}

export function initTechnique() {
  $('x-pick').innerHTML = Object.entries(TECHNIQUES).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join('');
  $('x-pick').onchange = (e) => setTechnique(e.target.value);
  paint = slider($('x-bpm'), $('x-bpm-out'), bpm, (v) => `${v} beats a minute`, (v) => {
    bpm = v;
    store.set(`technique.${id}`, v);
    if (clock) clock.bpm = v * 2;
  });
  $('x-play').onclick = () => (clock ? stopTechnique() : play());
  setTechnique(id);
}
