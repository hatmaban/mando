import { initTuner, startTuner, stopTuner } from './tuner.js';
import { initScales, setScale, stopScale } from './scales.js';
import { initChords, setDrill, stopDrill } from './chords.js';
import { initSongs, stopSong } from './songs.js';
import { initTechnique, setTechnique, stopTechnique } from './technique.js';
import { initFingers, setExercise, stopFingers } from './fingers.js';
import { initToday, drawAll, finishSession } from './today.js';
import { initSession } from './session.js';
import { dayKey } from './plan.js';
import { $, reveal } from './ui.js';

const SCREENS = ['today', 'tune', 'fingers', 'scales', 'chords', 'songs', 'technique'];
const stops = { today: () => {}, tune: stopTuner, fingers: stopFingers, scales: stopScale, chords: stopDrill, songs: stopSong, technique: stopTechnique };
let current = null;

function show(screen) {
  if (current && current !== screen) stops[current]();
  current = screen;
  SCREENS.forEach((s) => { $(s).hidden = s !== screen; });
  document.querySelectorAll('nav button').forEach((b) => {
    if (b.dataset.tab === (screen === 'technique' ? 'today' : screen)) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  scrollTo(0, 0);
  if (screen === 'today') drawAll();
  if (screen === 'scales') reveal($('s-root'));
  if (screen === 'chords') { reveal($('c-root')); reveal($('d-root')); }
}

// Opens the right screen, set up, for one part of the plan.
function openPart({ part, setup }) {
  if (part === 'scale') setScale(setup);
  if (part === 'technique') setTechnique(setup);
  show({ tune: 'tune', fingers: 'fingers', scale: 'scales', chords: 'chords', song: 'songs', technique: 'technique' }[part]);
  if (part === 'fingers') setExercise(setup); // after showing, so the fretboard can scroll
  if (part === 'chords') setDrill(setup);
  if (part === 'tune') startTuner();
}

initTuner();
initScales();
initChords();
initSongs();
initTechnique();
initFingers();
initSession({ open: openPart, finish: (result) => { show('today'); finishSession(result); } }, dayKey(new Date()));
initToday(openPart);
$('x-back').onclick = () => show('today');
document.querySelector('nav').onclick = (e) => { const b = e.target.closest('button'); if (b) show(b.dataset.tab); };
const wanted = location.hash.slice(1);
show(SCREENS.includes(wanted) ? wanted : 'today');
navigator.storage?.persist?.().catch(() => {});

// Works offline once installed on the Home Screen. Skipped where the host doesn't allow it.
if ('serviceWorker' in navigator && location.protocol === 'https:' && window === window.parent) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
