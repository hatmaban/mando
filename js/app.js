import { initTuner, stopTuner } from './tuner.js';
import { initScales, stopScale } from './scales.js';
import { initChords, stopDrill } from './chords.js';
import { initSongs, stopSong } from './songs.js';
import { store } from './audio.js';
import { $, reveal } from './ui.js';

const TABS = ['tune', 'scales', 'chords', 'songs'];
const stops = { tune: stopTuner, scales: stopScale, chords: stopDrill, songs: stopSong };
let current = null;

function show(tab) {
  if (current && current !== tab) stops[current]();
  current = tab;
  TABS.forEach((t) => { $(t).hidden = t !== tab; });
  document.querySelectorAll('nav button').forEach((b) => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  store.set('tab', tab);
  scrollTo(0, 0);
  if (tab === 'scales') reveal($('s-root'));
  if (tab === 'chords') { reveal($('c-root')); reveal($('d-root')); }
}

initTuner();
initScales();
initChords();
initSongs();
document.querySelector('nav').onclick = (e) => { const b = e.target.closest('button'); if (b) show(b.dataset.tab); };
const wanted = location.hash.slice(1) || store.get('tab', 'tune');
show(TABS.includes(wanted) ? wanted : 'tune');

// Works offline once installed on the Home Screen. Skipped where the host doesn't allow it.
if ('serviceWorker' in navigator && location.protocol === 'https:' && window === window.parent) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
