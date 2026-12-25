// Pick, the practice companion: a small mandolin who wears what you unlock.
const FINISH = {
  plain: ['#f6b84f', '#c8641f', '#5a2210'],
  blue: ['#9fd8e8', '#2f7fa8', '#12324f'],
  gold: ['#fff1b0', '#e9b93a', '#9a6a10'],
};
const HATS = {
  straw: '<ellipse cx="100" cy="30" rx="42" ry="9" fill="#e8c878"/><path d="M78 29q2-24 22-24t22 24z" fill="#f0d791"/><path d="M78 27q22 8 44 0l-.6-6q-21 7-42 0z" fill="#c4452f"/>',
  cowboy: '<path d="M52 26q14 12 48 12t48-12q-6 17-48 17T52 26z" fill="#6d3f22"/><path d="M76 34q-2-30 12-31 12 6 24 0 14 1 12 31-24 8-48 0z" fill="#8a5530"/><path d="M76 34q24 8 48 0v-6q-24 8-48 0z" fill="#e8c878"/>',
  top: '<ellipse cx="100" cy="32" rx="34" ry="7" fill="#26222b"/><path d="M80 31L77-6h46l-3 37q-20 6-40 0z" fill="#38323f"/><path d="M79.5 24q20 6 41 0l.5-8q-21 6-42 0z" fill="#eda63f"/>',
};
const EYES = {
  shades: '<g fill="#1a1720" stroke="#e8c878" stroke-width="2.5"><circle cx="80" cy="148" r="14"/><circle cx="120" cy="148" r="14"/></g><path d="M94 146q6-4 12 0" fill="none" stroke="#e8c878" stroke-width="2.5"/><path d="M72 144l7-6M112 144l7-6" stroke="#fff8" stroke-width="2.5" stroke-linecap="round"/>',
  stars: `<g fill="#e2483d" stroke="#fff1d6" stroke-width="2" stroke-linejoin="round">${[79, 121].map((x) => `<path transform="translate(${x} 149)" d="M0-17l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z"/>`).join('')}</g><path d="M94 147h12" stroke="#fff1d6" stroke-width="2.5"/>`,
};
const BODY = {
  bandana: '<g transform="translate(0 -9)"><path d="M68 113q32 16 64 0l-4 12q-28 12-56 0z" fill="#c93a2e"/><path d="M86 125q14 5 28 0l-14 20z" fill="#c93a2e"/><g fill="#fff1d6"><circle cx="82" cy="122" r="1.8"/><circle cx="100" cy="126" r="1.8"/><circle cx="118" cy="122" r="1.8"/><circle cx="100" cy="135" r="1.8"/></g></g>',
  stage: '<g clip-path="url(#pick-body)"><path d="M30 190q70-10 140 0v60H30z" fill="#7d1f3f"/><path d="M84 188l16 26 16-26z" fill="#fff1d6"/><path d="M84 188l-14 4 16 26 14-4zM116 188l14 4-16 26-14-4z" fill="#a22c55"/></g><g fill="#ffd978"><circle cx="66" cy="204" r="2.5"/><circle cx="72" cy="215" r="2.5"/><circle cx="134" cy="204" r="2.5"/><circle cx="128" cy="215" r="2.5"/><circle cx="82" cy="222" r="2.5"/><circle cx="118" cy="222" r="2.5"/></g>',
  tux: '<g clip-path="url(#pick-body)"><path d="M30 190q70-10 140 0v60H30z" fill="#201d26"/><path d="M80 187l20 40 20-40z" fill="#fbf6ec"/><path d="M80 187l-12 5 32 35zM120 187l12 5-32 35z" fill="#36313f"/></g><path d="M100 193l-13-7v14zM100 193l13-7v14z" fill="#c4452f"/><circle cx="100" cy="208" r="1.8" fill="#201d26"/><circle cx="100" cy="216" r="1.8" fill="#201d26"/>',
};

let made = 0; // gradients need their own ids: a shared one vanishes when its owner is hidden

export function mascot({ hat, eyes, body, finish } = {}, { cheer = false } = {}) {
  const [light, mid, edge] = FINISH[finish] || FINISH.plain;
  const arms = cheer ? 'M46 160Q24 146 20 118M154 160Q176 146 180 118' : 'M45 172Q26 180 26 200M155 172Q174 180 174 200';
  const hands = cheer ? [[20, 114], [180, 114]] : [[26, 204], [174, 204]];
  const id = `pick${++made}`;
  return `<svg class="mascot ${cheer ? 'cheer' : ''}" viewBox="10 -10 180 272" role="img" aria-label="Pick, your mandolin companion">
    <defs><radialGradient id="${id}-burst" cx=".5" cy=".52" r=".56"><stop offset=".25" stop-color="${light}"/><stop offset=".72" stop-color="${mid}"/><stop offset="1" stop-color="${edge}"/></radialGradient>
    <clipPath id="${id}-body"><path d="M100 108C124 108 160 134 160 176 160 212 132 234 100 234S40 212 40 176C40 134 76 108 100 108z"/></clipPath></defs>
    <path d="M84 230v18M116 230v18" stroke="${edge}" stroke-width="9" stroke-linecap="round"/><path d="M72 254q0-9 12-9 7 0 7 9zM109 254q0-9 7-9 12 0 12 9z" fill="#3a2418"/>
    <path d="${arms}" fill="none" stroke="${edge}" stroke-width="8" stroke-linecap="round"/>${hands.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${light}"/>`).join('')}
    <path d="M91 52h18v66H91z" fill="#3a2418"/><path d="M84 18q16-9 32 0l-4 36H88z" fill="${mid}" stroke="${edge}" stroke-width="2.5"/>
    <g fill="#f3e6cf"><circle cx="80" cy="27" r="3.5"/><circle cx="82" cy="42" r="3.5"/><circle cx="120" cy="27" r="3.5"/><circle cx="118" cy="42" r="3.5"/></g>
    <path d="M91 68h18M91 82h18M91 96h18" stroke="#c9b08c" stroke-width="1.5"/>
    <path d="M100 108C124 108 160 134 160 176 160 212 132 234 100 234S40 212 40 176C40 134 76 108 100 108z" fill="url(#${id}-burst)" stroke="${edge}" stroke-width="4"/>
    <path d="M96 30v90M104 30v90" stroke="#f3e6cf" stroke-width="1" opacity=".8"/>
    <g class="eyes"><ellipse cx="80" cy="149" rx="7" ry="9" fill="#2a1710"/><ellipse cx="120" cy="149" rx="7" ry="9" fill="#2a1710"/><circle cx="82.5" cy="145.5" r="2.4" fill="#fff"/><circle cx="122.5" cy="145.5" r="2.4" fill="#fff"/></g>
    <path d="${cheer ? 'M82 165q18 26 36 0z' : 'M85 168q15 14 30 0'}" fill="${cheer ? '#2a1710' : 'none'}" stroke="#2a1710" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="66" cy="164" r="6" fill="#e2563d" opacity=".4"/><circle cx="134" cy="164" r="6" fill="#e2563d" opacity=".4"/>
    ${(BODY[body] || '').replaceAll('#pick-body', `#${id}-body`)}${EYES[eyes] || ''}${HATS[hat] || ''}</svg>`;
}
