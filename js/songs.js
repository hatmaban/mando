/* global SignalsmithStretch */
import { audio, keepAwake, store } from './audio.js';
import { addSong, listSongs, getSong, removeSong } from './library.js';
import { $, choose, slider } from './ui.js';

SignalsmithStretch.moduleUrl = new URL('../vendor/SignalsmithStretch.js', import.meta.url).href;

let node = null;      // the time-stretching player
let latency = 0;
let song = null;      // { id, name, length, peaks }
let opening = 0;
let playing = false;
let position = 0;
let settings = null;  // { speed, semi, a, b }
let setSpeed = null;

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const looping = () => settings.a != null && settings.b != null;
const save = () => song && store.set(`song.${song.id}`, settings);
const status = (text) => { $('p-status').textContent = text; };

async function player() {
  const ctx = await audio();
  if (!node) {
    node = await SignalsmithStretch(ctx);
    node.connect(ctx.destination);
    latency = await node.latency();
    await node.setUpdateInterval(0.04, (t) => {
      if (!playing) return;
      position = Math.max(0, t - latency);
      if (looping() && position < settings.a) position = settings.a;
      if (position >= song.length) { pause(); position = 0; }
    });
  }
  return node;
}

function send() {
  if (!node || !song) return;
  node.schedule({
    active: playing,
    input: position,
    rate: settings.speed / 100,
    semitones: settings.semi,
    loopStart: looping() ? settings.a : 0,
    loopEnd: looping() ? settings.b : 0,
  });
}

function frame() {
  if (!playing) return;
  draw();
  requestAnimationFrame(frame);
}

async function play() {
  await audio();
  if (!song || playing) return;
  if (looping() && (position < settings.a || position >= settings.b)) position = settings.a;
  playing = true;
  send();
  keepAwake('song', true);
  $('p-play').classList.add('playing');
  $('p-play').setAttribute('aria-label', 'Pause');
  frame();
}

function pause() {
  playing = false;
  send();
  keepAwake('song', false);
  $('p-play').classList.remove('playing');
  $('p-play').setAttribute('aria-label', 'Play');
  draw();
}

function seek(to) {
  let t = Math.max(0, Math.min(song.length - 0.1, to));
  if (looping()) t = Math.max(settings.a, Math.min(settings.b - 0.05, t));
  position = t;
  if (playing) send();
  draw();
}

function draw() {
  if (!song) return;
  const canvas = $('p-wave');
  const ratio = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w) return;
  if (canvas.width !== Math.round(w * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
  const g = canvas.getContext('2d');
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.clearRect(0, 0, w, h);
  const x = (t) => (t / song.length) * w;
  if (settings.a != null) {
    const right = settings.b != null ? x(settings.b) : x(settings.a) + 2;
    g.fillStyle = '#eda63f38';
    g.fillRect(x(settings.a), 0, right - x(settings.a), h);
    g.fillStyle = '#eda63f';
    g.fillRect(x(settings.a) - 1, 0, 2, h);
    if (settings.b != null) g.fillRect(right - 1, 0, 2, h);
  }
  const bars = Math.floor(w / 4);
  for (let i = 0; i < bars; i++) {
    const from = Math.floor((i / bars) * song.peaks.length);
    const to = Math.max(from + 1, Math.floor(((i + 1) / bars) * song.peaks.length));
    let peak = 0;
    for (let k = from; k < to; k++) peak = Math.max(peak, song.peaks[k]);
    const size = Math.max(2, peak * (h - 14));
    g.fillStyle = i * 4 < x(position) ? '#f6eee3' : '#75655a';
    g.fillRect(i * 4, (h - size) / 2, 2.4, size);
  }
  g.fillStyle = '#f6eee3';
  g.fillRect(x(position) - 1, 0, 2, h);
  $('p-now').textContent = clock(position);
  canvas.setAttribute('aria-valuenow', Math.round(position));
  canvas.setAttribute('aria-valuetext', clock(position));
}

function showSettings() {
  setSpeed(settings.speed);
  choose($('p-quick'), settings.speed, (v) => changeSpeed(Number(v)));
  $('p-semi').textContent = settings.semi === 0 ? 'Original' : `${settings.semi > 0 ? '+' : '−'}${Math.abs(settings.semi)}`;
  $('p-loop').textContent = looping() ? `Loop ${clock(settings.a)} to ${clock(settings.b)}` : settings.a != null ? 'Now set the end' : '';
  $('p-a').classList.toggle('on', settings.a != null);
  $('p-b').classList.toggle('on', settings.b != null);
  $('p-clear').disabled = settings.a == null;
  draw();
}

function apply() { save(); if (playing) send(); showSettings(); }
function changeSpeed(v) { settings.speed = v; apply(); }

function mark(which) {
  if (which === 'a') {
    settings.a = Math.min(position, song.length - 0.3);
    if (settings.b != null && settings.b < settings.a + 0.3) settings.b = null;
  } else {
    settings.a ??= 0;
    if (position < settings.a + 0.3) return;
    settings.b = position;
    if (playing) position = settings.a;
  }
  apply();
}

function peaksOf(channels) {
  const count = 1200;
  const size = Math.max(1, Math.floor(channels[0].length / count));
  const peaks = new Float32Array(count);
  let top = 0;
  for (let i = 0; i < count; i++) {
    for (let k = i * size; k < (i + 1) * size; k += 4) peaks[i] = Math.max(peaks[i], Math.abs(channels[0][k] || 0));
    top = Math.max(top, peaks[i]);
  }
  return peaks.map((p) => p / (top || 1));
}

async function openSong(id, isNew = false) {
  const mine = ++opening;
  status('Opening the song');
  try {
    await player();
    const saved = await getSong(id);
    let decoded;
    try { decoded = await node.context.decodeAudioData(saved.data.slice(0)); } catch { throw new Error('format'); }
    if (mine !== opening) return false;
    const channels = [];
    for (let c = 0; c < Math.min(2, decoded.numberOfChannels); c++) channels.push(decoded.getChannelData(c).slice());
    const peaks = peaksOf(channels);
    await node.dropBuffers();
    await node.addBuffers(channels, channels.map((c) => c.buffer));
    if (mine !== opening) return false;
    song = { id, name: saved.name, length: decoded.duration, peaks };
    settings = { speed: 100, semi: 0, a: null, b: null, ...store.get(`song.${id}`, {}) };
    position = settings.a ?? 0;
    $('h-songs').textContent = saved.name;
    $('p-end').textContent = clock(song.length);
    $('p-wave').setAttribute('aria-valuemax', Math.round(song.length));
    $('p-list').hidden = true;
    $('p-player').hidden = false;
    scrollTo(0, 0);
    status('');
    showSettings();
    return true;
  } catch (err) {
    if (mine !== opening) return false;
    if (isNew && err.message === 'format') { await removeSong(id); await list(); }
    status(err.message === 'format'
      ? 'This file couldn’t be opened. It may be copy-protected or not an audio file.'
      : 'The song player couldn’t start in this browser. Updating iOS may fix it.');
    return false;
  }
}

async function list() {
  const ul = $('p-songs');
  const songs = await listSongs();
  ul.replaceChildren(...songs.map(({ id, name }) => {
    const li = document.createElement('li');
    const open = document.createElement('button');
    open.textContent = name;
    open.onclick = () => openSong(id);
    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${name}`);
    remove.onclick = async () => {
      if (remove.dataset.sure) { await removeSong(id); list(); return; }
      remove.dataset.sure = '1';
      remove.textContent = 'Tap again';
      setTimeout(() => { delete remove.dataset.sure; remove.textContent = 'Remove'; }, 2500);
    };
    li.append(open, remove);
    return li;
  }));
}

export function stopSong() { if (playing) pause(); }

export function initSongs() {
  setSpeed = slider($('p-speed'), $('p-speed-out'), 100, (v) => `${v}%`, changeSpeed);
  $('p-file').onchange = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    status('Adding');
    let kept = true;
    try {
      for (const f of files) kept = (await addSong(f)) && kept;
      await list();
      if (files.length === 1) await openSong(`${files[0].name}|${files[0].size}`, true);
      else status('');
      if (!kept) status('There wasn’t room to save this song, so it will be gone when you close the page.');
    } catch {
      status('That file couldn’t be read. Try saving it to the Files app first.');
    }
  };
  $('p-back').onclick = () => {
    stopSong();
    song = null;
    $('h-songs').textContent = 'Songs';
    $('p-player').hidden = true;
    $('p-list').hidden = false;
  };
  $('p-play').onclick = () => (playing ? pause() : play());
  $('p-rew').onclick = () => seek(position - 5);
  $('p-fwd').onclick = () => seek(position + 5);
  $('p-a').onclick = () => mark('a');
  $('p-b').onclick = () => mark('b');
  $('p-clear').onclick = () => { settings.a = settings.b = null; apply(); };
  $('p-down').onclick = () => { settings.semi = Math.max(-12, settings.semi - 1); apply(); };
  $('p-up').onclick = () => { settings.semi = Math.min(12, settings.semi + 1); apply(); };
  const wave = $('p-wave');
  const drag = (e) => { const r = wave.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * song.length); };
  wave.onpointerdown = (e) => { wave.setPointerCapture(e.pointerId); drag(e); };
  wave.onpointermove = (e) => { if (wave.hasPointerCapture(e.pointerId)) drag(e); };
  wave.onkeydown = (e) => {
    const by = { ArrowLeft: -2, ArrowRight: 2 }[e.key];
    if (by) { e.preventDefault(); seek(position + by); }
  };
  wave.setAttribute('aria-valuemin', 0);
  window.addEventListener('resize', draw);
  list();
}

// Used by the browser tests.
export const songState = () => ({ playing, position, length: song?.length, settings, node });
