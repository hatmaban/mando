import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/theory.js';
import { detectPitch, centsBetween } from '../js/pitch.js';
import { pluckSamples } from '../js/tone.js';

const names = (pc, key) => T.scaleTones(pc, key).map((t) => t.name).join(' ');
const pcsOf = (frets) => frets.map((f, i) => (T.STRINGS[i].midi + f) % 12);

test('scales are spelled the way printed music spells them', () => {
  assert.equal(names(7, 'major'), 'G A B C D E F♯');
  assert.equal(names(5, 'major'), 'F G A B♭ C D E');
  assert.equal(names(6, 'major'), 'F♯ G♯ A♯ B C♯ D♯ E♯');
  assert.equal(names(9, 'minor'), 'A B C D E F G');
  assert.equal(names(1, 'minor'), 'C♯ D♯ E F♯ G♯ A B');
  assert.equal(names(2, 'mixolydian'), 'D E F♯ G A B C');
  assert.equal(names(9, 'blues'), 'A C D E♭ E G');
  assert.equal(names(4, 'harmonicMinor'), 'E F♯ G A B C D♯');
});

test('every scale in every key has distinct notes and a playable run', () => {
  for (const key of Object.keys(T.SCALES)) for (let pc = 0; pc < 12; pc++) {
    const tones = T.scaleTones(pc, key);
    assert.equal(new Set(tones.map((t) => t.pc)).size, tones.length);
    assert.equal(new Set(tones.map((t) => t.name)).size, tones.length, `${key} ${pc}`);
    const allowed = tones.map((t) => t.pc);
    for (const midi of T.scaleRun(pc, key, 2)) {
      assert.ok(allowed.includes(midi % 12));
      const { fret } = T.placeNote(midi);
      assert.ok(fret >= 0 && fret <= 15);
    }
  }
});

test('familiar open chords come first', () => {
  const first = (pc, key) => T.chordVoicings(pc, key)[0].frets.join('');
  assert.equal(first(7, 'maj'), '0023');
  assert.equal(first(0, 'maj'), '0230');
  assert.equal(first(2, 'maj'), '2002');
  assert.equal(first(4, 'min'), '0220');
  assert.equal(first(9, 'min'), '2230');
  assert.equal(first(4, 'maj'), '1220');
  assert.equal(first(7, 'dom7'), '0021');
});

test('every voicing contains only chord notes and all the essential ones', () => {
  for (const key of Object.keys(T.CHORDS)) for (let pc = 0; pc < 12; pc++) {
    const tones = T.chordTones(pc, key);
    const shapes = T.chordVoicings(pc, key);
    assert.ok(shapes.length >= 2, `${T.chordName(pc, key)} has ${shapes.length}`);
    for (const { frets } of shapes) {
      const sounding = pcsOf(frets);
      assert.ok(sounding.every((p) => tones.some((t) => t.pc === p)), `${T.chordName(pc, key)} ${frets}`);
      for (const t of tones) {
        if (tones.length === 4 && t.degree === '5') continue;
        assert.ok(sounding.includes(t.pc), `${T.chordName(pc, key)} ${frets} lacks ${t.name}`);
      }
    }
  }
});

test('the tuner reads plucked strings within half a cent, sharp or flat', () => {
  for (const rate of [44100, 48000]) for (const s of T.STRINGS) for (const off of [-35, -8, 0, 5, 30]) {
    const target = T.frequency(s.midi);
    const tone = pluckSamples(target * 2 ** (off / 1200), rate);
    const got = detectPitch(tone.subarray(6000, 6000 + 4096), rate);
    assert.ok(got, `${s.name} not heard`);
    assert.ok(Math.abs(centsBetween(got.freq, target) - off) < 0.5, `${s.name} ${off} read ${centsBetween(got.freq, target)}`);
  }
});

test('the tuner ignores silence and noise', () => {
  assert.equal(detectPitch(new Float32Array(4096), 48000), null);
  let seed = 1;
  const noise = Float32Array.from({ length: 4096 }, () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.3);
  assert.equal(detectPitch(noise, 48000), null);
});
