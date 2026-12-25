import { STRINGS, SCALES, rootName, scaleTones, scaleRun, placeNote } from './theory.js';
import { audio, pluck, prepare, click, Clock, keepAwake, store } from './audio.js';
import { fretboard } from './draw.js';
import { $, choose, reveal, slider } from './ui.js';

const state = { root: 7, type: 'major', label: 'name', octaves: 1, bpm: 80, clickOnly: false, ...store.get('scales', {}) };
const COUNT_IN = 4;
let clock = null;

const save = () => store.set('scales', state);

function draw() {
  const tones = scaleTones(state.root, state.type);
  const dots = [];
  STRINGS.forEach((s, string) => {
    for (let fret = 0; fret <= 15; fret++) {
      const midi = s.midi + fret;
      const tone = tones.find((t) => t.pc === midi % 12);
      if (tone) dots.push({ string, fret, midi, root: tone.degree === '1', label: state.label === 'name' ? tone.name : tone.label });
    }
  });
  $('h-scales').textContent = `${rootName(state.root, SCALES[state.type].minor)} ${SCALES[state.type].name.toLowerCase()}`;
  $('s-notes').textContent = tones.map((t) => (state.label === 'name' ? t.name : t.label)).join(' ');
  $('s-board').innerHTML = fretboard(dots);
}

function roots() {
  const minor = SCALES[state.type].minor;
  $('s-root').innerHTML = Array.from({ length: 12 }, (_, pc) => `<button data-v="${pc}">${rootName(pc, minor)}</button>`).join('');
  choose($('s-root'), state.root, (v) => { state.root = Number(v); changed(); });
}

function changed() {
  save();
  stopScale();
  draw();
}

function light(midi) {
  $('s-board').querySelectorAll('.dot.on').forEach((d) => d.classList.remove('on'));
  if (midi == null) return;
  const { string, fret } = placeNote(midi);
  const dot = $('s-board').querySelector(`[data-pos="${string}-${fret}"]`);
  dot?.classList.add('on');
  const box = $('s-board');
  const x = fret === 0 ? 0 : 40 + (fret - 0.5) * 46;
  if (x < box.scrollLeft + 24 || x > box.scrollLeft + box.clientWidth - 30) box.scrollTo({ left: Math.max(0, x - box.clientWidth / 2), behavior: 'smooth' });
}

export function stopScale() {
  clock?.stop();
  clock = null;
  light(null);
  keepAwake('scale', false);
  $('s-play').textContent = 'Play the scale';
  $('s-play').setAttribute('aria-pressed', 'false');
}

async function play() {
  const run = scaleRun(state.root, state.type, state.octaves);
  const noteAt = (beat) => run[(beat - COUNT_IN) % run.length];
  clock = new Clock({
    bpm: state.bpm,
    onBeat: (beat, when) => {
      if (beat < COUNT_IN) return [click(when, beat === 0)];
      const sounds = [click(when, (beat - COUNT_IN) % run.length === 0)];
      if (!state.clickOnly) sounds.push(pluck(noteAt(beat), { when, gain: 0.5 }));
      return sounds;
    },
    onShow: (beat) => {
      if (beat < COUNT_IN) $('s-play').textContent = `Ready ${COUNT_IN - beat}`;
      else { $('s-play').textContent = 'Stop'; light(noteAt(beat)); }
    },
  });
  $('s-play').setAttribute('aria-pressed', 'true');
  keepAwake('scale', true);
  await audio();
  prepare(run);
  await clock?.start();
}

// Opens a particular scale, for the practice plan.
export function setScale({ root, type, octaves = 1 }) {
  Object.assign(state, { root, type, octaves });
  $('s-type').value = type;
  roots();
  choose($('s-oct'), octaves, pickOctaves);
  changed();
}

const pickOctaves = (v) => { state.octaves = Number(v); save(); stopScale(); };

export function initScales() {
  $('s-type').innerHTML = Object.entries(SCALES).map(([k, s]) => `<option value="${k}">${s.name}</option>`).join('');
  $('s-type').value = state.type;
  $('s-type').onchange = (e) => { state.type = e.target.value; roots(); reveal($('s-root')); changed(); };
  roots();
  choose($('s-label'), state.label, (v) => { state.label = v; save(); draw(); });
  choose($('s-oct'), state.octaves, pickOctaves);
  slider($('s-bpm'), $('s-bpm-out'), state.bpm, (v) => `${v} notes a minute`, (v) => { state.bpm = v; if (clock) clock.bpm = v; save(); });
  $('s-click').checked = state.clickOnly;
  $('s-click').onchange = (e) => { state.clickOnly = e.target.checked; save(); };
  $('s-play').onclick = () => (clock ? stopScale() : play());
  $('s-board').onclick = async (e) => {
    const dot = e.target.closest('.dot');
    if (!dot) return;
    await audio();
    pluck(Number(dot.dataset.midi));
    if (!clock) {
      $('s-board').querySelectorAll('.on').forEach((d) => d.classList.remove('on'));
      dot.classList.add('on');
      setTimeout(() => dot.classList.remove('on'), 500);
    }
  };
  draw();
}
