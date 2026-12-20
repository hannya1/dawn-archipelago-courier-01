// Procedural sound: a puttering prop engine that follows the throttle,
// a chime through each ring, wind in a dive. No audio files, no network.

export function makeAudio() {
  let ctx = null;
  let engine = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;

  function start() {
    if (ctx) { ctx.resume(); return; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();

    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    const putter = ctx.createOscillator();
    putter.type = 'square';
    putter.frequency.value = 11;
    const putterDepth = ctx.createGain();
    putterDepth.gain.value = 14;
    putter.connect(putterDepth).connect(engine.frequency);
    const muffle = ctx.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.value = 520;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0;
    engine.connect(muffle).connect(engineGain).connect(ctx.destination);
    engine.start();
    putter.start();

    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;
    noise.loop = true;
    const hiss = ctx.createBiquadFilter();
    hiss.type = 'bandpass';
    hiss.frequency.value = 900;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    noise.connect(hiss).connect(windGain).connect(ctx.destination);
    noise.start();
  }

  function update(flight) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    engine.frequency.setTargetAtTime(52 + flight.throttle * 74, t, 0.12);
    engineGain.gain.setTargetAtTime(flight.state === 'flying' ? 0.028 + flight.throttle * 0.03 : 0.0, t, 0.2);
    windGain.gain.setTargetAtTime(Math.min(0.05, flight.speed / 1600), t, 0.25);
  }

  function chime(bright) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    [bright ? 1180 : 880, bright ? 1770 : 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.09, t + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.55);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.09);
      osc.stop(t + i * 0.09 + 0.6);
    });
  }

  function toggle() {
    muted = !muted;
    if (ctx && muted) {
      engineGain.gain.value = 0;
      windGain.gain.value = 0;
    }
    return muted;
  }

  return { start, update, chime, toggle, get muted() { return muted; } };
}
