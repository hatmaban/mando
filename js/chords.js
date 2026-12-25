import { STRINGS, CHORDS, PROGRESSIONS, rootName, chordTones, chordName, chordVoicings } from './theory.js';
import { audio, strum, prepare, click, Clock, keepAwake, store } from './audio.js';
import { chordDiagram } from './draw.js';
import { $, choose, reveal, slider } from './ui.js';

const state = { root: 7, type: 'maj', mode: 'look', drillRoot: 7, prog: 0, bpm: 80, hear: true, ...store.get('chords', {}) };
let clock = null;
const save = () => store.set('chords', state);
const midis = (frets) => frets.map((f, i) => STRINGS[i].midi + f);

function diagram(root, type, frets) {
  const tones = chordTones(root, type);
  const at = midis(frets).map((m) => tones.find((t) => t.pc === m % 12));
  return chordDiagram(frets, at.map((t) => t.name), at.map((t) => t.degree === '1'));
}

function drawLook() {
  const minor = CHORDS[state.type].minor;
  $('c-root').innerHTML = Array.from({ length: 12 }, (_, pc) => `<button data-v="${pc}">${rootName(pc, minor)}</button>`).join('');
  choose($('c-root'), state.root, (v) => { state.root = Number(v); save(); drawShapes(); });
  drawShapes();
}

function drawShapes() {
  $('h-chords').textContent = state.mode === 'look' ? chordName(state.root, state.type) : 'Chord changes';
  $('c-shapes').innerHTML = chordVoicings(state.root, state.type).map((v) =>
    `<button data-frets="${v.frets}" aria-label="${chordName(state.root, state.type)}, frets ${v.frets.join(' ')}">${diagram(state.root, state.type, v.frets)}<span>${v.label} · ${v.frets.join('-')}</span></button>`).join('');
  $('c-shapes').scrollLeft = 0;
}

const steps = () => PROGRESSIONS[state.prog].steps.map(([up, type]) => {
  const root = (state.drillRoot + up) % 12;
  return { root, type, frets: chordVoicings(root, type)[0].frets };
});

function showStep(i) {
  const list = steps();
  const card = (s) => `<h2>${chordName(s.root, s.type)}</h2>${diagram(s.root, s.type, s.frets)}`;
  $('d-now').innerHTML = card(list[i % list.length]);
  $('d-next').innerHTML = card(list[(i + 1) % list.length]);
}

const beats = (n) => [...$('d-beats').children].forEach((el, i) => el.classList.toggle('on', i <= n));

export function stopDrill() {
  clock?.stop();
  clock = null;
  keepAwake('drill', false);
  $('d-play').textContent = 'Start';
  $('d-play').setAttribute('aria-pressed', 'false');
  beats(-1);
}

async function play() {
  const list = steps();
  clock = new Clock({
    bpm: state.bpm,
    onBeat: (beat, when) => {
      const sounds = [click(when, beat % 4 === 0)];
      if (beat >= 4 && state.hear && beat % 2 === 0) sounds.push(...strum(midis(list[(Math.floor(beat / 4) - 1) % list.length].frets), when, 0.3));
      return sounds;
    },
    onShow: (beat) => {
      beats(beat % 4);
      $('d-play').textContent = beat < 4 ? `Ready ${4 - beat}` : 'Stop';
      if (beat >= 4 && beat % 4 === 0) showStep(beat / 4 - 1);
    },
  });
  showStep(0);
  $('d-play').setAttribute('aria-pressed', 'true');
  keepAwake('drill', true);
  await audio();
  prepare(list.flatMap((s) => midis(s.frets)));
  await clock?.start();
}

function setMode(m) {
  state.mode = m;
  save();
  stopDrill();
  $('c-look').hidden = m !== 'look';
  $('c-drill').hidden = m !== 'drill';
  drawShapes();
  reveal($(m === 'look' ? 'c-root' : 'd-root'));
}

function drillChanged() { save(); stopDrill(); showStep(0); }
const pickKey = (v) => { state.drillRoot = Number(v); drillChanged(); };

// Opens a particular set of chord changes, for the practice plan.
export function setDrill({ root, prog }) {
  Object.assign(state, { drillRoot: root, prog });
  choose($('c-mode'), 'drill', setMode);
  setMode('drill');
  choose($('d-root'), root, pickKey);
  $('d-prog').value = prog;
  drillChanged();
}

export function initChords() {
  $('c-type').innerHTML = Object.entries(CHORDS).map(([k, c]) => `<button data-v="${k}">${c.name}</button>`).join('');
  choose($('c-type'), state.type, (v) => { state.type = v; save(); drawLook(); reveal($('c-root')); });
  drawLook();
  $('c-shapes').onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    await audio();
    strum(midis(b.dataset.frets.split(',').map(Number)));
  };

  choose($('c-mode'), state.mode, setMode);
  setMode(state.mode);

  $('d-root').innerHTML = Array.from({ length: 12 }, (_, pc) => `<button data-v="${pc}">${rootName(pc)}</button>`).join('');
  choose($('d-root'), state.drillRoot, pickKey);
  $('d-prog').innerHTML = PROGRESSIONS.map((p, i) => `<option value="${i}">${p.name}</option>`).join('');
  $('d-prog').value = state.prog;
  $('d-prog').onchange = (e) => { state.prog = Number(e.target.value); drillChanged(); };
  slider($('d-bpm'), $('d-bpm-out'), state.bpm, (v) => `${v} beats a minute`, (v) => { state.bpm = v; if (clock) clock.bpm = v; save(); });
  $('d-hear').checked = state.hear;
  $('d-hear').onchange = (e) => { state.hear = e.target.checked; save(); };
  $('d-play').onclick = () => (clock ? stopDrill() : play());
  showStep(0);
}
