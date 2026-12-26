// SVG drawings: the fretboard, chord diagrams and the tuner dial.
import { STRINGS } from './theory.js';

const INLAYS = [5, 7, 10, 12, 15];
const OPEN = 40; // space left of the nut
const FRET = 46; // width of one fret

// Player's view as in tablature: the E strings on top, the nut on the left.
export function fretboard(dots, { frets = 15 } = {}) {
  const w = FRET, open = OPEN, top = 22, gap = 34;
  const width = open + frets * w + 10, height = top + 3 * gap + 46;
  const y = (s) => top + (3 - s) * gap;
  const x = (f) => (f === 0 ? open / 2 : open + (f - 0.5) * w);
  let out = `<rect class="board" x="${open}" y="${top - 14}" width="${frets * w}" height="${3 * gap + 28}" rx="3"/>`;
  for (const f of INLAYS) {
    const mid = top + 1.5 * gap;
    out += f === 12
      ? `<circle class="inlay" cx="${x(f)}" cy="${mid - gap}" r="5"/><circle class="inlay" cx="${x(f)}" cy="${mid + gap}" r="5"/>`
      : `<circle class="inlay" cx="${x(f)}" cy="${mid}" r="5"/>`;
  }
  for (let f = 1; f <= frets; f++) {
    out += `<line class="fret" x1="${open + f * w}" x2="${open + f * w}" y1="${top - 14}" y2="${top + 3 * gap + 14}"/>`;
    out += `<text class="num" x="${x(f)}" y="${height - 6}">${f}</text>`;
  }
  out += `<rect class="nut" x="${open - 4}" y="${top - 14}" width="5" height="${3 * gap + 28}" rx="1"/>`;
  STRINGS.forEach((_, s) => {
    for (const d of [-2, 2]) {
      out += `<line class="string" x1="${open}" x2="${open + frets * w}" y1="${y(s) + d}" y2="${y(s) + d}" stroke-width="${1.7 - s * 0.3}"/>`;
    }
  });
  for (const d of dots) {
    out += `<g class="dot ${d.root ? 'root' : ''}" data-midi="${d.midi}" data-pos="${d.string}-${d.fret}" transform="translate(${x(d.fret)} ${y(d.string)})">`
      + `<circle class="hit" r="17"/><circle class="face" r="14"/><text y="4.5">${d.label}</text></g>`;
  }
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="group" aria-label="Fretboard">${out}</svg>`;
}

export function scrollToFret(box, fret) {
  box.scrollLeft = fret <= 1 ? 0 : OPEN + (fret - 1) * FRET;
}

// Lights one dot on a fretboard and keeps it in view. Pass null to clear.
export function lightDot(box, spot) {
  box.querySelectorAll('.dot.on').forEach((d) => d.classList.remove('on'));
  if (!spot) return;
  box.querySelector(`[data-pos="${spot.string}-${spot.fret}"]`)?.classList.add('on');
  const x = spot.fret === 0 ? 0 : OPEN + (spot.fret - 0.5) * FRET;
  if (x < box.scrollLeft + 24 || x > box.scrollLeft + box.clientWidth - 30) box.scrollTo({ left: Math.max(0, x - box.clientWidth / 2), behavior: 'smooth' });
}

export function chordDiagram(frets, labels, roots) {
  const high = Math.max(...frets);
  const low = Math.min(...frets.filter((f) => f > 0), 99);
  const base = high <= 5 ? 1 : low;
  const rows = Math.max(5, high - base + 1);
  const left = 34, top = 34, sx = 34, sy = 34;
  const width = left + 3 * sx + 28, height = top + rows * sy + 30;
  let out = '';
  for (let r = 0; r <= rows; r++) out += `<line class="fret" x1="${left}" x2="${left + 3 * sx}" y1="${top + r * sy}" y2="${top + r * sy}"/>`;
  if (base === 1) out += `<rect class="nut" x="${left - 2}" y="${top - 5}" width="${3 * sx + 4}" height="5" rx="1"/>`;
  else out += `<text class="num" x="${left - 24}" y="${top + sy / 2 + 5}">${base}</text>`;
  frets.forEach((f, s) => {
    const x = left + s * sx;
    for (const d of [-1.7, 1.7]) out += `<line class="string" x1="${x + d}" x2="${x + d}" y1="${top}" y2="${top + rows * sy}" stroke-width="1.1"/>`;
    const cy = f === 0 ? top - 18 : top + (f - base + 0.5) * sy;
    out += `<g class="dot ${roots[s] ? 'root' : ''} ${f === 0 ? 'open' : ''}" transform="translate(${x} ${cy})"><circle class="face" r="${f === 0 ? 11 : 13.5}"/><text y="4.5">${labels[s]}</text></g>`;
    out += `<text class="num" x="${x}" y="${height - 6}">${STRINGS[s].name}</text>`;
  });
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Frets ${frets.join(', ')} on strings G, D, A, E">${out}</svg>`;
}

export function dial() {
  let ticks = '';
  for (let c = -50; c <= 50; c += 5) {
    const a = ((c * 1.3 - 90) * Math.PI) / 180;
    const inner = c % 25 === 0 ? 118 : 126;
    ticks += `<line class="tick ${c === 0 ? 'mid' : ''}" x1="${160 + inner * Math.cos(a)}" y1="${160 + inner * Math.sin(a)}" x2="${160 + 138 * Math.cos(a)}" y2="${160 + 138 * Math.sin(a)}"/>`;
  }
  return `<svg viewBox="0 0 320 178" role="img" aria-label="Tuning dial">${ticks}
    <text class="end" x="28" y="122">flat</text><text class="end" x="292" y="122">sharp</text>
    <g id="needle"><path d="M157.6 160L159.3 36h1.4L162.4 160z"/></g><circle class="hub" cx="160" cy="160" r="8"/></svg>`;
}
