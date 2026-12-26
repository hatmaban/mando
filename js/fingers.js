import { STRINGS } from './theory.js';
import { EXERCISES } from './exercises.js';
import { audio, pluck, prepare, click, Clock, keepAwake, store } from './audio.js';
import { fretboard, lightDot, scrollToFret } from './draw.js';
import { $, slider } from './ui.js';

const COUNT_IN = 4;
let id = 'walk';
let clock = null;
let bpm = 60;
let clickOnly = store.get('fingers.clickOnly', false);
let paint = null;
const midi = (n) => STRINGS[n.string].midi + n.fret;

export function stopFingers() {
  clock?.stop();
  clock = null;
  lightDot($('f-board'), null);
  keepAwake('fingers', false);
  $('f-play').textContent = 'Play the exercise';
  $('f-play').setAttribute('aria-pressed', 'false');
}

function draw() {
  const seen = new Map(EXERCISES[id].notes.map((n) => [`${n.string}-${n.fret}`, n]));
  $('f-board').innerHTML = fretboard([...seen.values()].map((n) => ({ ...n, midi: midi(n), root: true, label: n.finger })));
  scrollToFret($('f-board'), Math.min(...EXERCISES[id].notes.map((n) => n.fret)) - 1);
}

export function setExercise(next) {
  stopFingers();
  id = next;
  const e = EXERCISES[id];
  bpm = store.get(`fingers.${id}`, e.bpm);
  paint(bpm);
  $('h-fingers').textContent = e.name;
  $('f-pick').value = id;
  $('f-steps').innerHTML = e.steps.map((s) => `<li>${s}</li>`).join('');
  draw();
}

async function play() {
  const { notes } = EXERCISES[id];
  const at = (beat) => notes[(beat - COUNT_IN) % notes.length];
  clock = new Clock({
    bpm,
    onBeat: (beat, when) => {
      const sounds = [click(when, beat % 4 === 0)];
      if (beat >= COUNT_IN && !clickOnly) sounds.push(pluck(midi(at(beat)), { when, gain: 0.5 }));
      return sounds;
    },
    onShow: (beat) => {
      if (beat < COUNT_IN) $('f-play').textContent = `Ready ${COUNT_IN - beat}`;
      else { $('f-play').textContent = 'Stop'; lightDot($('f-board'), at(beat)); }
    },
  });
  $('f-play').setAttribute('aria-pressed', 'true');
  keepAwake('fingers', true);
  await audio();
  prepare(notes.map(midi));
  await clock?.start();
}

export function initFingers() {
  $('f-pick').innerHTML = Object.entries(EXERCISES).map(([k, e]) => `<option value="${k}">${e.name}</option>`).join('');
  $('f-pick').onchange = (e) => setExercise(e.target.value);
  paint = slider($('f-bpm'), $('f-bpm-out'), bpm, (v) => `${v} notes a minute`, (v) => {
    bpm = v;
    store.set(`fingers.${id}`, v);
    if (clock) clock.bpm = v;
  });
  $('f-click').checked = clickOnly;
  $('f-click').onchange = (e) => { clickOnly = e.target.checked; store.set('fingers.clickOnly', clickOnly); };
  $('f-play').onclick = () => (clock ? stopFingers() : play());
  $('f-board').onclick = async (e) => {
    const dot = e.target.closest('.dot');
    if (!dot) return;
    await audio();
    pluck(Number(dot.dataset.midi));
  };
  setExercise(id);
}
