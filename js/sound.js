/*
 * Sound effects, synthesised in the browser (no audio files).
 * Piece sounds use modal synthesis: a short contact "click" plus the damped
 * resonances of a wooden piece and board, with slight random variation each play.
 * Feedback sounds (brilliant, great, blunder…) and checkmate are bell-like jingles.
 */
(function (global) {
  'use strict';
  let ctx = null, master = null;
  let enabled = true, volume = 0.9;
  const cache = new Map();

  function ac() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume;
      // gentle compressor keeps layered sounds clean
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.1;
      master.connect(comp); comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // ---------- synthesis helpers (write into Float32Array) ----------
  let seed = 12345;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };

  function modes(buf, sr, t0, list, gain, pitch) {
    const i0 = Math.floor(t0 * sr);
    for (const [f0, a, decay] of list) {
      const f = f0 * (pitch || 1), w = 2 * Math.PI * f / sr, ph = Math.random() * 6.28;
      const n = Math.min(buf.length - i0, Math.floor(decay * 7 * sr));
      const k = Math.exp(-1 / (decay * sr));
      let env = 1;
      for (let i = 0; i < n; i++) {
        const att = i < sr * 0.0006 ? i / (sr * 0.0006) : 1;
        buf[i0 + i] += gain * a * Math.sin(w * i + ph) * env * att;
        env *= k;
      }
    }
  }
  // filtered noise burst (one-pole low-pass + high-pass)
  function noise(buf, sr, t0, decay, gain, lp, hp) {
    const i0 = Math.floor(t0 * sr), n = Math.min(buf.length - i0, Math.floor(decay * 8 * sr));
    const k = Math.exp(-1 / (decay * sr));
    const al = 1 - Math.exp(-2 * Math.PI * (lp || 6000) / sr), ah = Math.exp(-2 * Math.PI * (hp || 200) / sr);
    let env = 1, l = 0, hpPrevIn = 0, hpOut = 0;
    for (let i = 0; i < n; i++) {
      l += al * (rnd() - l);
      hpOut = ah * (hpOut + l - hpPrevIn); hpPrevIn = l;
      buf[i0 + i] += gain * hpOut * env;
      env *= k;
    }
  }
  function bell(buf, sr, t0, f, gain, decay) {
    modes(buf, sr, t0, [[f, 1, decay], [f * 2.0, 0.45, decay * 0.6], [f * 2.76, 0.25, decay * 0.4], [f * 4.07, 0.12, decay * 0.25], [f * 5.4, 0.06, decay * 0.15]], gain);
  }
  function soft(buf, sr, t0, f, gain, decay) { // mellow tone (sine + octave)
    modes(buf, sr, t0, [[f, 1, decay], [f * 2, 0.2, decay * 0.5], [f * 3, 0.05, decay * 0.3]], gain);
  }
  function boom(buf, sr, t0, f0, f1, gain, decay) { // pitch-dropping low thump
    const i0 = Math.floor(t0 * sr), n = Math.min(buf.length - i0, Math.floor(decay * 6 * sr));
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, f = f1 + (f0 - f1) * Math.exp(-t / 0.05);
      ph += 2 * Math.PI * f / sr;
      const att = i < sr * 0.002 ? i / (sr * 0.002) : 1;
      buf[i0 + i] += gain * Math.sin(ph) * Math.exp(-t / decay) * att;
    }
  }
  function swell(buf, sr, t0, dur, gain, lp) { // airy whoosh that fades in and out
    const i0 = Math.floor(t0 * sr), n = Math.min(buf.length - i0, Math.floor(dur * sr));
    const al = 1 - Math.exp(-2 * Math.PI * lp / sr);
    let l = 0;
    for (let i = 0; i < n; i++) {
      l += al * (rnd() - l);
      const x = i / n, env = Math.sin(Math.PI * Math.pow(x, 0.6)) ** 2;
      buf[i0 + i] += gain * l * env;
    }
  }

  // Biquad band-pass filtered noise burst (the "contact" transient of wood on wood).
  function contact(buf, sr, t0, fc, q, decay, gain, lpMul) {
    const i0 = Math.floor(t0 * sr), n = Math.min(buf.length - i0, Math.floor(decay * 9 * sr));
    const w0 = 2 * Math.PI * fc / sr, alpha = Math.sin(w0) / (2 * q), cw = Math.cos(w0);
    const a0 = 1 + alpha, b0 = alpha / a0, b2 = -alpha / a0, a1 = -2 * cw / a0, a2 = (1 - alpha) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, l1 = 0, l2 = 0;
    const k = Math.exp(-1 / (decay * sr));
    const al = 1 - Math.exp(-2 * Math.PI * Math.min(fc * (lpMul || 2.2), 9000) / sr);
    let env = 1;
    for (let i = 0; i < n; i++) {
      const x = rnd() * env;
      const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      l1 += al * (y - l1); l2 += al * (l1 - l2); // gentle 2-pole low-pass: no hiss
      buf[i0 + i] += gain * l2;
      env *= k;
    }
  }

  /*
   * A wooden piece hitting wood. Modelled on measurements of real recordings:
   * a very short band-limited contact burst, then a dense cluster of short-lived,
   * inharmonic body resonances (mostly 400-1000 Hz, a few around 1.2-1.6 kHz),
   * a faint low board thump, and almost nothing above ~3 kHz.
   */
  function woodHit(b, sr, t, g, o) {
    o = o || {};
    const lo = o.lo || 420, hi = o.hi || 980, n = o.n || 16;
    contact(b, sr, t, o.fc || 820, o.q || 0.8, o.click || 0.0012, 4 * g, o.lp);
    const list = [];
    for (let i = 0; i < n; i++) {
      const f = lo * Math.pow(hi / lo, (i + 0.5 + rnd() * 0.45) / n);
      list.push([f, 0.55 + 0.45 * Math.abs(rnd()), (o.decay || 0.0055) * (0.7 + 0.6 * Math.abs(rnd())) * Math.pow(600 / f, 0.3)]);
    }
    for (let i = 0; i < (o.nHigh || 3); i++) {
      const f = (o.highLo || 1300) * (1 + 0.3 * i / 2 + 0.04 * rnd());
      list.push([f, 0.3 * (o.bright || 1), 0.003 + 0.002 * Math.abs(rnd())]);
    }
    modes(b, sr, t, list, (o.body || 0.09) * g);
    boom(b, sr, t, o.thump || 85, 50, (o.thumpGain || 0.06) * g, 0.018);
  }
  // Standard piece placement
  function knock(b, sr, t, g, pitch) {
    const p = pitch || 1;
    woodHit(b, sr, t, g, { lo: 430 * p, hi: 950 * p, fc: 700 * p, click: 0.0009, highLo: 1350 * p, nHigh: 0, bright: 0.3, body: 0.09, thumpGain: 0.015, q: 1.3, lp: 1.5, decay: 0.0042 });
  }
  // Piece striking another piece: brighter, higher contact, then it lands on the board
  function clack(b, sr, t, g) {
    woodHit(b, sr, t, g, { lo: 780, hi: 1650, n: 18, fc: 1200, click: 0.0012, bright: 1.1, highLo: 1400, decay: 0.006, body: 0.13, thump: 110, thumpGain: 0.04 });
  }

  const N = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI note -> Hz

  const RECIPES = {
    move: { len: 0.22, lvl: 0.9, fn(b, sr) { knock(b, sr, 0, 1); } },
    capture: { len: 0.3, lvl: 0.95, fn(b, sr) { clack(b, sr, 0, 1); knock(b, sr, 0.032, 0.6, 1.05); } },
    castle: { len: 0.4, lvl: 0.85, fn(b, sr) { knock(b, sr, 0, 0.95); knock(b, sr, 0.15, 0.8, 1.08); } },
    check: { len: 0.7, lvl: 0.8, fn(b, sr) { knock(b, sr, 0, 1); bell(b, sr, 0.05, N(88), 0.16, 0.18); bell(b, sr, 0.13, N(95), 0.13, 0.25); } },
    promote: { len: 0.8, lvl: 0.8, fn(b, sr) { knock(b, sr, 0, 0.9); [84, 88, 91, 96].forEach((n, i) => bell(b, sr, 0.06 + i * 0.06, N(n), 0.12, 0.25)); } },
    checkmate: {
      len: 2.6, lvl: 0.95,
      fn(b, sr) {
        knock(b, sr, 0, 1.2, 0.85);
        boom(b, sr, 0.01, 120, 48, 0.9, 0.45);
        noise(b, sr, 0.01, 0.12, 0.25, 900, 40);
        // triumphant chord, then a sparkle on top
        [60, 64, 67, 72].forEach((n, i) => bell(b, sr, 0.18 + i * 0.07, N(n), 0.2, 1.1));
        [76, 79, 84].forEach((n, i) => bell(b, sr, 0.5 + i * 0.05, N(n), 0.12, 0.9));
        swell(b, sr, 0.25, 1.4, 0.08, 3000);
        [88, 91, 96, 100].forEach((n, i) => bell(b, sr, 0.7 + i * 0.09, N(n), 0.05, 0.6));
      },
    },
    start: { len: 0.9, lvl: 0.55, fn(b, sr) { bell(b, sr, 0, N(79), 0.25, 0.35); bell(b, sr, 0.14, N(84), 0.25, 0.6); } },
    win: { len: 1.6, lvl: 0.6, fn(b, sr) { [72, 76, 79, 84, 88].forEach((n, i) => bell(b, sr, i * 0.09, N(n), 0.2, 0.7)); swell(b, sr, 0.1, 1.0, 0.06, 2500); } },
    lose: { len: 1.4, lvl: 0.55, fn(b, sr) { [69, 65, 62].forEach((n, i) => soft(b, sr, i * 0.18, N(n), 0.3, 0.5)); } },
    draw: { len: 1.2, lvl: 0.55, fn(b, sr) { bell(b, sr, 0, N(76), 0.22, 0.45); bell(b, sr, 0.18, N(76), 0.22, 0.6); } },
    illegal: { len: 0.25, lvl: 0.45, fn(b, sr) { modes(b, sr, 0, [[150, 1, 0.05], [300, 0.5, 0.04], [450, 0.3, 0.03]], 0.6); } },
    lowtime: { len: 0.15, lvl: 0.35, fn(b, sr) { bell(b, sr, 0, N(93), 0.3, 0.05); } },
    // ---- move feedback ----
    brilliant: {
      len: 2.4, lvl: 0.85,
      fn(b, sr) {
        // shimmering rising arpeggio, a warm chord underneath and a sparkle tail
        swell(b, sr, 0, 0.9, 0.12, 5000);
        [76, 80, 83, 88, 92, 95, 100].forEach((n, i) => bell(b, sr, 0.05 + i * 0.055, N(n), 0.2 - i * 0.015, 0.6));
        [64, 68, 71, 76].forEach((n) => soft(b, sr, 0.36, N(n), 0.11, 1.1));
        for (let i = 0; i < 14; i++) bell(b, sr, 0.55 + i * 0.07 + Math.random() * 0.03, N(96 + ((i * 5) % 12)), 0.05 * (1 - i / 16), 0.25);
      },
    },
    great: {
      len: 1.4, lvl: 0.75,
      fn(b, sr) {
        bell(b, sr, 0, N(81), 0.25, 0.5);
        bell(b, sr, 0.11, N(88), 0.25, 0.8);
        soft(b, sr, 0.11, N(69), 0.12, 0.8);
        swell(b, sr, 0.05, 0.6, 0.05, 4000);
      },
    },
    best: { len: 0.7, lvl: 0.45, fn(b, sr) { bell(b, sr, 0, N(84), 0.25, 0.35); bell(b, sr, 0.07, N(91), 0.15, 0.4); } },
    book: { len: 0.5, lvl: 0.35, fn(b, sr) { soft(b, sr, 0, N(79), 0.3, 0.2); } },
    inaccuracy: { len: 0.5, lvl: 0.4, fn(b, sr) { soft(b, sr, 0, N(74), 0.3, 0.18); soft(b, sr, 0.09, N(72), 0.25, 0.22); } },
    mistake: { len: 0.7, lvl: 0.5, fn(b, sr) { soft(b, sr, 0, N(71), 0.3, 0.22); soft(b, sr, 0.12, N(66), 0.3, 0.32); } },
    miss: { len: 0.7, lvl: 0.5, fn(b, sr) { soft(b, sr, 0, N(69), 0.3, 0.15); soft(b, sr, 0.1, N(69), 0.25, 0.15); soft(b, sr, 0.2, N(64), 0.25, 0.3); } },
    blunder: {
      len: 1.3, lvl: 0.65,
      fn(b, sr) {
        soft(b, sr, 0, N(62), 0.35, 0.3); soft(b, sr, 0.0, N(62) * 1.01, 0.2, 0.3);
        soft(b, sr, 0.22, N(56), 0.35, 0.6); soft(b, sr, 0.22, N(56) * 0.99, 0.2, 0.6);
        boom(b, sr, 0.22, 110, 55, 0.4, 0.25);
      },
    },
  };

  // ===================================================================
  // Sound styles: each style is its own sound pack for the jingles.
  // Piece sounds (move/capture/castle) always stay wooden.
  // ===================================================================

  // generic oscillator: fFn(t) -> Hz, envFn(t) -> 0..1, wave: sine | square | tri
  function osc(b, sr, t0, dur, g, fFn, envFn, wave) {
    const i0 = Math.floor(t0 * sr), n = Math.min(b.length - i0, Math.floor(dur * sr));
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      ph += fFn(t) / sr;
      const p = ph % 1;
      const v = wave === 'square' ? (p < 0.5 ? 1 : -1) : wave === 'tri' ? 4 * Math.abs(p - 0.5) - 1 : Math.sin(2 * Math.PI * p);
      b[i0 + i] += g * v * envFn(t);
    }
  }
  const envAD = (att, dec, dur) => (t) => Math.min(1, t / att) * Math.exp(-t / dec) * (dur && t > dur ? Math.max(0, 1 - (t - dur) / 0.02) : 1);
  const hz = (m) => N(m);

  // ---------- Arcade (8-bit) ----------
  const blip = (b, sr, t, m, dur, g, wave) => osc(b, sr, t, dur + 0.02, 0.22 * g, () => hz(m), envAD(0.002, 1, dur), wave || 'square');
  const sweep = (b, sr, t, f0, f1, dur, g, wave) => osc(b, sr, t, dur, 0.22 * g, (x) => f0 * Math.pow(f1 / f0, x / dur), envAD(0.002, dur * 0.8, dur), wave || 'square');
  function crunch(b, sr, t, dur, g) { noise(b, sr, t, dur / 3, 0.9 * g, 2500, 60); }
  const ARCADE = {
    start: [0.6, (b, sr) => [72, 76, 79, 84].forEach((m, i) => blip(b, sr, i * 0.07, m, i === 3 ? 0.25 : 0.06, 1))],
    win: [1.3, (b, sr) => { [67, 72, 76, 79, 84, 88].forEach((m, i) => blip(b, sr, i * 0.08, m, 0.07, 1)); blip(b, sr, 0.5, 84, 0.5, 1); blip(b, sr, 0.5, 88, 0.5, 0.7); blip(b, sr, 0.5, 60, 0.5, 0.8, 'tri'); }],
    lose: [1.3, (b, sr) => osc(b, sr, 0, 1.2, 0.22, (x) => 600 * Math.pow(0.22, x / 1.2) * (1 + 0.04 * Math.sin(2 * Math.PI * 9 * x)), envAD(0.002, 0.9, 1.1), 'square')],
    draw: [0.6, (b, sr) => { blip(b, sr, 0, 76, 0.08, 1); blip(b, sr, 0.14, 76, 0.08, 1); blip(b, sr, 0.28, 64, 0.2, 0.9, 'tri'); }],
    check: [0.5, (b, sr) => { knock(b, sr, 0, 1); blip(b, sr, 0.04, 91, 0.05, 0.6); blip(b, sr, 0.11, 91, 0.05, 0.6); }],
    promote: [0.7, (b, sr) => { knock(b, sr, 0, 0.9); for (let i = 0; i < 10; i++) blip(b, sr, 0.04 + i * 0.03, 60 + i * 3, 0.03, 0.7); }],
    checkmate: [2.2, (b, sr) => { knock(b, sr, 0, 1.2, 0.85); crunch(b, sr, 0.02, 0.5, 1); boom(b, sr, 0.02, 140, 45, 0.8, 0.3);
      [72, 72, 72, 72, 68, 70, 72].forEach((m, i) => blip(b, sr, 0.35 + [0, 0.1, 0.2, 0.3, 0.45, 0.6, 0.75][i], m, i === 6 ? 0.8 : 0.08, 1));
      blip(b, sr, 1.1, 48, 0.8, 0.8, 'tri'); }],
    brilliant: [1.4, (b, sr) => { blip(b, sr, 0, 83, 0.07, 1); blip(b, sr, 0.07, 88, 0.25, 1); // coin
      [88, 91, 100, 96, 98, 103].forEach((m, i) => blip(b, sr, 0.4 + i * 0.09, m, 0.08, 0.9)); }], // 1-up
    great: [0.6, (b, sr) => { blip(b, sr, 0, 83, 0.07, 1); blip(b, sr, 0.07, 88, 0.35, 1); }],
    best: [0.3, (b, sr) => blip(b, sr, 0, 88, 0.07, 0.8)],
    book: [0.25, (b, sr) => blip(b, sr, 0, 79, 0.05, 0.6, 'tri')],
    inaccuracy: [0.35, (b, sr) => sweep(b, sr, 0, 330, 220, 0.18, 0.9)],
    mistake: [0.5, (b, sr) => { blip(b, sr, 0, 64, 0.1, 1); blip(b, sr, 0.14, 58, 0.2, 1); }],
    miss: [0.6, (b, sr) => { noise(b, sr, 0, 0.05, 0.3, 4000, 800); sweep(b, sr, 0.05, 500, 180, 0.3, 0.8, 'tri'); }],
    blunder: [1.1, (b, sr) => { sweep(b, sr, 0, 1200, 70, 0.7, 1); crunch(b, sr, 0.55, 0.45, 0.8); }],
    lowtime: [0.12, (b, sr) => blip(b, sr, 0, 93, 0.04, 0.7)],
  };

  // ---------- Bubbles (water drops & pops) ----------
  const drop = (b, sr, t, f, g) => osc(b, sr, t, 0.12, 0.6 * g, (x) => f * (1 + 1.2 * Math.min(1, x / 0.03)), envAD(0.001, 0.035), 'sine');
  const bloop = (b, sr, t, f, g, dur) => osc(b, sr, t, (dur || 0.25) + 0.05, 0.7 * g, (x) => f * Math.pow(0.45, x / (dur || 0.25)), envAD(0.004, (dur || 0.25) * 0.6), 'sine');
  const pop = (b, sr, t, g) => { noise(b, sr, t, 0.003, 0.8 * g, 3000, 400); drop(b, sr, t, 900, 0.5 * g); };
  const BUBBLES = {
    start: [0.6, (b, sr) => { drop(b, sr, 0, 520, 1); drop(b, sr, 0.12, 780, 1); }],
    win: [1.3, (b, sr) => { [440, 560, 660, 880, 1100].forEach((f, i) => drop(b, sr, i * 0.09, f, 1)); swell(b, sr, 0.1, 0.9, 0.05, 1500); }],
    lose: [1.2, (b, sr) => { bloop(b, sr, 0, 500, 0.9); bloop(b, sr, 0.3, 380, 0.9, 0.5); }],
    draw: [0.7, (b, sr) => { drop(b, sr, 0, 600, 1); drop(b, sr, 0.18, 600, 0.8); }],
    check: [0.5, (b, sr) => { knock(b, sr, 0, 1); drop(b, sr, 0.05, 1100, 0.7); }],
    promote: [0.7, (b, sr) => { knock(b, sr, 0, 0.9); [500, 700, 950, 1250].forEach((f, i) => drop(b, sr, 0.05 + i * 0.05, f, 0.8)); }],
    checkmate: [2.4, (b, sr) => { knock(b, sr, 0, 1.2, 0.85); boom(b, sr, 0.01, 110, 40, 0.8, 0.4); swell(b, sr, 0.02, 0.9, 0.25, 1800);
      for (let i = 0; i < 16; i++) drop(b, sr, 0.25 + i * 0.06 + Math.random() * 0.03, 400 + Math.random() * 1100, 0.9 - i * 0.04); }],
    brilliant: [1.8, (b, sr) => { swell(b, sr, 0, 1.1, 0.07, 3500);
      for (let i = 0; i < 14; i++) drop(b, sr, i * 0.055, [523, 587, 659, 784, 880, 1047, 1175, 1319][i % 8] * (i > 7 ? 1.5 : 1), 1 - i * 0.04);
      pop(b, sr, 0.85, 0.8); }],
    great: [0.7, (b, sr) => [600, 800, 1100].forEach((f, i) => drop(b, sr, i * 0.08, f, 1))],
    best: [0.3, (b, sr) => drop(b, sr, 0, 900, 0.9)],
    book: [0.25, (b, sr) => drop(b, sr, 0, 650, 0.6)],
    inaccuracy: [0.4, (b, sr) => bloop(b, sr, 0, 700, 0.6, 0.15)],
    mistake: [0.6, (b, sr) => { bloop(b, sr, 0, 600, 0.8, 0.18); bloop(b, sr, 0.18, 450, 0.8, 0.25); }],
    miss: [0.6, (b, sr) => { pop(b, sr, 0, 0.8); bloop(b, sr, 0.08, 520, 0.7, 0.3); }],
    blunder: [1.2, (b, sr) => { bloop(b, sr, 0, 380, 1, 0.8); boom(b, sr, 0.05, 90, 35, 0.6, 0.35); }],
    lowtime: [0.12, (b, sr) => drop(b, sr, 0, 1300, 0.6)],
  };

  // ---------- Wooden percussion ----------
  const woodblock = (b, sr, t, f, g) => { contact(b, sr, t, f * 1.2, 1.2, 0.001, 1.2 * g); modes(b, sr, t, [[f, 1, 0.035], [f * 2.71, 0.35, 0.015]], 0.5 * g); };
  const logdrum = (b, sr, t, m, g, dec) => { const f = hz(m); osc(b, sr, t, (dec || 0.3) * 3, 0.55 * g, (x) => f * (1 + 0.25 * Math.exp(-x / 0.015)), envAD(0.002, dec || 0.3), 'sine'); modes(b, sr, t, [[f * 2.32, 0.25, 0.06], [f * 3.9, 0.1, 0.03]], 0.4 * g); contact(b, sr, t, f * 3, 1, 0.001, 0.4 * g); };
  const shaker = (b, sr, t, dur, g) => { const i0 = Math.floor(t * sr), n = Math.floor(dur * sr); const tmp = new Float32Array(n); noise(tmp, sr, 0, dur, 1, 9000, 4500); for (let i = 0; i < n && i0 + i < b.length; i++) b[i0 + i] += 0.5 * g * tmp[i] * Math.sin(Math.PI * i / n); };
  const PENTA = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
  const WOODEN = {
    start: [0.5, (b, sr) => { woodblock(b, sr, 0, 1800, 1); woodblock(b, sr, 0.12, 2400, 1); }],
    win: [1.4, (b, sr) => { [60, 64, 67, 72].forEach((m, i) => logdrum(b, sr, i * 0.11, m, 1, 0.25)); logdrum(b, sr, 0.45, 76, 1, 0.6); shaker(b, sr, 0.3, 0.5, 0.6); }],
    lose: [1.3, (b, sr) => { logdrum(b, sr, 0, 64, 1, 0.3); logdrum(b, sr, 0.22, 60, 1, 0.3); logdrum(b, sr, 0.44, 55, 1, 0.7); }],
    draw: [0.8, (b, sr) => { logdrum(b, sr, 0, 67, 1, 0.25); logdrum(b, sr, 0.2, 67, 0.9, 0.4); }],
    check: [0.45, (b, sr) => { knock(b, sr, 0, 1); woodblock(b, sr, 0.06, 2600, 0.6); }],
    promote: [0.7, (b, sr) => { knock(b, sr, 0, 0.9); [67, 72, 76, 79].forEach((m, i) => logdrum(b, sr, 0.06 + i * 0.06, m + 12, 0.6, 0.15)); }],
    checkmate: [2.4, (b, sr) => { knock(b, sr, 0, 1.2, 0.85);
      for (let i = 0; i < 14; i++) woodblock(b, sr, 0.1 + i * 0.035 * (1 - i / 30), 900 + i * 40, 0.25 + i * 0.05); // drum roll
      logdrum(b, sr, 0.62, 43, 1.4, 0.9); boom(b, sr, 0.62, 120, 40, 0.9, 0.5); logdrum(b, sr, 0.62, 55, 0.8, 0.8); shaker(b, sr, 0.62, 0.8, 0.8); }],
    brilliant: [1.6, (b, sr) => { PENTA.forEach((m, i) => woodblock(b, sr, i * 0.04, hz(m + 12), 0.5 + i * 0.04));
      logdrum(b, sr, 0.46, 72, 1.1, 0.6); logdrum(b, sr, 0.46, 79, 0.8, 0.6); shaker(b, sr, 0.4, 0.7, 0.9); }],
    great: [0.8, (b, sr) => { logdrum(b, sr, 0, 67, 1, 0.2); logdrum(b, sr, 0.12, 74, 1, 0.45); woodblock(b, sr, 0.12, 2200, 0.5); }],
    best: [0.3, (b, sr) => woodblock(b, sr, 0, 2100, 1)],
    book: [0.25, (b, sr) => woodblock(b, sr, 0, 1400, 0.7)],
    inaccuracy: [0.4, (b, sr) => logdrum(b, sr, 0, 62, 0.8, 0.18)],
    mistake: [0.6, (b, sr) => { logdrum(b, sr, 0, 62, 0.9, 0.18); logdrum(b, sr, 0.15, 57, 0.9, 0.3); }],
    miss: [0.6, (b, sr) => { woodblock(b, sr, 0, 1500, 0.7); woodblock(b, sr, 0.09, 1500, 0.5); logdrum(b, sr, 0.2, 55, 0.8, 0.25); }],
    blunder: [1.2, (b, sr) => { logdrum(b, sr, 0, 50, 1.2, 0.4); logdrum(b, sr, 0.3, 43, 1.3, 0.7); boom(b, sr, 0.3, 90, 35, 0.6, 0.4); }],
    lowtime: [0.12, (b, sr) => woodblock(b, sr, 0, 2600, 0.8)],
  };

  // ---------- Piano ----------
  function piano(b, sr, t, m, dur, g) {
    const f = hz(m), d = Math.max(0.35, dur * 1.4), list = [];
    for (let n = 1; n <= 8; n++) {
      const fn = f * n * Math.sqrt(1 + 0.0004 * n * n);
      if (fn > 12000) break;
      const a = (n === 1 ? 1 : 0.55 / Math.pow(n, 1.1));
      list.push([fn, a, d / (1 + 0.35 * (n - 1))]);
      if (n <= 3) list.push([fn * 1.0016, a * 0.45, d / (1 + 0.35 * (n - 1))]);
    }
    contact(b, sr, t, Math.min(f * 3, 5000), 0.9, 0.0012, 0.25 * g);
    modes(b, sr, t, list, 0.38 * g);
  }
  const chord = (b, sr, t, notes, dur, g, roll) => notes.forEach((m, i) => piano(b, sr, t + i * (roll || 0), m, dur, g));
  const WHITE = [0, 2, 4, 5, 7, 9, 11];
  const PIANO = {
    start: [1.0, (b, sr) => { chord(b, sr, 0, [48, 55], 0.8, 0.8); piano(b, sr, 0.15, 72, 0.6, 0.8); }],
    win: [1.8, (b, sr) => { [60, 64, 67, 72, 76].forEach((m, i) => piano(b, sr, i * 0.08, m, 0.4, 0.8)); chord(b, sr, 0.42, [48, 60, 64, 67, 72, 79], 1.2, 0.7, 0.012); }],
    lose: [1.8, (b, sr) => { [69, 64, 60, 57].forEach((m, i) => piano(b, sr, i * 0.18, m, 0.5, 0.8)); chord(b, sr, 0.72, [45, 52, 57, 60], 1.0, 0.6); }],
    draw: [1.3, (b, sr) => { chord(b, sr, 0, [53, 60, 65, 67], 0.6, 0.7); chord(b, sr, 0.45, [48, 60, 64, 67], 0.8, 0.7); }],
    check: [0.6, (b, sr) => { knock(b, sr, 0, 1); piano(b, sr, 0.05, 86, 0.2, 0.6); }],
    promote: [0.8, (b, sr) => { knock(b, sr, 0, 0.9); [72, 76, 79, 84].forEach((m, i) => piano(b, sr, 0.05 + i * 0.05, m, 0.25, 0.6)); }],
    checkmate: [2.8, (b, sr) => { knock(b, sr, 0, 1.2, 0.85); boom(b, sr, 0.01, 100, 45, 0.5, 0.4);
      chord(b, sr, 0.2, [43, 55, 59, 62, 65], 0.5, 0.7, 0.01); // G7
      chord(b, sr, 0.75, [36, 48, 55, 60, 64, 67, 72, 76], 1.8, 0.75, 0.015); }], // C major, big
    brilliant: [2.0, (b, sr) => { let i = 0; // glissando up the white keys
      for (let oct = 72; oct < 96; oct += 12) for (const w of WHITE) { piano(b, sr, i * 0.022, oct + w, 0.15, 0.35 + i * 0.015); i++; }
      chord(b, sr, i * 0.022 + 0.02, [60, 64, 67, 71, 74, 84, 96], 1.3, 0.7, 0.008); }], // Cmaj9
    great: [1.1, (b, sr) => chord(b, sr, 0, [67, 71, 74, 79, 83], 0.7, 0.8, 0.045)],
    best: [0.6, (b, sr) => { piano(b, sr, 0, 79, 0.3, 0.7); piano(b, sr, 0.07, 83, 0.4, 0.7); }],
    book: [0.4, (b, sr) => piano(b, sr, 0, 74, 0.25, 0.5)],
    inaccuracy: [0.6, (b, sr) => { piano(b, sr, 0, 71, 0.2, 0.7); piano(b, sr, 0.12, 69, 0.3, 0.6); }],
    mistake: [0.9, (b, sr) => chord(b, sr, 0, [57, 60, 64], 0.6, 0.7, 0.03)], // A minor
    miss: [0.8, (b, sr) => { piano(b, sr, 0, 72, 0.15, 0.7); piano(b, sr, 0.15, 71, 0.5, 0.7); }],
    blunder: [1.4, (b, sr) => { chord(b, sr, 0, [36, 37, 42, 43], 1.0, 0.9); piano(b, sr, 0.35, 30, 0.8, 0.8); }], // low dissonant cluster
    lowtime: [0.15, (b, sr) => piano(b, sr, 0, 93, 0.06, 0.6)],
  };

  const KITS = { arcade: ARCADE, soft: BUBBLES, wood: WOODEN, piano: PIANO };
  const STYLES = ['classic', 'wood', 'piano', 'arcade', 'soft'];
  let style = 'wood';
  const PIECE_SOUNDS = { move: 1, capture: 1, castle: 1, illegal: 1 };
  const LOUD = { checkmate: 0.9, brilliant: 0.9, lowtime: 0.4, book: 0.4, best: 0.55 };

  function renderStyled(kind, st, sr) {
    const [len, fn] = KITS[st][kind];
    const data = new Float32Array(Math.floor(len * sr));
    fn(data, sr);
    return { data, lvl: LOUD[kind] || 0.7 };
  }

  function getBuffer(kind) {
    const a = ac(); if (!a) return null;
    const useStyle = style !== 'classic' && !PIECE_SOUNDS[kind] && KITS[style] && KITS[style][kind];
    const key = (useStyle ? style : 'classic') + ':' + kind;
    if (cache.has(key)) return cache.get(key);
    const sr = a.sampleRate;
    let data, lvl;
    if (useStyle) ({ data, lvl } = renderStyled(kind, style, sr));
    else {
      const r = RECIPES[kind]; if (!r) return null;
      data = new Float32Array(Math.floor(r.len * sr));
      r.fn(data, sr);
      lvl = r.lvl;
    }
    const len = data.length;
    let peak = 0;
    for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(data[i]));
    const g = peak > 0 ? lvl / peak : 1;
    const fade = Math.floor(0.02 * sr);
    for (let i = 0; i < len; i++) data[i] *= g * (i > len - fade ? (len - i) / fade : 1);
    const buf = a.createBuffer(1, len, sr);
    buf.getChannelData(0).set(data);
    cache.set(key, buf);
    return buf;
  }

  const VARY = { move: 1, capture: 1, castle: 1, check: 0.4 }; // per-play pitch variation

  const Sound = {
    kinds: Object.keys(RECIPES),
    styles: STYLES,
    setStyle(v) { if (STYLES.includes(v)) style = v; },
    getStyle() { return style; },
    setEnabled(v) { enabled = v; },
    isEnabled() { return enabled; },
    setVolume(v) { volume = v; if (master) master.gain.value = v; },
    unlock() {
      const a = ac();
      if (a && !cache.size) setTimeout(() => ['move', 'capture', 'castle', 'check'].forEach(getBuffer), 0);
    },
    play(kind, force) {
      if (!enabled && !force) return;
      try {
        const a = ac(); if (!a) return;
        const buf = getBuffer(kind); if (!buf) return;
        const src = a.createBufferSource();
        src.buffer = buf;
        const v = VARY[kind] || 0;
        if (v) src.playbackRate.value = 1 + (Math.random() * 2 - 1) * 0.035 * v;
        const g = a.createGain();
        g.gain.value = v ? 0.9 + Math.random() * 0.1 : 1;
        src.connect(g); g.connect(master);
        src.start();
      } catch (e) { /* audio is optional */ }
    },
  };
  global.ChessSound = Sound;
})(window);
