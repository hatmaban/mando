import { STRINGS, frequency, plainName } from './theory.js';
import { audio, pluck, setSession, keepAwake, store } from './audio.js';
import { detectPitch, centsBetween, median } from './pitch.js';
import { dial } from './draw.js';
import { $ } from './ui.js';

const IN_TUNE = 4; // cents
const NOTE_MS = 2300;
let a4 = store.get('a4', 440);
let mic = null;
let request = 0;
let recent = [];
let lastHeard = 0;
let on = false;     // the player wants the tuner running, even while a note is sounding
let relisten = 0;
let tone = null;

function showString(index) {
  [...$('strings').children].forEach((b, i) => b.classList.toggle('on', i === index));
}

function rest(text) {
  $('tuner').className = 'tuner';
  $('t-note').textContent = '–';
  $('t-cents').textContent = text;
  $('needle').style.transform = 'rotate(-65deg)';
  showString(-1);
}

function show(freq) {
  let index = 0;
  STRINGS.forEach((s, i) => {
    if (Math.abs(centsBetween(freq, frequency(s.midi, a4))) < Math.abs(centsBetween(freq, frequency(STRINGS[index].midi, a4)))) index = i;
  });
  const cents = centsBetween(freq, frequency(STRINGS[index].midi, a4));
  const off = Math.round(cents);
  const good = Math.abs(cents) <= IN_TUNE;
  $('tuner').className = `tuner live${good ? ' good' : ''}`;
  $('t-note').textContent = STRINGS[index].name;
  $('needle').style.transform = `rotate(${Math.max(-50, Math.min(50, cents)) * 1.3}deg)`;
  showString(index);
  if (good) $('t-cents').textContent = 'In tune';
  else if (Math.abs(cents) > 100) {
    const heard = plainName(Math.round(69 + 12 * Math.log2(freq / a4)));
    $('t-cents').textContent = `Hearing ${heard}: ${cents < 0 ? 'tighten' : 'loosen'} slowly`;
  } else $('t-cents').textContent = `${Math.abs(off)} cents ${cents < 0 ? 'flat, tighten' : 'sharp, loosen'}`;
}

function listen(analyser, rate) {
  const samples = new Float32Array(analyser.fftSize);
  let lastRun = 0;
  const mine = mic;
  const step = (now) => {
    if (mic !== mine) return;
    requestAnimationFrame(step);
    if (now - lastRun < 45) return;
    lastRun = now;
    analyser.getFloatTimeDomainData(samples);
    const found = detectPitch(samples, rate);
    if (found) {
      // A new string starts a fresh average.
      if (recent.length && Math.abs(centsBetween(found.freq, median(recent))) > 80) recent = recent.slice(-1);
      recent = [...recent.slice(-6), found.freq];
      lastHeard = now;
      if (recent.length >= 3) show(median(recent));
    } else if (lastHeard && now - lastHeard > 2500) {
      lastHeard = 0;
      recent = [];
      rest('Pluck one string at a time');
    }
  };
  requestAnimationFrame(step);
}

function releaseMic() {
  request++;
  mic?.stream.getTracks().forEach((t) => { t.onended = null; t.stop(); });
  mic?.source.disconnect();
  mic = null;
  recent = [];
  lastHeard = 0;
}

export function stopTuner() {
  on = false;
  clearTimeout(relisten);
  releaseMic();
  hush();
  setSession('playback');
  keepAwake('tuner', false);
  $('mic').textContent = 'Start tuner';
  $('mic').setAttribute('aria-pressed', 'false');
  rest('Pluck one string at a time');
}

async function openMic() {
  const mine = ++request;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('none');
    setSession('play-and-record');
    const ctx = await audio(); // inside the tap, or iOS keeps sound off
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    if (mine !== request) { stream.getTracks().forEach((t) => t.stop()); return; }
    await audio();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 4096;
    source.connect(analyser);
    mic = { stream, source };
    stream.getAudioTracks()[0].onended = stopTuner;
    listen(analyser, ctx.sampleRate);
    return true;
  } catch (err) {
    if (mine !== request) return;
    stopTuner();
    $('t-cents').textContent = err.name === 'NotFoundError' ? 'No microphone found' : 'No microphone access';
    $('t-hint').textContent = 'Allow the microphone for this page in Safari (tap the page menu beside the address, then website settings), or tap a string above and tune by ear.';
  }
}

export async function startTuner() {
  if (on) return;
  on = true;
  $('mic').textContent = 'Waiting for the microphone';
  if (!(await openMic()) || !on) return;
  $('mic').textContent = 'Stop tuner';
  $('mic').setAttribute('aria-pressed', 'true');
  keepAwake('tuner', true);
}

function hush() {
  try { tone?.stop(); } catch { /* already finished */ }
  tone = null;
}

// Plays a string's note. An iPhone turns sound down or off while the microphone is open,
// so the microphone is let go for the length of the note and then opened again.
async function hear(index) {
  clearTimeout(relisten);
  const micWasOpen = Boolean(mic);
  releaseMic();
  hush();
  setSession('playback');
  const ctx = await audio();
  tone = pluck(STRINGS[index].midi, { a4, plain: true, gain: 0.95, when: ctx.currentTime + (micWasOpen ? 0.2 : 0.02) });
  $('tuner').className = 'tuner';
  $('t-note').textContent = STRINGS[index].name;
  $('t-cents').textContent = on ? 'Listen, then pluck yours' : 'This is the note to match';
  $('needle').style.transform = 'rotate(0deg)';
  showString(index);
  if (on) relisten = setTimeout(openMic, NOTE_MS);
}

export function initTuner() {
  $('dial').innerHTML = dial();
  const label = () => {
    $('a4').textContent = `A ${a4}`;
    $('strings').innerHTML = STRINGS.map((s, i) => `<button data-i="${i}" aria-label="Hear ${s.name}">${s.name}<small>${frequency(s.midi, a4).toFixed(1)} Hz</small></button>`).join('');
  };
  label();
  const shift = (by) => { a4 = Math.max(430, Math.min(450, a4 + by)); store.set('a4', a4); label(); };
  $('a4-down').onclick = () => shift(-1);
  $('a4-up').onclick = () => shift(1);
  $('mic').onclick = () => (on ? stopTuner() : startTuner());
  $('strings').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) hear(Number(b.dataset.i));
  };
}
