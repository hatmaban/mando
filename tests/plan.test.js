import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/plan.js';
import { EXERCISES } from '../js/exercises.js';
import { SCALES, PROGRESSIONS } from '../js/theory.js';

const today = new Date(2026, 11, 24, 21); // a Thursday
const back = (...offsets) => Object.fromEntries(offsets.map((n) => [P.dayKey(P.addDays(today, -n)), 10]));
const run = (n, from = 0) => back(...Array.from({ length: n }, (_, i) => i + from));

test('every session length adds up and every day has a real plan', () => {
  for (const length of P.LENGTHS) for (let i = 0; i < 7; i++) {
    const plan = P.dayPlan(P.addDays(today, i), 7, length);
    assert.equal(plan.blocks.reduce((s, b) => s + b.minutes, 0), length);
    assert.ok(SCALES[plan.scale.type] && PROGRESSIONS[plan.chords.prog] && P.TECHNIQUES[plan.technique] && EXERCISES[plan.fingers]);
    assert.ok(plan.blocks.some((b) => b.part === 'fingers'));
  }
});

test('the key changes each Monday and can be overridden', () => {
  const first = P.dayKey(today);
  assert.equal(P.keyOfWeek(today, first), 7);
  assert.equal(P.keyOfWeek(P.addDays(today, 3), first), 7); // Sunday
  assert.equal(P.keyOfWeek(P.addDays(today, 4), first), 2); // next Monday
  assert.equal(P.keyOfWeek(P.addDays(today, 49), first), 7);
  assert.equal(P.keyOfWeek(today, first, { [P.dayKey(P.mondayOf(today))]: 9 }), 9);
});

test('weeks count correctly across a clock change', () => {
  assert.equal(P.keyOfWeek(new Date(2027, 2, 30), '2027-03-10'), P.KEYS[3]);
});

test('streaks: today is still open, a gap ends it, a rest day saves it', () => {
  assert.equal(P.progress({}, today).streak, 0);
  assert.equal(P.progress(run(3), today).streak, 3);
  assert.equal(P.progress(run(3, 1), today).streak, 3); // not practiced yet today
  assert.equal(P.progress(run(3, 2), today).streak, 0); // missed yesterday
  const saved = P.progress({ ...run(7, 3), ...run(2) }, today); // earned a rest day, missed one
  assert.deepEqual([saved.streak, saved.rests, saved.rested.length], [9, 0, 1]);
  const lost = P.progress({ ...run(7, 4), ...run(2) }, today); // missed two
  assert.deepEqual([lost.streak, lost.best], [2, 7]);
});

test('unlocks follow total days, not streaks', () => {
  const p = P.progress(back(0, 5, 9, 20), today);
  assert.deepEqual(P.unlocked(p).map((u) => u.id), ['straw', 'porch', 'bandana']);
  assert.equal(P.nextUnlock(p).id, 'slap');
  assert.equal(P.nextUnlock({ total: 100 }), null);
});

test('a full week means Monday to Sunday', () => {
  assert.equal(P.progress(run(7), today).fullWeek, false); // Friday to Thursday
  assert.equal(P.progress(run(7, 4), today).fullWeek, true);
});

test('finger exercises are playable, and each weekday has a different one', () => {
  for (const { notes, name } of Object.values(EXERCISES)) {
    const finger = {};
    for (const n of notes) {
      assert.ok(n.string >= 0 && n.string <= 3 && n.fret >= 1 && n.fret <= 12 && n.finger >= 1 && n.finger <= 4, name);
      const spot = `${n.string}-${n.fret}`;
      assert.equal(finger[spot] ??= n.finger, n.finger, `${name} ${spot}`); // one label per dot
    }
    notes.forEach((n, i) => { // a higher finger never plays a lower fret, except when the hand moves
      const m = notes[(i + 1) % notes.length];
      if (name !== 'Moving up the neck' && m.finger > n.finger) assert.ok(m.fret > n.fret, name);
    });
  }
  const week = Array.from({ length: 7 }, (_, i) => P.dayPlan(P.addDays(today, i), 7).fingers);
  assert.equal(new Set(week).size, 7);
});
