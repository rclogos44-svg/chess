/* Tiny synthesized sound effects (no audio files needed). */
(function (global) {
  'use strict';
  let ctx = null;
  let enabled = true;
  function ac() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function knock(t, { freq = 900, q = 1.2, vol = 0.5, dur = 0.07 } = {}) {
    const a = ac(); if (!a) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = a.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(a.destination);
    src.start(a.currentTime + t);
    const o = a.createOscillator(), og = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq / 6, a.currentTime + t);
    og.gain.setValueAtTime(vol * 0.6, a.currentTime + t);
    og.gain.exponentialRampToValueAtTime(0.001, a.currentTime + t + 0.06);
    o.connect(og); og.connect(a.destination);
    o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.07);
  }
  function tone(t, freq, dur, vol = 0.15, type = 'sine') {
    const a = ac(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, a.currentTime + t);
    g.gain.exponentialRampToValueAtTime(vol, a.currentTime + t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t + dur);
    o.connect(g); g.connect(a.destination);
    o.start(a.currentTime + t); o.stop(a.currentTime + t + dur + 0.02);
  }
  const Sound = {
    setEnabled(v) { enabled = v; },
    unlock() { ac(); },
    play(kind) {
      if (!enabled) return;
      try {
        switch (kind) {
          case 'move': knock(0, { freq: 1100, vol: 0.55 }); break;
          case 'capture': knock(0, { freq: 1700, vol: 0.7, q: 0.8 }); knock(0.035, { freq: 800, vol: 0.45 }); break;
          case 'castle': knock(0, { freq: 1100, vol: 0.5 }); knock(0.09, { freq: 1000, vol: 0.5 }); break;
          case 'check': knock(0, { freq: 1200, vol: 0.5 }); tone(0.02, 880, 0.18, 0.12, 'triangle'); break;
          case 'promote': knock(0, { freq: 1100, vol: 0.5 }); tone(0.03, 660, 0.12, 0.1); tone(0.12, 990, 0.18, 0.1); break;
          case 'illegal': tone(0, 160, 0.12, 0.12, 'square'); break;
          case 'start': tone(0, 523, 0.15, 0.1); tone(0.1, 784, 0.25, 0.1); break;
          case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(i * 0.11, f, 0.3, 0.1, 'triangle')); break;
          case 'lose': [392, 330, 262].forEach((f, i) => tone(i * 0.16, f, 0.35, 0.1, 'triangle')); break;
          case 'draw': tone(0, 440, 0.25, 0.1, 'triangle'); tone(0.15, 440, 0.3, 0.1, 'triangle'); break;
          case 'lowtime': tone(0, 1000, 0.08, 0.08, 'square'); break;
        }
      } catch (e) { /* audio is optional */ }
    },
  };
  global.ChessSound = Sound;
})(window);
