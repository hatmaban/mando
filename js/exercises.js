// Finger exercises. Each note is a string (0 is G, 3 is E), a fret and a finger (1 index to 4 little).
const across = (frets, fingers) => [0, 1, 2, 3].flatMap((string) => frets.map((fret, i) => ({ string, fret, finger: fingers[i] })));

// Up through the strings from G to E, then the whole thing backwards.
const thereAndBack = (notes) => [...notes, ...notes.slice(0, -1).reverse()];

const spider = [0, 1, 2].flatMap((s) => [[s, 5, 1], [s + 1, 6, 2], [s, 7, 3], [s + 1, 8, 4]].map(([string, fret, finger]) => ({ string, fret, finger })));

export const EXERCISES = {
  walk: {
    name: 'Finger walk', bpm: 60, notes: thereAndBack(across([2, 3, 5, 7], [1, 2, 3, 4])),
    steps: ['Put one finger down at a time, just behind the fret.', 'Going up, leave each finger down until you change strings.', 'Press only as hard as the note needs to ring.'],
  },
  row: {
    name: 'Four in a row', bpm: 60, notes: thereAndBack(across([5, 6, 7, 8], [1, 2, 3, 4])),
    steps: ['Use one finger for each fret, 5 to 8.', 'Keep unused fingers close to the strings, not up in the air.', 'Aim for four notes that sound equally loud.'],
  },
  independence: {
    name: 'Finger mixer', bpm: 50, notes: thereAndBack(across([2, 5, 3, 7], [1, 3, 2, 4])),
    steps: ['The order is index, ring, middle, little.', 'Go slowly enough that every note is clean.', 'If a finger lifts too far, slow down and make smaller moves.'],
  },
  little: {
    name: 'Little finger builder', bpm: 50, notes: thereAndBack(across([2, 7, 5, 7], [1, 4, 3, 4])),
    steps: ['Your little finger plays every other note.', 'Keep it curved so you press with the tip.', 'It tires quickly, so rest as soon as it aches.'],
  },
  spider: {
    name: 'Spider', bpm: 44, notes: thereAndBack(spider),
    steps: ['Fingers take turns between two neighboring strings.', 'Move one finger at a time and leave the others where they are.', 'Start very slowly. This one is about control, not speed.'],
  },
  reach: {
    name: 'Hold and reach', bpm: 44, notes: thereAndBack(across([2, 7, 2, 7], [1, 4, 1, 4])),
    steps: ['Keep your index finger down on fret 2 the whole time.', 'Reach to fret 7 with your little finger, then let it go.', 'Let your thumb sit loosely behind the neck to make the stretch easier.'],
  },
  shift: {
    name: 'Moving up the neck', bpm: 50, notes: thereAndBack(across([2, 3, 5, 7, 8, 10], [1, 2, 3, 1, 2, 3])),
    steps: ['Play frets 2, 3 and 5, then slide your hand up so your index finger lands on fret 7.', 'Move your thumb along with your hand.', 'Look at the fret you’re moving to before you move.'],
  },
};
