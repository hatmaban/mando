// A plucked-string tone built from exact partials, so reference notes are in tune.
export function pluckSamples(freq, sampleRate, { seconds = 2.4, pair = false } = {}) {
  const out = new Float32Array(Math.floor(seconds * sampleRate));
  const voices = pair ? [2 ** (-1 / 1200), 2 ** (1 / 1200)] : [1];
  for (const v of voices) {
    for (let n = 1; n <= 12; n++) {
      const f = freq * v * n;
      if (f > sampleRate * 0.45) break;
      const amp = (Math.sin(Math.PI * n * 0.16) / n ** 1.15) / voices.length;
      const step = (2 * Math.PI * f) / sampleRate;
      const decay = Math.exp(-(1.5 + n * 0.75) / sampleRate);
      let env = amp;
      for (let i = 0; i < out.length; i++) {
        out[i] += Math.sin(step * i) * env;
        env *= decay;
      }
    }
  }
  let peak = 0;
  for (const s of out) peak = Math.max(peak, Math.abs(s));
  const attack = Math.floor(sampleRate * 0.002);
  const release = Math.floor(sampleRate * 0.15);
  for (let i = 0; i < out.length; i++) {
    out[i] *= (0.7 / peak) * Math.min(1, i / attack, (out.length - i) / release);
  }
  return out;
}
