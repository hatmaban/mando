// Notes, scales and chords for a mandolin tuned G3 D4 A4 E5.
export const STRINGS = [
  { name: 'G', midi: 55 },
  { name: 'D', midi: 62 },
  { name: 'A', midi: 69 },
  { name: 'E', midi: 76 },
];

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const MAJOR_ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const MINOR_ROOTS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];

// Degrees are written against the major scale: 'b3' is a semitone below the major third.
export const SCALES = {
  major: { name: 'Major', degrees: '1 2 3 4 5 6 7' },
  minor: { name: 'Natural minor', degrees: '1 2 b3 4 5 b6 b7', minor: true },
  majorPent: { name: 'Major pentatonic', degrees: '1 2 3 5 6' },
  minorPent: { name: 'Minor pentatonic', degrees: '1 b3 4 5 b7', minor: true },
  blues: { name: 'Blues', degrees: '1 b3 4 b5 5 b7', minor: true },
  dorian: { name: 'Dorian', degrees: '1 2 b3 4 5 6 b7', minor: true },
  mixolydian: { name: 'Mixolydian', degrees: '1 2 3 4 5 6 b7' },
  lydian: { name: 'Lydian', degrees: '1 2 3 #4 5 6 7' },
  phrygian: { name: 'Phrygian', degrees: '1 b2 b3 4 5 b6 b7', minor: true },
  harmonicMinor: { name: 'Harmonic minor', degrees: '1 2 b3 4 5 b6 7', minor: true },
};

export const CHORDS = {
  maj: { name: 'Major', suffix: '', degrees: '1 3 5' },
  min: { name: 'Minor', suffix: 'm', degrees: '1 b3 5', minor: true },
  dom7: { name: '7', suffix: '7', degrees: '1 3 5 b7' },
  min7: { name: 'm7', suffix: 'm7', degrees: '1 b3 5 b7', minor: true },
  maj7: { name: 'maj7', suffix: 'maj7', degrees: '1 3 5 7' },
  six: { name: '6', suffix: '6', degrees: '1 3 5 6' },
  sus2: { name: 'sus2', suffix: 'sus2', degrees: '1 2 5' },
  sus4: { name: 'sus4', suffix: 'sus4', degrees: '1 4 5' },
  dim: { name: 'dim', suffix: 'dim', degrees: '1 b3 b5', minor: true },
  aug: { name: 'aug', suffix: 'aug', degrees: '1 3 #5' },
};

const mod12 = (n) => ((n % 12) + 12) % 12;

export const rootName = (pc, minor = false) => (minor ? MINOR_ROOTS : MAJOR_ROOTS)[pc];
export const plainName = (midi) => FLAT[mod12(midi)];
export const frequency = (midi, a4 = 440) => a4 * 2 ** ((midi - 69) / 12);

export function degreeInterval(degree) {
  const shift = degree.startsWith('b') ? -1 : degree.startsWith('#') ? 1 : 0;
  return LETTER_PC[Number(degree.replace(/[b#]/, '')) - 1] + shift;
}

// Spells a degree with the letter it belongs to, so F major has B♭ and not A♯.
function spell(root, rootPc, degree) {
  const pc = mod12(rootPc + degreeInterval(degree));
  const letter = (LETTERS.indexOf(root[0]) + Number(degree.replace(/[b#]/, '')) - 1) % 7;
  const offset = mod12(pc - LETTER_PC[letter] + 6) - 6;
  if (offset === 0) return LETTERS[letter];
  if (offset === 1) return `${LETTERS[letter]}♯`;
  if (offset === -1) return `${LETTERS[letter]}♭`;
  return (root.includes('♯') ? SHARP : FLAT)[pc]; // avoid double sharps and flats
}

export const prettyDegree = (d) => d.replace('b', '♭').replace('#', '♯');

function tones(rootPc, def) {
  const root = rootName(rootPc, def.minor);
  return def.degrees.split(' ').map((degree) => ({
    degree,
    label: prettyDegree(degree),
    interval: degreeInterval(degree),
    pc: mod12(rootPc + degreeInterval(degree)),
    name: spell(root, rootPc, degree),
  }));
}

export const scaleTones = (rootPc, key) => tones(rootPc, SCALES[key]);
export const chordTones = (rootPc, key) => tones(rootPc, CHORDS[key]);
export const chordName = (rootPc, key) => rootName(rootPc, CHORDS[key].minor) + CHORDS[key].suffix;

// Up and back down from the lowest root on the instrument.
export function scaleRun(rootPc, key, octaves) {
  const low = 55 + mod12(rootPc - 55);
  const steps = scaleTones(rootPc, key).map((t) => t.interval);
  const up = [];
  for (let o = 0; o < octaves; o++) up.push(...steps.map((s) => low + o * 12 + s));
  up.push(low + octaves * 12);
  return [...up, ...up.slice(1, -1).reverse()];
}

// Where a note sits in first position: the highest string that can play it.
export function placeNote(midi) {
  let string = 0;
  STRINGS.forEach((s, i) => { if (midi >= s.midi) string = i; });
  return { string, fret: midi - STRINGS[string].midi };
}

const voicingCost = (frets) => {
  const fretted = frets.filter((f) => f > 0);
  if (!fretted.length) return 0;
  const high = Math.max(...fretted);
  const span = high - Math.min(...fretted);
  return high * 1.2 + span * 0.8 + fretted.length * 1.1;
};

export function chordVoicings(rootPc, key, limit = 5) {
  const list = chordTones(rootPc, key);
  const pcs = list.map((t) => t.pc);
  // A four-note chord may leave out its fifth, as players usually do.
  const needed = list.filter((t) => list.length < 4 || t.degree !== '5').map((t) => t.pc);
  const options = STRINGS.map((s) => {
    const frets = [];
    for (let f = 0; f <= 12; f++) if (pcs.includes(mod12(s.midi + f))) frets.push(f);
    return frets;
  });
  const found = [];
  for (const a of options[0]) for (const b of options[1]) for (const c of options[2]) for (const d of options[3]) {
    const frets = [a, b, c, d];
    const fretted = frets.filter((f) => f > 0);
    if (fretted.length && Math.max(...fretted) - Math.min(...fretted) > 4) continue;
    if (fretted.length < 4 && fretted.some((f) => f > 7)) continue; // open strings only near the nut
    const sounding = new Set(frets.map((f, i) => mod12(STRINGS[i].midi + f)));
    if (!needed.every((pc) => sounding.has(pc))) continue;
    found.push({ frets, cost: voicingCost(frets) + (sounding.size < pcs.length ? 2 : 0) });
  }
  found.sort((x, y) => x.cost - y.cost);
  const picked = [];
  if (key === 'maj' && rootPc === 5) picked.push({ frets: [5, 3, 0, 1], label: 'Open' }); // the usual first F chord
  if (key === 'maj') {
    // Movable bluegrass chop shapes: G is 7-5-2-3, C is 5-2-3-3.
    const up = mod12(rootPc - 7);
    picked.push({ frets: up < 5 ? [7, 5, 2, 3].map((f) => f + up) : [5, 2, 3, 3].map((f) => f + up - 5), label: 'Chop' });
  }
  for (const v of found) {
    if (picked.length >= limit) break;
    const near = picked.some((p) => p.frets.filter((f, i) => f !== v.frets[i]).length < 2);
    if (!near) picked.push({ frets: v.frets, label: v.frets.includes(0) ? 'Open' : 'Movable' });
  }
  return picked.sort((x, y) => voicingCost(x.frets) - voicingCost(y.frets));
}

export const PROGRESSIONS = [
  { name: 'I – IV – V – I', steps: [[0, 'maj'], [5, 'maj'], [7, 'maj'], [0, 'maj']] },
  { name: 'I – V – vi – IV', steps: [[0, 'maj'], [7, 'maj'], [9, 'min'], [5, 'maj']] },
  { name: 'I – vi – IV – V', steps: [[0, 'maj'], [9, 'min'], [5, 'maj'], [7, 'maj']] },
  { name: 'ii – V – I', steps: [[2, 'min7'], [7, 'dom7'], [0, 'maj7'], [0, 'maj7']] },
  { name: '12-bar blues', steps: [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7].map((s) => [s, 'dom7']) },
];
