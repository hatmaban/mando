import * as P from './plan.js';
import { SCALES, PROGRESSIONS, rootName } from './theory.js';
import { audio, setSound, strum, store } from './audio.js';
import { EXERCISES } from './exercises.js';
import { mascot } from './mascot.js';
import { startSession, resumeSession, session } from './session.js';
import { $, choose } from './ui.js';

let days = store.get('days', {});
let length = store.get('length', 10);
let chosenKeys = store.get('keys', {});
let wearing = store.get('wearing', {});
let sound = store.get('sound', 'natural');
let openPart = () => {};
let month = null;
const now = () => new Date();

const firstDay = () => {
  let f = store.get('firstDay', null);
  if (!f) { f = P.dayKey(now()); store.set('firstDay', f); }
  return f;
};
const planFor = (date) => P.dayPlan(date, P.keyOfWeek(date, firstDay(), chosenKeys), length);
const scaleTitle = ({ root, type }) => `${rootName(root, SCALES[type].minor)} ${SCALES[type].name.toLowerCase()}`;
const progNames = (i) => PROGRESSIONS[i].name;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function describe(plan) {
  const about = {
    tune: ['Tune up', 'All eight strings'],
    fingers: ['Fingers', EXERCISES[plan.fingers].name],
    technique: ['Technique', P.TECHNIQUES[plan.technique].name],
    scale: ['Scale', scaleTitle(plan.scale)],
    chords: ['Chords', `${progNames(plan.chords.prog)} in ${rootName(plan.chords.root)}`],
    song: ['Song', 'Slow down a tricky part, or play one you know'],
  };
  return plan.blocks.map((b) => ({ ...b, name: about[b.part][0], detail: about[b.part][1], setup: { scale: plan.scale, chords: plan.chords, technique: plan.technique, fingers: plan.fingers }[b.part] }));
}

function boxes(from, count, p) {
  const today = P.dayKey(now());
  return Array.from({ length: count }, (_, i) => {
    const d = P.addDays(from, i);
    const k = P.dayKey(d);
    const done = k in days;
    const rest = p.rested.includes(k);
    const label = `${d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}, ${done ? 'practiced' : rest ? 'rest day' : 'not ticked'}`;
    return `<button data-day="${k}" class="${done ? 'done' : rest ? 'rest' : ''} ${k === today ? 'today' : ''}" aria-pressed="${done}" aria-label="${label}" ${k > today ? 'disabled' : ''}><span>${count === 7 ? P.WEEKDAYS[i].slice(0, 1) : d.getDate()}</span><i></i></button>`;
  }).join('');
}

function drawToday(p) {
  const date = now();
  const plan = planFor(date);
  const ticked = P.dayKey(date) in days;
  $('n-date').textContent = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  $('n-pick').innerHTML = mascot(wearing, { cheer: ticked });
  $('n-streak').textContent = p.streak;
  $('n-streak-word').textContent = `day streak${p.rests ? `, ${plural(p.rests, 'rest day')} saved` : ''}`;
  $('n-week').innerHTML = boxes(P.mondayOf(date), 7, p);
  const next = P.nextUnlock(p);
  $('n-next').textContent = next ? `${plural(next.day - p.total, 'more day')} until ${next.kind === 'sound' ? `the ${next.name} sound` : `the ${next.name.toLowerCase()}`}` : 'Everything is unlocked';
  $('n-start').textContent = session() ? 'Carry on with your session' : ticked ? `Practice again, ${length} minutes` : `Start ${length}-minute session`;
  $('n-plan').innerHTML = describe(plan).map((b, i) => `<li><button data-i="${i}"><b>${b.name}</b><span>${b.detail}</span><em>${b.minutes} min</em></button></li>`).join('');
}

function drawSchedule() {
  const date = now();
  const monday = P.mondayOf(date);
  const key = P.keyOfWeek(date, firstDay(), chosenKeys);
  $('w-key').innerHTML = Array.from({ length: 12 }, (_, pc) => `<option value="${pc}">${rootName(pc)}</option>`).join('');
  $('w-key').value = key;
  $('w-days').innerHTML = P.WEEKDAYS.map((name, i) => {
    const d = P.addDays(monday, i);
    const plan = planFor(d);
    const k = P.dayKey(d);
    return `<li class="${k === P.dayKey(date) ? 'today' : ''}"><b>${name}${k in days ? ' <i class="tickmark" aria-label="done"></i>' : ''}</b><span>${scaleTitle(plan.scale)}${plan.scale.octaves === 2 ? ', 2 octaves' : ''}</span><span>${progNames(plan.chords.prog)} in ${rootName(plan.chords.root)}</span><span>${EXERCISES[plan.fingers].name}, ${P.TECHNIQUES[plan.technique].name.toLowerCase()}</span></li>`;
  }).join('');
}

function drawRewards(p) {
  $('r-pick').innerHTML = mascot(wearing);
  $('r-total').textContent = `${plural(p.total, 'practice day')}, ${plural(p.minutes, 'minute')}. Best streak: ${p.best}.`;
  const tile = (u) => {
    const open = p.total >= u.day;
    const on = u.kind === 'sound' ? sound === u.id : wearing[u.kind] === u.id;
    const icon = u.kind === 'sound'
      ? '<svg class="wave" viewBox="0 0 60 60"><path d="M10 26v8M18 18v24M26 10v40M34 20v20M42 14v32M50 25v10"/></svg>'
      : mascot({ [u.kind]: u.id });
    return `<button data-id="${u.id}" aria-pressed="${on}" ${open ? '' : 'disabled'}>${icon}<b>${u.name}</b><span>${open ? (on ? (u.kind === 'sound' ? 'Playing' : 'Wearing') : u.about || 'Tap to wear') : `Day ${u.day}`}</span></button>`;
  };
  $('r-wear').innerHTML = P.UNLOCKS.filter((u) => u.kind !== 'sound').map(tile).join('');
  $('r-sounds').innerHTML = `<button data-id="natural" aria-pressed="${sound === 'natural'}"><svg class="wave" viewBox="0 0 60 60"><path d="M10 26v8M18 18v24M26 10v40M34 20v20M42 14v32M50 25v10"/></svg><b>Natural</b><span>${sound === 'natural' ? 'Playing' : 'The plain mandolin'}</span></button>${P.UNLOCKS.filter((u) => u.kind === 'sound').map(tile).join('')}`;
  $('r-badges').innerHTML = P.BADGES.map((b) => `<li class="${b.got(p) ? 'got' : ''}"><i>${b.mark}</i><b>${b.name}</b><span>${b.about}</span></li>`).join('');
  month ??= new Date(now().getFullYear(), now().getMonth(), 1, 12);
  $('m-name').textContent = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  $('m-next').disabled = month.getFullYear() === now().getFullYear() && month.getMonth() === now().getMonth();
  const size = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  $('m-days').innerHTML = P.WEEKDAYS.map((w) => `<small>${w[0]}</small>`).join('') + '<span></span>'.repeat(P.weekday(month)) + boxes(month, size, p);
}

export function drawAll() {
  const p = P.progress(days, now());
  drawToday(p);
  drawSchedule();
  drawRewards(p);
}

function celebrate(before, extra = '') {
  const p = P.progress(days, now());
  const fresh = P.unlocked(p).filter((u) => p.total !== before.total && u.day > before.total);
  const badges = P.BADGES.filter((b) => b.got(p) && !b.got(before));
  const gift = fresh[0];
  if (gift && gift.kind !== 'sound') { wearing = { ...wearing, [gift.kind]: gift.id }; store.set('wearing', wearing); }
  $('y-pick').innerHTML = mascot(wearing, { cheer: true });
  $('y-title').textContent = p.streak > 1 ? `${p.streak} days in a row` : 'Today is ticked';
  $('y-text').textContent = [extra, gift && (gift.kind === 'sound' ? `You unlocked a sound: ${gift.name}. Turn it on under Rewards.` : `You unlocked: ${gift.name}.`), badges.length && `New badge${badges.length > 1 ? 's' : ''}: ${badges.map((b) => b.name).join(', ')}.`].filter(Boolean).join(' ') || 'Nicely done. See you tomorrow.';
  $('done').showModal();
  drawAll();
}

export function finishSession({ day, minutes, finished, planned }) {
  const before = P.progress(days, now());
  if (minutes < planned / 2) {
    drawAll();
    $('n-note').textContent = finished ? 'That was a quick one, so today isn’t ticked yet. Tap today’s box if you’d like to count it.' : 'Session ended. Tap today’s box if you’d like to count it.';
    return;
  }
  const fresh = !(day in days);
  days = { ...days, [day]: (days[day] || 0) + minutes };
  store.set('days', days);
  $('n-note').textContent = '';
  if (fresh || finished) celebrate(before, `${plural(minutes, 'minute')} of practice.`);
  else drawAll();
}

function toggleDay(e) {
  const b = e.target.closest('[data-day]');
  if (!b) return;
  const k = b.dataset.day;
  const before = P.progress(days, now());
  days = { ...days };
  if (k in days) delete days[k]; else days[k] = 0;
  store.set('days', days);
  $('n-note').textContent = '';
  if (k in days && k === P.dayKey(now())) celebrate(before); else drawAll();
}

async function pickReward(e) {
  const b = e.target.closest('[data-id]');
  if (!b) return;
  const id = b.dataset.id;
  const u = P.UNLOCKS.find((x) => x.id === id);
  if (!u || u.kind === 'sound') {
    sound = id;
    store.set('sound', id);
    setSound(id);
    drawAll();
    await audio();
    strum([55, 62, 71, 79], undefined, 0.5);
  } else {
    wearing = { ...wearing, [u.kind]: wearing[u.kind] === id ? null : id };
    store.set('wearing', wearing);
    drawAll();
  }
}

// A copy of the record as text, since a browser can clear its storage.
const PREFIX = 'mando1:';
const backup = () => PREFIX + btoa(JSON.stringify({ days, firstDay: firstDay(), keys: chosenKeys, wearing, sound, length }));
function restore(text) {
  const data = JSON.parse(atob(text.trim().slice(PREFIX.length)));
  const clean = Object.entries(data.days || {}).filter(([k, v]) => /^\d{4}-\d\d-\d\d$/.test(k) && Number.isFinite(v));
  if (!text.trim().startsWith(PREFIX) || !clean.length) throw new Error('empty');
  days = { ...Object.fromEntries(clean), ...days };
  store.set('days', days);
  if (/^\d{4}-\d\d-\d\d$/.test(data.firstDay)) store.set('firstDay', data.firstDay);
  drawAll();
}

export function initToday(open) {
  openPart = open;
  setSound(sound);
  const view = (v) => ['now', 'week', 'rewards'].forEach((x) => { $(`v-${x}`).hidden = x !== v; });
  choose($('n-view'), 'now', (v) => { view(v); drawAll(); });
  view('now');
  choose($('n-length'), length, (v) => { length = Number(v); store.set('length', length); drawAll(); });
  $('n-start').onclick = () => {
    $('n-note').textContent = '';
    if (session()) resumeSession(); else startSession(P.dayKey(now()), describe(planFor(now())));
  };
  $('n-plan').onclick = (e) => { const b = e.target.closest('button'); if (b) openPart(describe(planFor(now()))[b.dataset.i]); };
  $('n-week').onclick = toggleDay;
  $('m-days').onclick = toggleDay;
  const turn = (by) => { month = new Date(month.getFullYear(), month.getMonth() + by, 1, 12); drawAll(); };
  $('m-prev').onclick = () => turn(-1);
  $('m-next').onclick = () => turn(1);
  $('w-key').onchange = (e) => { chosenKeys = { ...chosenKeys, [P.dayKey(P.mondayOf(now()))]: Number(e.target.value) }; store.set('keys', chosenKeys); drawAll(); };
  $('r-wear').onclick = pickReward;
  $('r-sounds').onclick = pickReward;
  $('y-close').onclick = () => $('done').close();
  $('b-copy').onclick = async () => {
    $('b-text').value = backup();
    try { await navigator.clipboard.writeText($('b-text').value); $('b-note').textContent = 'Copied. Paste it somewhere safe, such as Notes.'; } catch { $('b-text').select(); $('b-note').textContent = 'Copy the text above and keep it somewhere safe.'; }
  };
  $('b-restore').onclick = () => {
    try { restore($('b-text').value); $('b-note').textContent = 'Your practice days are back.'; } catch { $('b-note').textContent = 'That doesn’t look like a backup. Paste the whole text and try again.'; }
  };
  // Keep the date right when the app is left open overnight.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') drawAll(); });
  drawAll();
}
