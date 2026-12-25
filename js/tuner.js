import { STRINGS, frequency, plainName } from './theory.js';
import { audio, pluck, setSession, keepAwake, store } from './audio.js';
import { detectPitch, centsBetween, median } from './pitch.js';
import { dial } from './draw.js';
import { $ } from './ui.js';

const IN_TUNE = 4; // cents
let a4 = store.get('a4', 440);
let mic = null;
let request = 0;
let recent = [];
let lastHeard = 0;
let deafUntil = 0; // don't let the tuner listen to its own reference tone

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
  const step = (now) => {
    if (!mic) return;
    requestAnimationFrame(step);
    if (now - lastRun < 45) return;
    lastRun = now;
    if (now < deafUntil) return;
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

export function stopTuner() {
  request++;
  mic?.stream.getTracks().forEach((t) => t.stop());
  mic?.source.disconnect();
  mic = null;
  recent = [];
  setSession('playback');
  keepAwake('tuner', false);
  $('mic').textContent = 'Start tuner';
  $('mic').setAttribute('aria-pressed', 'false');
  rest('Pluck one string at a time');
}

async function startTuner() {
  const mine = ++request;
  $('mic').textContent = 'Waiting for the microphone';
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('none');
    setSession('play-and-record');
    const ctx = await audio(); // inside the tap, or iOS keeps sound off
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    if (mine !== request) { stream.getTracks().forEach((t) => t.stop()); return; }
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 4096;
    source.connect(analyser);
    mic = { stream, source };
    stream.getAudioTracks()[0].onended = stopTuner;
    $('mic').textContent = 'Stop tuner';
    $('mic').setAttribute('aria-pressed', 'true');
    keepAwake('tuner', true);
    listen(analyser, ctx.sampleRate);
  } catch (err) {
    if (mine !== request) return;
    stopTuner();
    $('t-cents').textContent = err.name === 'NotFoundError' ? 'No microphone found' : 'No microphone access';
    $('t-hint').textContent = 'Allow the microphone for this page in Safari (tap the page menu beside the address, then website settings), or tap a string above and tune by ear.';
  }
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
  $('mic').onclick = () => (mic ? stopTuner() : startTuner());
  $('strings').onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    await audio();
    deafUntil = performance.now() + 2600;
    recent = [];
    pluck(STRINGS[b.dataset.i].midi, { a4, pair: false, gain: 0.9 });
    showString(Number(b.dataset.i));
  };
}
