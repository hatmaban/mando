// Shared audio context, instrument sounds and the metronome clock.
import { frequency } from './theory.js';
import { pluckSamples } from './tone.js';
import { effects } from './effects.js';

let ctx = null;
const cache = new Map();

export function setSession(type) {
  // Lets sound play with the iPhone's ring switch set to silent.
  try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* older iOS */ }
}

setSession('playback');

export async function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  }
  if (ctx.state !== 'running') await ctx.resume();
  return ctx;
}

function pluckBuffer(midi, a4, pair) {
  const id = `${midi}|${a4}|${pair}`;
  if (!cache.has(id)) {
    const samples = pluckSamples(frequency(midi, a4), ctx.sampleRate, { pair });
    const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.getChannelData(0).set(samples);
    cache.set(id, buffer);
  }
  return cache.get(id);
}

// The chosen sound for scales and chords. Tuning notes always stay plain.
let bus = null;
let sound = 'natural';
export function setSound(id) {
  sound = id;
  bus?.output.disconnect();
  bus = null;
}
function effectBus() {
  if (!bus) {
    bus = (effects[sound] || effects.natural)(ctx);
    bus.output.connect(ctx.destination);
  }
  return bus;
}

// Works out the notes ahead of time so the first run through is smooth.
export function prepare(midis) {
  for (const m of new Set(midis)) pluckBuffer(m, 440, true);
}

// Call after audio() has resolved.
export function pluck(midi, { when = 0, gain = 0.6, a4 = 440, pair = true, plain = false } = {}) {
  const node = ctx.createBufferSource();
  const level = ctx.createGain();
  node.buffer = pluckBuffer(midi, a4, pair);
  level.gain.value = gain;
  const target = plain ? null : effectBus();
  node.connect(level).connect(target ? target.input : ctx.destination);
  node.start(when);
  if (target?.octave) {
    const low = ctx.createBufferSource();
    const lowLevel = ctx.createGain();
    low.buffer = pluckBuffer(midi - 12, a4, pair);
    lowLevel.gain.value = gain * 0.8;
    low.connect(lowLevel).connect(target.input);
    low.start(when);
    node.addEventListener('ended', () => { try { low.stop(); } catch { /* already finished */ } });
  }
  return node;
}

export function strum(midis, when = ctx.currentTime, gain = 0.4) {
  return midis.map((m, i) => pluck(m, { when: when + i * 0.022, gain }));
}

export function click(when, strong) {
  const osc = ctx.createOscillator();
  const level = ctx.createGain();
  osc.frequency.value = strong ? 1760 : 1175;
  level.gain.setValueAtTime(strong ? 0.3 : 0.17, when);
  level.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
  osc.connect(level).connect(ctx.destination);
  osc.start(when);
  osc.stop(when + 0.06);
  return osc;
}

// Three rising notes between parts of a session.
export function chime() {
  [79, 83, 86].forEach((m, i) => pluck(m, { when: ctx.currentTime + 0.05 + i * 0.13, gain: 0.5, plain: true }));
}

// Runs onBeat(beatIndex, audioTime) slightly early for sound, and onShow(beatIndex) on the beat for the screen.
export class Clock {
  constructor({ bpm, onBeat, onShow }) {
    Object.assign(this, { bpm, onBeat, onShow, timer: null, sounds: [], waiting: [] });
  }

  async start() {
    await audio();
    this.beat = 0;
    this.next = ctx.currentTime + 0.12;
    this.timer = setInterval(() => this.tick(), 25);
    this.tick();
  }

  tick() {
    // After the phone has been locked, carry on from now instead of rushing to catch up.
    if (this.next < ctx.currentTime - 0.2) this.next = ctx.currentTime + 0.05;
    while (this.timer && this.next < ctx.currentTime + 0.15) {
      const beat = this.beat++;
      const sounds = this.onBeat(beat, this.next) || [];
      this.sounds = [...this.sounds.slice(-24), ...sounds];
      const show = setTimeout(() => this.onShow(beat), Math.max(0, (this.next - ctx.currentTime) * 1000));
      this.waiting = [...this.waiting.slice(-8), show];
      this.next += 60 / this.bpm;
    }
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
    this.waiting.forEach(clearTimeout);
    this.sounds.forEach((s) => { try { s.stop(); } catch { /* already finished */ } });
    this.sounds = [];
  }
}

// Keeps the screen on while something is playing or listening.
let lock = null;
const reasons = new Set();
export async function keepAwake(reason, on) {
  if (on) reasons.add(reason); else reasons.delete(reason);
  try {
    if (reasons.size && !lock && document.visibilityState === 'visible') {
      lock = await navigator.wakeLock?.request('screen');
      lock?.addEventListener('release', () => { lock = null; });
    } else if (!reasons.size && lock) {
      await lock.release();
    }
  } catch { /* not available */ }
}
document.addEventListener('visibilitychange', () => reasons.size && keepAwake([...reasons][0], true));

export const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(`mandolin.${key}`)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(`mandolin.${key}`, JSON.stringify(value)); } catch { /* private mode */ }
  },
};
