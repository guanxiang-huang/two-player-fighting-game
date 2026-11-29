// EMBER CLASH audio: every sound is synthesized live with WebAudio.
// No audio files, no network — the context is created on the first
// player gesture and every call is safe when it is not available.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let noiseBuf = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.4;
      master.connect(ctx.destination);
      const len = ctx.sampleRate * 0.5;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    try {
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* audio is decoration, never fatal */ }
  }

  function noise(dur, vol, filterFreq, type = 'bandpass') {
    if (!ensure() || muted) return;
    try {
      const t0 = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const filt = ctx.createBiquadFilter();
      filt.type = type;
      filt.frequency.value = filterFreq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(master);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch { /* audio is decoration, never fatal */ }
  }

  const SOUNDS = {
    swing() { noise(0.12, 0.25, 1800, 'highpass'); },
    jump() { tone(280, 0.14, 'sine', 0.2, 520); },
    land() { noise(0.08, 0.18, 300, 'lowpass'); },
    hit() { tone(160, 0.1, 'square', 0.3, 70); noise(0.09, 0.35, 900); },
    heavy() { tone(120, 0.18, 'square', 0.4, 45); noise(0.16, 0.45, 600); tone(60, 0.2, 'sine', 0.4, 40); },
    block() { tone(880, 0.07, 'triangle', 0.25, 660); noise(0.05, 0.2, 3200, 'highpass'); },
    special() { tone(220, 0.35, 'sawtooth', 0.22, 990); noise(0.3, 0.15, 2400, 'highpass'); },
    deny() { tone(140, 0.09, 'square', 0.18, 110); },
    ko() { tone(90, 0.7, 'sine', 0.5, 30); noise(0.5, 0.4, 240, 'lowpass'); tone(440, 0.5, 'triangle', 0.12, 110); },
    start() { tone(330, 0.12, 'triangle', 0.25, 330); tone(495, 0.18, 'triangle', 0.25, 495); },
  };

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    play(name) { if (SOUNDS[name]) SOUNDS[name](); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.4;
      return muted;
    },
    get muted() { return muted; },
  };
}
