// Sounds for the app's own notes. Each returns { input, output }.
function space(ctx, seconds, wet, softness) {
  const input = ctx.createGain(), output = ctx.createGain(), level = ctx.createGain();
  const echo = ctx.createConvolver(), soften = ctx.createBiquadFilter();
  const buffer = ctx.createBuffer(2, Math.floor(seconds * ctx.sampleRate), ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / data.length);
  }
  echo.buffer = buffer;
  soften.type = 'lowpass';
  soften.frequency.value = softness;
  level.gain.value = wet;
  input.connect(output);
  input.connect(echo).connect(soften).connect(level).connect(output);
  return { input, output };
}

export const effects = {
  natural(ctx) { const g = ctx.createGain(); return { input: g, output: g }; },
  porch: (ctx) => space(ctx, 0.45, 2.6, 2600),
  hall: (ctx) => space(ctx, 3, 2.4, 4200),
  slap(ctx) {
    const input = ctx.createGain(), output = ctx.createGain(), delay = ctx.createDelay(1), back = ctx.createGain(), level = ctx.createGain();
    delay.delayTime.value = 0.125;
    back.gain.value = 0.18;
    level.gain.value = 0.55;
    input.connect(output);
    input.connect(delay).connect(level).connect(output);
    delay.connect(back).connect(delay);
    return { input, output };
  },
  shimmer(ctx) {
    const input = ctx.createGain(), output = ctx.createGain();
    output.gain.value = 0.75;
    input.connect(output);
    [[0.018, 0.7], [0.027, 1.1]].forEach(([time, rate]) => {
      const delay = ctx.createDelay(0.1), wave = ctx.createOscillator(), depth = ctx.createGain();
      delay.delayTime.value = time;
      wave.frequency.value = rate;
      depth.gain.value = 0.0028;
      wave.connect(depth).connect(delay.delayTime);
      wave.start();
      input.connect(delay).connect(output);
    });
    return { input, output };
  },
  radio(ctx) {
    const input = ctx.createGain(), output = ctx.createGain();
    const low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter(), grit = ctx.createWaveShaper();
    low.type = 'highpass'; low.frequency.value = 520;
    high.type = 'lowpass'; high.frequency.value = 2400;
    grit.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh(((i - 256) / 256) * 5) * 0.6);
    input.connect(low).connect(grit).connect(high).connect(output);
    return { input, output };
  },
  octave(ctx) { const g = ctx.createGain(); g.gain.value = 0.9; return { input: g, output: g, octave: true }; },
};
