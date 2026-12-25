// A plucked mandolin tone built from exact partials, so reference notes are in tune.
// The body curve and doubled strings give it warmth; partials stay whole multiples of the note.
const bump = (f, centre, width) => Math.exp(-(((f - centre) / width) ** 2));

// How strongly a mandolin body passes each frequency: full low mids, soft highs.
const body = (f) => (0.6 + 0.3 * bump(f, 290, 140) + 0.8 * bump(f, 680, 380) + 0.7 * bump(f, 1500, 650)) / (1 + (f / 3000) ** 2.4);

// Sound returning from inside the body, in milliseconds and level.
const ROOM = [[4.3, 0.3], [7.9, -0.22], [13.1, 0.18], [21.7, 0.13], [34.3, -0.09], [48.1, 0.06]];

export function pluckSamples(freq, sampleRate, { seconds = 2.8, pair = true } = {}) {
  const dry = new Float32Array(Math.floor(seconds * sampleRate));
  const voices = pair ? [-0.7, 0.7] : [0]; // cents, evenly either side so the average is exact
  voices.forEach((cents, v) => {
    for (let n = 1; n <= 24; n++) {
      const f = freq * 2 ** (cents / 1200) * n;
      if (f > Math.min(9000, sampleRate * 0.45)) break;
      const amp = ((Math.abs(Math.sin(Math.PI * n * 0.19)) + 0.12) / n ** 0.6) * body(f);
      const step = (2 * Math.PI * f) / sampleRate;
      const phase = n * 1.7 + v * 0.9;
      // Each partial starts with a quick bloom and settles into a longer ring.
      const fast = Math.exp(-(6 + n * 1.3) / sampleRate);
      const slow = Math.exp(-(0.8 + n * 0.22 + f / 4000) / sampleRate);
      let a = amp * 0.6, b = amp * 0.4;
      for (let i = 0; i < dry.length; i++) {
        dry[i] += Math.sin(step * i + phase) * (a + b);
        a *= fast;
        b *= slow;
      }
    }
  });
  // The soft knock of the pick, low and over in a few hundredths of a second.
  let seed = 7, low = 0;
  const knock = dry.reduce((m, s) => Math.max(m, Math.abs(s)), 0) * 0.35;
  for (let i = 0; i < sampleRate * 0.03; i++) {
    seed = (seed * 16807) % 2147483647;
    low += ((seed / 2147483647 - 0.5) * 2 - low) * 0.16;
    dry[i] += low * knock * Math.exp(-i / (sampleRate * 0.006));
  }
  const out = Float32Array.from(dry);
  for (const [ms, level] of ROOM) {
    const lag = Math.round((ms / 1000) * sampleRate);
    for (let i = lag; i < out.length; i++) out[i] += dry[i - lag] * level;
  }
  let peak = 0;
  for (const s of out) peak = Math.max(peak, Math.abs(s));
  const attack = Math.floor(sampleRate * 0.0025);
  const release = Math.floor(sampleRate * 0.3);
  for (let i = 0; i < out.length; i++) {
    out[i] = (Math.tanh((out[i] / peak) * 1.5) / Math.tanh(1.5)) * 0.8 * Math.min(1, i / attack, (out.length - i) / release);
  }
  return out;
}
