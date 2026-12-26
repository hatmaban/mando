// The practice schedule, day records, streaks and rewards. No screen code here.
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const KEYS = [7, 2, 9, 0, 4, 5, 10]; // G D A C E F B♭, friendliest first
export const LENGTHS = [5, 10, 15, 20, 30];

// Minutes for each part of a session, by total length.
const SPLIT = {
  5: { tune: 1, fingers: 1, technique: 0, scale: 1, chords: 1, song: 1 },
  10: { tune: 1, fingers: 2, technique: 1, scale: 2, chords: 2, song: 2 },
  15: { tune: 1, fingers: 2, technique: 2, scale: 3, chords: 3, song: 4 },
  20: { tune: 1, fingers: 3, technique: 3, scale: 4, chords: 4, song: 5 },
  30: { tune: 1, fingers: 5, technique: 4, scale: 6, chords: 6, song: 8 },
};

// up: semitones from the key of the week to that day's scale.
const WEEK = [
  { scale: 'major', up: 0, prog: 0, technique: 'alternate', fingers: 'walk' },
  { scale: 'majorPent', up: 0, prog: 1, technique: 'roll', fingers: 'independence' },
  { scale: 'minor', up: 9, prog: 2, technique: 'tremolo', fingers: 'row' },
  { scale: 'mixolydian', up: 0, prog: 3, technique: 'crossing', fingers: 'little' },
  { scale: 'blues', up: 0, prog: 4, technique: 'chop', fingers: 'shift' },
  { scale: 'major', up: 0, prog: 1, technique: 'slurs', fingers: 'spider', octaves: 2 },
  { scale: 'minorPent', up: 9, prog: 0, technique: 'match', fingers: 'reach' },
];

export const TECHNIQUES = {
  alternate: {
    name: 'Alternate picking', bpm: 70, strokes: ['Down', 'Up', 'Down', 'Up', 'Down', 'Up', 'Down', 'Up'],
    steps: ['Pick one open string. Go down on the beat and up between beats.', 'Keep the pick strokes small and the wrist loose.', 'After a minute, move to the next string.'],
  },
  roll: {
    name: 'Rolling picking', bpm: 60, strokes: ['D', 'A', 'E', 'D', 'A', 'E', 'D', 'A'],
    steps: ['Hold a G chord: frets 0, 0, 2, 3.', 'Pick the D, A and E strings one at a time, over and over in threes.', 'Let the notes ring into each other, and keep every one the same volume.'],
  },
  tremolo: {
    name: 'Tremolo', bpm: 90, strokes: ['Down', 'Up', 'Down', 'Up', 'Down', 'Up', 'Down', 'Up'],
    steps: ['Hold one note on the A string and pick steadily down and up.', 'Aim for even, not fast. Raise the tempo a little when it sounds smooth.', 'Try getting louder, then softer, without changing speed.'],
  },
  crossing: {
    name: 'String crossing', bpm: 70, strokes: ['G', 'G', 'D', 'D', 'A', 'A', 'E', 'E'],
    steps: ['Pick each open string twice, from G across to E.', 'Start every string with a down stroke.', 'Once it feels easy, go back from E to G as well.'],
  },
  chop: {
    name: 'Chop rhythm', bpm: 80, strokes: ['·', '·', 'Chop', '·', '·', '·', 'Chop', '·'],
    steps: ['Hold the G chop shape: frets 7, 5, 2, 3.', 'Strum on beats 2 and 4 only.', 'Lift your fingers off the frets, still touching the strings, right after each strum so the chord stops short.'],
  },
  slurs: {
    name: 'Hammer-ons and pull-offs', bpm: 60, strokes: ['Pick', 'Hammer', 'Pick', 'Pull', 'Pick', 'Hammer', 'Pick', 'Pull'],
    steps: ['Pick an open string, then tap a finger onto fret 2 to sound it without picking.', 'Pick that note, then pull the finger off so the open string rings.', 'Try to make both notes equally loud, then change strings.'],
  },
  match: {
    name: 'Matching notes by ear', bpm: 60, strokes: ['Fret 7', '·', 'Open', '·', 'Fret 7', '·', 'Open', '·'],
    steps: ['Play fret 7 on the G string, then the open D string. They are the same note.', 'Listen for a slow wobble. Less wobble means better in tune.', 'Do the same from D to A and from A to E. Then hum the note before you play it.'],
  },
};

const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
export const weekday = (d) => (d.getDay() + 6) % 7; // Monday is 0
export const mondayOf = (d) => addDays(d, -weekday(d));

export function keyOfWeek(date, firstDay, chosen = {}) {
  const monday = mondayOf(date);
  const picked = chosen[dayKey(monday)];
  if (picked != null) return picked;
  const weeks = Math.round((monday - mondayOf(fromKey(firstDay))) / 6048e5);
  return KEYS[((weeks % KEYS.length) + KEYS.length) % KEYS.length];
}

export function dayPlan(date, key, minutes = 10) {
  const w = WEEK[weekday(date)];
  return {
    key,
    scale: { root: (key + w.up) % 12, type: w.scale, octaves: w.octaves || 1 },
    chords: { root: key, prog: w.prog },
    fingers: w.fingers,
    technique: w.technique,
    blocks: Object.entries(SPLIT[minutes]).filter(([, m]) => m).map(([part, m]) => ({ part, minutes: m })),
  };
}

// days: { '2026-12-24': minutes }. A rest day is earned with every 7 days in a row, two at most,
// and is spent automatically when a day is missed.
export function progress(days, today) {
  const keys = Object.keys(days).filter((k) => k <= dayKey(today)).sort();
  const result = { total: keys.length, minutes: keys.reduce((s, k) => s + (days[k] || 0), 0), streak: 0, best: 0, rests: 0, rested: [], fullWeek: false };
  if (!keys.length) return result;
  let week = 0;
  for (let d = fromKey(keys[0]); dayKey(d) <= dayKey(today); d = addDays(d, 1)) {
    const k = dayKey(d);
    if (weekday(d) === 0) week = 0;
    if (k in days) {
      result.streak++;
      if (++week === 7) result.fullWeek = true;
      if (result.streak % 7 === 0) result.rests = Math.min(2, result.rests + 1);
    } else if (k !== dayKey(today)) {
      if (result.streak && result.rests) { result.rests--; result.rested.push(k); } else { result.streak = 0; result.rests = 0; }
    }
    result.best = Math.max(result.best, result.streak);
  }
  return result;
}

// Unlocked by total practice days, so a missed day never takes anything away.
export const UNLOCKS = [
  { day: 1, id: 'straw', kind: 'hat', name: 'Straw hat' },
  { day: 2, id: 'porch', kind: 'sound', name: 'Front porch', about: 'A small, warm echo of wood' },
  { day: 4, id: 'bandana', kind: 'body', name: 'Red bandana' },
  { day: 6, id: 'slap', kind: 'sound', name: 'Slapback', about: 'One quick echo, like an old record' },
  { day: 8, id: 'shades', kind: 'eyes', name: 'Round shades' },
  { day: 11, id: 'cowboy', kind: 'hat', name: 'Cowboy hat' },
  { day: 14, id: 'hall', kind: 'sound', name: 'Concert hall', about: 'A long, wide ring' },
  { day: 18, id: 'stage', kind: 'body', name: 'Stage suit' },
  { day: 22, id: 'shimmer', kind: 'sound', name: 'Shimmer', about: 'Slowly drifting, like many mandolins' },
  { day: 26, id: 'blue', kind: 'finish', name: 'Blue burst' },
  { day: 30, id: 'radio', kind: 'sound', name: 'Old radio', about: 'Thin, crackly and far away' },
  { day: 40, id: 'top', kind: 'hat', name: 'Top hat' },
  { day: 50, id: 'octave', kind: 'sound', name: 'Octave mandolin', about: 'A deeper instrument plays along' },
  { day: 60, id: 'tux', kind: 'body', name: 'Tuxedo' },
  { day: 75, id: 'stars', kind: 'eyes', name: 'Star glasses' },
  { day: 100, id: 'gold', kind: 'finish', name: 'Gold finish' },
];

export const BADGES = [
  { id: 'first', mark: '1', name: 'First day', about: 'Tick your first day', got: (p) => p.total >= 1 },
  { id: 's3', mark: '3', name: '3 in a row', about: 'A 3-day streak', got: (p) => p.best >= 3 },
  { id: 's7', mark: '7', name: '7 in a row', about: 'A 7-day streak', got: (p) => p.best >= 7 },
  { id: 'week', mark: 'M–S', name: 'Full week', about: 'Every day, Monday to Sunday', got: (p) => p.fullWeek },
  { id: 'h1', mark: '1h', name: 'One hour', about: '60 minutes in all', got: (p) => p.minutes >= 60 },
  { id: 's14', mark: '14', name: '14 in a row', about: 'A 14-day streak', got: (p) => p.best >= 14 },
  { id: 's30', mark: '30', name: '30 in a row', about: 'A 30-day streak', got: (p) => p.best >= 30 },
  { id: 'h5', mark: '5h', name: 'Five hours', about: '300 minutes in all', got: (p) => p.minutes >= 300 },
  { id: 's100', mark: '100', name: '100 in a row', about: 'A 100-day streak', got: (p) => p.best >= 100 },
];

export const unlocked = (p) => UNLOCKS.filter((u) => p.total >= u.day);
export const nextUnlock = (p) => UNLOCKS.find((u) => p.total < u.day) || null;
