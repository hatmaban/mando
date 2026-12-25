// YIN pitch detection. Returns { freq, clarity } or null when no steady note is present.
export function detectPitch(samples, sampleRate, { min = 140, max = 1100, threshold = 0.15, floor = 0.004 } = {}) {
  const maxLag = Math.min(Math.ceil(sampleRate / min), samples.length >> 1);
  const minLag = Math.max(2, Math.floor(sampleRate / max));
  const size = samples.length - maxLag;
  let energy = 0;
  for (let i = 0; i < size; i++) energy += samples[i] * samples[i];
  if (Math.sqrt(energy / size) < floor) return null;

  const diff = new Float32Array(maxLag + 1);
  diff[0] = 1;
  let running = 0;
  for (let lag = 1; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < size; i++) {
      const d = samples[i] - samples[i + lag];
      sum += d * d;
    }
    running += sum;
    diff[lag] = running ? (sum * lag) / running : 1;
  }

  let lag = minLag;
  while (lag < maxLag && diff[lag] >= threshold) lag++;
  if (lag >= maxLag) return null;
  while (lag + 1 < maxLag && diff[lag + 1] < diff[lag]) lag++;

  const a = diff[lag - 1], b = diff[lag], c = diff[lag + 1];
  const bend = a + c - 2 * b;
  const shift = bend > 0 ? (a - c) / (2 * bend) : 0;
  return { freq: sampleRate / (lag + shift), clarity: 1 - b };
}

export const centsBetween = (freq, target) => 1200 * Math.log2(freq / target);
export const median = (list) => [...list].sort((x, y) => x - y)[list.length >> 1];
