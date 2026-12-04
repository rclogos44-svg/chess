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
  // Sound styles for the jingles (piece sounds always stay wooden).
  // Each style is an instrument; every jingle is a short phrase of notes.
  // ===================================================================
  const INSTRUMENTS = {
    // warm wooden marimba bar: fundamental + its characteristic ~4x and ~9x partials, soft mallet
    wood(b, sr, t, m, dur, g) {
      const f = N(m), dec = Math.max(0.12, dur * 0.55);
      contact(b, sr, t, Math.min(f * 2.5, 4000), 1, 0.0015, 0.35 * g);
      modes(b, sr, t, [[f, 1, dec], [f * 3.93, 0.3, dec * 0.22], [f * 9.2, 0.07, dec * 0.08]], 0.5 * g);
    },
    // piano: slightly inharmonic partials, two detuned strings, hammer knock
    piano(b, sr, t, m, dur, g) {
      const f = N(m), d = Math.max(0.35, dur * 1.4), list = [];
      for (let n = 1; n <= 8; n++) {
        const fn = f * n * Math.sqrt(1 + 0.0004 * n * n);
        if (fn > 12000) break;
        const a = (n === 1 ? 1 : 0.55 / Math.pow(n, 1.1));
        list.push([fn, a, d / (1 + 0.35 * (n - 1))]);
        if (n <= 3) list.push([fn * 1.0016, a * 0.45, d / (1 + 0.35 * (n - 1))]);
      }
      contact(b, sr, t, Math.min(f * 3, 5000), 0.9, 0.0012, 0.25 * g);
      modes(b, sr, t, list, 0.38 * g);
    },
    // 8-bit style square wave with a little pitch blip at the start
    arcade(b, sr, t, m, dur, g) {
      const f0 = N(m), i0 = Math.floor(t * sr), n = Math.min(b.length - i0, Math.floor((dur + 0.05) * sr));
      let ph = 0;
      for (let i = 0; i < n; i++) {
        const tt = i / sr;
        const f = f0 * (1 + 0.06 * Math.exp(-tt / 0.012));
        ph += f / sr;
        const sq = (ph % 1) < 0.5 ? 1 : -1;
        const env = Math.min(1, tt / 0.002) * (tt < dur ? 1 - 0.35 * (tt / dur) : Math.max(0, 0.65 * (1 - (tt - dur) / 0.05)));
        b[i0 + i] += 0.16 * g * sq * env;
      }
    },
    // gentle sine "pops" with a soft attack
    soft(b, sr, t, m, dur, g) {
      const f = N(m - 12), i0 = Math.floor(t * sr), n = Math.min(b.length - i0, Math.floor((dur * 1.2 + 0.1) * sr));
      let ph = 0;
      for (let i = 0; i < n; i++) {
        const tt = i / sr;
        ph += 2 * Math.PI * f * (1 + 0.02 * Math.exp(-tt / 0.02)) / sr;
        const env = Math.min(1, tt / 0.006) * Math.exp(-tt / Math.max(0.08, dur * 0.6));
        b[i0 + i] += 0.5 * g * (Math.sin(ph) + 0.15 * Math.sin(2 * ph)) * env;
      }
    },
  };
  // extra shimmer for brilliant / checkmate, per style
  const SPARKLE = {
    wood(b, sr, t) { for (let i = 0; i < 10; i++) INSTRUMENTS.wood(b, sr, t + i * 0.045, 96 + [0, 4, 7, 12, 7, 4, 0, 4, 7, 12][i], 0.15, 0.35 * (1 - i / 12)); },
    piano(b, sr, t) { for (let i = 0; i < 8; i++) INSTRUMENTS.piano(b, sr, t + i * 0.06, 96 + [0, 4, 7, 11, 12, 11, 7, 12][i], 0.2, 0.25 * (1 - i / 10)); },
    arcade(b, sr, t) { for (let i = 0; i < 12; i++) INSTRUMENTS.arcade(b, sr, t + i * 0.035, 84 + [0, 4, 7, 12, 16, 19, 24, 19, 16, 12, 16, 24][i], 0.03, 0.5 * (1 - i / 14)); },
    soft(b, sr, t) { for (let i = 0; i < 6; i++) INSTRUMENTS.soft(b, sr, t + i * 0.08, 100 + [0, 4, 7, 12, 7, 12][i], 0.15, 0.3 * (1 - i / 8)); },
  };
  // [start time (s), MIDI note, duration (s), gain]
  const PHRASES = {
    start: { len: 1.0, notes: [[0, 67, 0.25, 0.9], [0.14, 72, 0.5, 1]] },
    win: { len: 1.8, notes: [[0, 72, 0.3, 0.9], [0.11, 76, 0.3, 0.9], [0.22, 79, 0.3, 0.9], [0.33, 84, 0.9, 1], [0.33, 76, 0.9, 0.5]] },
    lose: { len: 1.6, notes: [[0, 67, 0.35, 0.9], [0.22, 63, 0.35, 0.9], [0.44, 60, 0.9, 1], [0.44, 55, 0.9, 0.5]] },
    draw: { len: 1.2, notes: [[0, 72, 0.3, 0.9], [0.2, 72, 0.3, 0.7], [0.4, 67, 0.6, 0.9]] },
    checkmate: { len: 2.6, knock: 1.2, boom: true, sparkle: 0.85, notes: [[0.15, 60, 1.2, 0.7], [0.15, 64, 1.2, 0.6], [0.15, 67, 1.2, 0.6], [0.45, 72, 0.3, 0.8], [0.58, 76, 0.3, 0.8], [0.71, 79, 1.2, 0.9], [0.71, 84, 1.2, 0.6]] },
    check: { len: 0.6, knock: 1, notes: [[0.04, 84, 0.18, 0.45], [0.12, 91, 0.25, 0.4]] },
    promote: { len: 0.8, knock: 0.9, notes: [[0.05, 79, 0.12, 0.5], [0.11, 84, 0.12, 0.5], [0.17, 88, 0.12, 0.5], [0.23, 91, 0.4, 0.6]] },
    brilliant: { len: 2.2, sparkle: 0.45, notes: [[0, 76, 0.3, 0.8], [0.06, 80, 0.3, 0.8], [0.12, 83, 0.3, 0.8], [0.18, 87, 0.3, 0.8], [0.26, 88, 1.0, 1], [0.26, 83, 1.0, 0.5], [0.26, 76, 1.0, 0.4]] },
    great: { len: 1.2, notes: [[0, 81, 0.3, 0.9], [0.13, 88, 0.7, 1], [0.13, 84, 0.7, 0.4]] },
    best: { len: 0.6, notes: [[0, 84, 0.18, 0.7], [0.08, 91, 0.35, 0.6]] },
    book: { len: 0.4, notes: [[0, 79, 0.18, 0.5]] },
    inaccuracy: { len: 0.6, notes: [[0, 74, 0.18, 0.7], [0.11, 72, 0.3, 0.7]] },
    mistake: { len: 0.8, notes: [[0, 71, 0.2, 0.8], [0.14, 67, 0.45, 0.8]] },
    miss: { len: 0.8, notes: [[0, 69, 0.12, 0.8], [0.1, 69, 0.12, 0.8], [0.22, 64, 0.45, 0.8]] },
    blunder: { len: 1.3, boom: 0.5, notes: [[0, 62, 0.3, 0.9], [0.26, 56, 0.8, 1], [0.26, 50, 0.8, 0.5]] },
    lowtime: { len: 0.15, notes: [[0, 93, 0.05, 0.5]] },
  };
  const STYLES = ['classic', 'wood', 'piano', 'arcade', 'soft'];
  let style = 'classic';
  const PIECE_SOUNDS = { move: 1, capture: 1, castle: 1, illegal: 1 };

  function renderPhrase(kind, st, sr) {
    const ph = PHRASES[kind];
    const data = new Float32Array(Math.floor(ph.len * sr));
    if (ph.knock) knock(data, sr, 0, ph.knock, kind === 'checkmate' ? 0.85 : 1);
    if (ph.boom) boom(data, sr, kind === 'blunder' ? 0.26 : 0.01, kind === 'blunder' ? 110 : 120, kind === 'blunder' ? 55 : 48, kind === 'blunder' ? 0.35 : 0.8, kind === 'blunder' ? 0.25 : 0.45);
    for (const [t, m, dur, g] of ph.notes) INSTRUMENTS[st](data, sr, t, m, dur, g);
    if (ph.sparkle) SPARKLE[st](data, sr, ph.sparkle);
    return { data, lvl: kind === 'checkmate' || kind === 'brilliant' ? 0.9 : kind === 'lowtime' || kind === 'book' ? 0.4 : 0.65 };
  }

  function getBuffer(kind) {
    const a = ac(); if (!a) return null;
    const useStyle = style !== 'classic' && !PIECE_SOUNDS[kind] && PHRASES[kind];
    const key = (useStyle ? style : 'classic') + ':' + kind;
    if (cache.has(key)) return cache.get(key);
    const sr = a.sampleRate;
    let data, lvl;
    if (useStyle) ({ data, lvl } = renderPhrase(kind, style, sr));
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
