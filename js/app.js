/* Chess vs Bots — UI and game flow. */
(function () {
  'use strict';
  const E = window.ChessEngine;
  const { Chess, START_FEN, WHITE, BLACK, F_CAPTURE, F_CASTLE, F_PROMO, mFrom, mTo, mFlags, mPromo, sqName } = E;
  const BOTS = window.CHESS_BOTS;
  const Sound = window.ChessSound;
  const $ = (id) => document.getElementById(id);
  const PIECE_LETTER = ' PNBRQK';

  // ---------------------------------------------------------------- storage
  const store = {
    get(k, d) { try { const v = localStorage.getItem('chessbots.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('chessbots.' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
    del(k) { try { localStorage.removeItem('chessbots.' + k); } catch (e) { /* ignore */ } },
  };
  const settings = Object.assign(
    { theme: 'green', legal: true, coords: true, anim: true, sound: true, autoQueen: false, chat: true, color: 'r', tc: 'none', botId: 'nora' },
    store.get('settings', {})
  );
  const saveSettings = () => store.set('settings', settings);
  Sound.setEnabled(settings.sound);

  // ---------------------------------------------------------------- engine (worker with fallback)
  let worker = null, reqSeq = 0;
  const pending = new Map();
  function createWorker() {
    try {
      const w = new Worker('js/worker.js');
      w.onmessage = (e) => { const cb = pending.get(e.data.id); pending.delete(e.data.id); if (cb) cb(e.data); };
      w.onerror = (err) => { console.warn('Worker failed, using main thread', err); if (err.preventDefault) err.preventDefault(); worker = null; flushPendingOnMainThread(); };
      return w;
    } catch (e) { return null; }
  }
  const mainSearcher = { s: null };
  const queued = new Map();
  function runOnMainThread(id, data) {
    setTimeout(() => {
      if (!mainSearcher.s) mainSearcher.s = new window.ChessAI.Searcher();
      const pos = new Chess(data.fen);
      for (const u of data.moves) pos.makeMove(pos.moveFromUci(u));
      const res = window.ChessAI.chooseMove(pos, data.cfg, mainSearcher.s, { played: data.moves, fromStart: data.fromStart });
      const cb = pending.get(id); pending.delete(id); queued.delete(id);
      if (cb) cb({ id, uci: res ? res.uci : null, score: res ? res.score : null, kind: res ? res.kind : null });
    }, 30);
  }
  function flushPendingOnMainThread() { for (const [id, data] of queued) runOnMainThread(id, data); }
  function askEngine(data, cb) {
    const id = ++reqSeq;
    pending.set(id, cb);
    queued.set(id, data);
    if (worker) worker.postMessage(Object.assign({ id }, data));
    else runOnMainThread(id, data);
    return id;
  }
  function cancelEngine() {
    pending.clear(); queued.clear();
    if (worker) { worker.terminate(); worker = createWorker(); }
  }
  worker = createWorker();

  // ---------------------------------------------------------------- game state
  let G = null; // current game
  let flipped = false;
  let selected = -1;
  let drag = null;
  let rightDown = -1;
  let marks = new Set(), arrows = new Map(); // arrows: key "from-to" -> color
  let hintMove = null;
  let promoPending = null;
  let clockTimer = null;

  const fmtTC = (tc) => (!tc ? 'No clock' : `${tc.base / 60} min${tc.inc ? ' + ' + tc.inc + 's' : ''}`);
  function parseTC(s) { if (!s || s === 'none') return null; const [b, i] = s.split('+').map(Number); return { base: b, inc: i || 0 }; }
  const botById = (id) => BOTS.find((b) => b.id === id) || BOTS[4];
  const isLive = () => G && G.view === G.moves.length;
  const colorName = (c) => (c === WHITE ? 'White' : 'Black');

  function newGame(opts) {
    cancelEngine();
    stopClock();
    const tc = opts.tc || null;
    G = {
      mode: opts.mode, // 'bot' | 'local'
      bot: opts.mode === 'bot' ? botById(opts.botId) : null,
      playerColor: opts.playerColor || WHITE,
      startFen: opts.startFen || START_FEN,
      pos: null, moves: [], fens: [], view: 0, legal: [],
      tc, clock: tc ? { w: tc.base * 1000, b: tc.base * 1000 } : null, tickFrom: 0,
      over: null, thinking: false, reqId: 0, hints: 0, takebacks: 0,
      date: new Date(),
    };
    G.pos = new Chess(G.startFen);
    G.fens.push(G.pos.fen());
    if (opts.moves) {
      for (const u of opts.moves) {
        const m = G.pos.moveFromUci(u);
        if (!m) break;
        recordMove(m);
      }
    }
    if (opts.clock && G.clock) G.clock = Object.assign({}, opts.clock);
    G.legal = G.pos.moves();
    flipped = G.mode === 'bot' ? G.playerColor === BLACK : false;
    selected = -1; marks.clear(); arrows.clear(); hintMove = null; promoPending = null;
    showScreen('game');
    renderAll();
    if (!opts.moves || !opts.moves.length) {
      Sound.play('start');
      if (G.bot) botSay('hello', 3500);
    }
    const st = G.pos.status();
    if (st.over) { endGame(st); return; }
    startClock();
    maybeBotMove();
    saveGame();
  }

  function recordMove(m) {
    const pos = G.pos;
    const legal = pos.moves();
    const san = pos.san(m, legal);
    const color = pos.turn;
    const captured = (mFlags(m) & F_CAPTURE) ? true : false;
    pos.makeMove(m);
    G.moves.push({ m, uci: pos.uci ? uciOf(m) : '', san, color, captured, flags: mFlags(m) });
    G.fens.push(pos.fen());
    G.view = G.moves.length;
  }
  function uciOf(m) { return sqName(mFrom(m)) + sqName(mTo(m)) + (mPromo(m) ? ' pnbrqk'[mPromo(m)] : ''); }

  function saveGame() {
    if (!G || G.over) { store.del('game'); return; }
    if (!G.moves.length) { store.del('game'); return; }
    store.set('game', {
      mode: G.mode, botId: G.bot && G.bot.id, playerColor: G.playerColor, startFen: G.startFen,
      moves: G.moves.map((x) => x.uci), tc: G.tc, clock: G.clock, savedAt: Date.now(),
    });
  }

  // ---------------------------------------------------------------- moves
  function playerOwnsTurn() {
    if (!G || G.over || G.thinking) return false;
    if (G.mode === 'local') return true;
    return G.pos.turn === G.playerColor;
  }
  function targetsFrom(sq) { return G.legal.filter((m) => mFrom(m) === sq); }

  function tryMove(from, to, animate) {
    const cands = G.legal.filter((m) => mFrom(m) === from && mTo(m) === to);
    if (!cands.length) return false;
    if (cands.length > 1) {
      if (settings.autoQueen) { applyMove(cands.find((m) => mPromo(m) === 5), animate); return true; }
      showPromotion(from, to, cands);
      return true;
    }
    applyMove(cands[0], animate);
    return true;
  }

  function applyMove(m, animate) {
    if (!G || G.over) return;
    const mover = G.pos.turn;
    // clocks
    if (G.clock && G.moves.length > 0) {
      const now = performance.now();
      const key = mover === WHITE ? 'w' : 'b';
      G.clock[key] -= now - G.tickFrom;
      if (G.clock[key] <= 0) { G.clock[key] = 0; flagFall(mover); return; }
      G.clock[key] += G.tc.inc * 1000;
    }
    const capturedPiece = G.pos.board[mTo(m)];
    recordMove(m);
    G.legal = G.pos.moves();
    G.tickFrom = performance.now();
    selected = -1; hintMove = null; marks.clear(); arrows.clear();

    const fl = mFlags(m);
    const st = G.pos.status();
    if (G.pos.inCheck()) Sound.play('check');
    else if (fl & F_PROMO) Sound.play('promote');
    else if (fl & F_CASTLE) Sound.play('castle');
    else if (fl & F_CAPTURE) Sound.play('capture');
    else Sound.play('move');

    // bot banter on captures
    if (G.bot && (fl & F_CAPTURE) && !st.over && Math.random() < 0.25) {
      const botCaptured = mover !== G.playerColor;
      const val = Math.abs(capturedPiece || 1);
      if (val >= 2 || Math.random() < 0.3) botSay(botCaptured ? 'capture' : 'lost', 2500);
    }

    renderAll(animate ? m : null);
    if (st.over) { endGame(st); return; }
    saveGame();
    maybeBotMove();
  }

  function maybeBotMove() {
    if (!G || G.over || G.mode !== 'bot' || G.pos.turn === G.playerColor) { updateStatus(); return; }
    G.thinking = true;
    const reqId = ++G.reqId;
    const started = performance.now();
    const cfg = Object.assign({}, G.bot.cfg);
    if (G.clock) {
      const left = G.clock[G.pos.turn === WHITE ? 'w' : 'b'];
      const budget = left / 35 + G.tc.inc * 700;
      if (cfg.time) cfg.time = Math.max(80, Math.min(cfg.time, budget));
      else if (left < 15000 && cfg.depth > 2) cfg.depth = 2;
    }
    updateStatus();
    renderBars();
    const game = G;
    askEngine({ fen: G.startFen, moves: G.moves.map((x) => x.uci), cfg, fromStart: G.startFen === START_FEN }, (res) => {
      if (game !== G || reqId !== G.reqId || G.over) return;
      // Weaker bots "think" a little so the game feels human.
      const human = G.bot.rating <= 1800 ? 450 + Math.random() * (G.bot.rating < 1000 ? 900 : 1400) : 250;
      let wait = Math.max(0, human - (performance.now() - started));
      if (G.clock) wait = Math.min(wait, G.clock[G.pos.turn === WHITE ? 'w' : 'b'] / 40);
      setTimeout(() => {
        if (game !== G || reqId !== G.reqId || G.over) return;
        G.thinking = false;
        const m = res.uci && G.pos.moveFromUci(res.uci);
        if (m) applyMove(m, true);
        else updateStatus();
      }, wait);
    });
  }

  function cancelBotThinking() {
    if (G && G.thinking) { G.thinking = false; G.reqId++; cancelEngine(); }
  }

  function takeback() {
    if (!G || !G.moves.length) return;
    cancelBotThinking();
    closePromotion();
    const undoOne = () => { G.pos.undoMove(); G.moves.pop(); G.fens.pop(); };
    if (G.mode === 'bot') {
      // undo until it's the player's turn and at least one player move was undone
      if (G.pos.turn === G.playerColor) {
        if (G.moves.length < 2) { if (G.moves.length === 1 && G.playerColor === WHITE) undoOne(); else return; }
        else { undoOne(); undoOne(); }
      } else undoOne();
    } else undoOne();
    G.takebacks++;
    G.over = null;
    G.view = G.moves.length;
    G.legal = G.pos.moves();
    G.tickFrom = performance.now();
    selected = -1; hintMove = null; arrows.clear(); marks.clear();
    startClock();
    renderAll();
    saveGame();
    maybeBotMove();
  }

  function flagFall(color) {
    const opp = -color;
    // Opponent can't possibly mate (lone king, or king + single minor): draw
    let oppMat = 0, oppHeavy = false;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = G.pos.board[sq];
      if (!p || Math.sign(p) !== opp) continue;
      const t = Math.abs(p);
      if (t === 6) continue;
      if (t === 1 || t >= 4) oppHeavy = true;
      oppMat++;
    }
    if (!oppHeavy && oppMat <= 1) endGame({ over: true, result: '1/2-1/2', reason: 'timeout vs insufficient material' });
    else endGame({ over: true, result: color === WHITE ? '0-1' : '1-0', reason: 'timeout' });
  }

  function resign() {
    if (!G || G.over) return;
    const loser = G.mode === 'bot' ? G.playerColor : G.pos.turn;
    confirmBox('Resign?', G.mode === 'bot' ? `Give the win to ${G.bot.name}?` : `${colorName(loser)} resigns the game.`, 'Resign', () => {
      cancelBotThinking();
      endGame({ over: true, result: loser === WHITE ? '0-1' : '1-0', reason: 'resignation' });
    });
  }

  function endGame(st) {
    G.over = st;
    G.thinking = false;
    hintMove = null; arrows.clear(); selected = -1;
    stopClock();
    renderAll();
    store.del('game');
    let outcome = 'draw';
    if (st.result !== '1/2-1/2') {
      const winner = st.result === '1-0' ? WHITE : BLACK;
      outcome = G.mode === 'local' ? 'win' : winner === G.playerColor ? 'win' : 'lose';
    }
    Sound.play(G.mode === 'local' ? (outcome === 'draw' ? 'draw' : 'win') : outcome);
    if (G.bot) {
      const stats = store.get('stats', {});
      const s = stats[G.bot.id] || { w: 0, l: 0, d: 0 };
      if (outcome === 'win') s.w++; else if (outcome === 'lose') s.l++; else s.d++;
      stats[G.bot.id] = s; store.set('stats', stats);
      botSay(outcome === 'win' ? 'lose' : outcome === 'lose' ? 'win' : 'draw', 5000);
    }
    const game = G;
    setTimeout(() => { if (G === game) showGameOver(outcome); }, 700);
  }

  // ---------------------------------------------------------------- hint
  function hint() {
    if (!G || G.over || !isLive() || !playerOwnsTurn()) return;
    const btn = $('hintBtn');
    btn.disabled = true;
    setStatus('<b>Thinking of a hint…</b>');
    const game = G, ply = G.moves.length;
    askEngine({ fen: G.startFen, moves: G.moves.map((x) => x.uci), cfg: { time: 1200, depth: 64 }, fromStart: false }, (res) => {
      btn.disabled = false;
      if (game !== G || G.moves.length !== ply || !res.uci) { updateStatus(); return; }
      const m = G.pos.moveFromUci(res.uci);
      if (!m) return;
      G.hints++;
      hintMove = m;
      arrows.clear();
      arrows.set(mFrom(m) + '-' + mTo(m), 'hint');
      renderBoard();
      const legal = G.pos.moves();
      setStatus(`💡 Hint: <b>${G.pos.san(m, legal)}</b>`);
    });
  }

  // ---------------------------------------------------------------- clocks
  function startClock() {
    stopClock();
    if (!G || !G.clock || G.over) { renderBars(); return; }
    G.tickFrom = performance.now();
    let lastLowBeep = 0;
    clockTimer = setInterval(() => {
      if (!G || G.over || !G.clock) return;
      if (G.moves.length === 0) return; // clock starts after White's first move
      const key = G.pos.turn === WHITE ? 'w' : 'b';
      const left = G.clock[key] - (performance.now() - G.tickFrom);
      if (left <= 0) {
        G.clock[key] = 0;
        G.tickFrom = performance.now();
        cancelBotThinking();
        flagFall(G.pos.turn);
        return;
      }
      if (left < 10000 && playerOwnsTurn() && performance.now() - lastLowBeep > 1000 && G.tc.base >= 60) {
        if (Math.floor(left / 1000) !== Math.floor((left + 100) / 1000)) { Sound.play('lowtime'); lastLowBeep = performance.now(); }
      }
      updateClocks();
    }, 100);
  }
  function stopClock() { if (clockTimer) { clearInterval(clockTimer); clockTimer = null; } }
  function clockValue(color) {
    const key = color === WHITE ? 'w' : 'b';
    let v = G.clock[key];
    if (!G.over && G.moves.length > 0 && G.pos.turn === color) v -= performance.now() - G.tickFrom;
    return Math.max(0, v);
  }
  function fmtClock(ms) {
    if (ms < 20000) { const s = ms / 1000; return `0:${s < 10 ? '0' : ''}${s.toFixed(1)}`; }
    const t = Math.ceil(ms / 1000), m = Math.floor(t / 60), s = t % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }
  function updateClocks() {
    if (!G || !G.clock) return;
    document.querySelectorAll('.clock').forEach((el) => {
      const c = +el.dataset.color;
      const v = clockValue(c);
      el.textContent = fmtClock(v);
      el.classList.toggle('active', !G.over && G.pos.turn === c && G.moves.length > 0);
      el.classList.toggle('low', v < 20000);
    });
  }

  // ---------------------------------------------------------------- rendering
  function showScreen(name) {
    $('home').classList.toggle('hidden', name !== 'home');
    $('game').classList.toggle('hidden', name !== 'game');
    window.scrollTo(0, 0);
  }

  function viewPosition() {
    if (isLive()) return G.pos;
    return new Chess(G.fens[G.view]);
  }

  // square <-> display coordinates
  function sqToCR(sq) { const f = sq & 7, r = sq >> 4; return flipped ? { c: 7 - f, r } : { c: f, r: 7 - r }; }
  function crToSq(c, r) { return flipped ? r * 16 + (7 - c) : (7 - r) * 16 + c; }
  function squareAtPoint(x, y) {
    const rect = $('board').getBoundingClientRect();
    const c = Math.floor(((x - rect.left) / rect.width) * 8), r = Math.floor(((y - rect.top) / rect.height) * 8);
    if (c < 0 || c > 7 || r < 0 || r > 7) return -1;
    return crToSq(c, r);
  }
  const pieceClass = (p) => (p > 0 ? 'w' : 'b') + PIECE_LETTER[Math.abs(p)];

  function renderAll(animMove) {
    renderBoard(animMove);
    renderBars();
    renderMoves();
    renderHead();
    updateStatus();
    updateButtons();
  }

  function renderBoard(animMove) {
    const board = $('board');
    const pos = viewPosition();
    board.className = 'board theme-' + settings.theme + (settings.coords ? '' : ' no-coords');
    board.classList.toggle('interactive', playerOwnsTurn() && isLive());

    const last = G.view > 0 ? G.moves[G.view - 1].m : 0;
    const checkSq = pos.inCheck() ? pos.kingSq(pos.turn) : -1;
    const tgt = new Map();
    if (selected >= 0 && isLive() && settings.legal) {
      for (const m of targetsFrom(selected)) tgt.set(mTo(m), (mFlags(m) & F_CAPTURE) ? 'cap' : 'move');
    }

    let html = '<div class="squares">';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = crToSq(c, r);
        const light = ((sq >> 4) + (sq & 7)) & 1;
        let cls = 'sq ' + (light ? 'l' : 'd');
        if (last && (sq === mFrom(last) || sq === mTo(last))) cls += ' last';
        if (sq === selected && isLive()) cls += ' sel';
        if (sq === checkSq) cls += ' check';
        if (marks.has(sq)) cls += ' mark';
        if (tgt.has(sq)) cls += ' ' + (tgt.get(sq) === 'cap' && pos.board[sq] ? 'cap' : 'move');
        let coords = '';
        if (c === 0) coords += `<span class="coord rank">${(sq >> 4) + 1}</span>`;
        if (r === 7) coords += `<span class="coord file">${'abcdefgh'[sq & 7]}</span>`;
        html += `<div class="${cls}" data-sq="${sq}">${coords}</div>`;
      }
    }
    html += '</div><div class="pieces">';
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = pos.board[sq];
      if (!p) continue;
      const { c, r } = sqToCR(sq);
      html += `<div class="piece ${pieceClass(p)}" data-sq="${sq}" style="transform:translate(${c * 100}%,${r * 100}%)"></div>`;
    }
    html += '</div>' + arrowsSvg();
    board.innerHTML = html;

    if (animMove && settings.anim) animate(animMove);
  }

  function animate(m) {
    const board = $('board');
    const moves = [[mFrom(m), mTo(m)]];
    if (mFlags(m) & F_CASTLE) {
      const from = mFrom(m), to = mTo(m);
      moves.push(to > from ? [from + 3, from + 1] : [from - 4, from - 1]);
    }
    const els = [];
    for (const [from, to] of moves) {
      const el = board.querySelector(`.piece[data-sq="${to}"]`);
      if (!el) continue;
      const a = sqToCR(from), b = sqToCR(to);
      el.style.transform = `translate(${a.c * 100}%,${a.r * 100}%)`;
      els.push([el, b]);
    }
    if (!els.length) return;
    void board.offsetWidth; // reflow
    for (const [el, b] of els) {
      el.classList.add('anim');
      el.style.transform = `translate(${b.c * 100}%,${b.r * 100}%)`;
    }
  }

  function arrowsSvg() {
    if (!arrows.size) return '<svg class="arrows" viewBox="0 0 8 8"></svg>';
    let s = '<svg class="arrows" viewBox="0 0 8 8">';
    for (const [key, kind] of arrows) {
      const [from, to] = key.split('-').map(Number);
      const a = sqToCR(from), b = sqToCR(to);
      const x1 = a.c + 0.5, y1 = a.r + 0.5, x2 = b.c + 0.5, y2 = b.r + 0.5;
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
      const ux = dx / len, uy = dy / len, px = -uy, py = ux;
      const sw = 0.1, hw = 0.24, hl = 0.42;
      const sx = x1 + ux * 0.28, sy = y1 + uy * 0.28;
      const tx = x2 - ux * 0.08, ty = y2 - uy * 0.08;
      const bx = tx - ux * hl, by = ty - uy * hl;
      const pts = [
        [sx + px * sw, sy + py * sw], [bx + px * sw, by + py * sw], [bx + px * hw, by + py * hw], [tx, ty],
        [bx - px * hw, by - py * hw], [bx - px * sw, by - py * sw], [sx - px * sw, sy - py * sw],
      ].map((p) => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join(' ');
      const color = kind === 'hint' ? 'rgba(60,160,255,0.85)' : 'rgba(255,170,0,0.8)';
      s += `<polygon points="${pts}" fill="${color}"/>`;
    }
    return s + '</svg>';
  }

  function playerInfo(color) {
    if (G.mode === 'bot' && color !== G.playerColor) {
      return { avatar: G.bot.avatar, bg: G.bot.color, name: G.bot.name, rating: G.bot.rating, isBot: true };
    }
    if (G.mode === 'bot') return { avatar: '🙂', bg: '#5d5b57', name: 'You', rating: null };
    return { avatar: color === WHITE ? '♔' : '♚', bg: color === WHITE ? '#e8e6e3' : '#3a3835', name: colorName(color), rating: null };
  }

  function material(pos) {
    const counts = { 1: [0, 0, 0, 0, 0, 0, 0], '-1': [0, 0, 0, 0, 0, 0, 0] };
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = pos.board[sq];
      if (p) counts[Math.sign(p)][Math.abs(p)]++;
    }
    return counts;
  }

  function capturedHtml(pos, color) {
    // pieces of the opponent that `color` has captured
    const START = [0, 8, 2, 2, 2, 1, 0], VAL = [0, 1, 3, 3, 5, 9, 0];
    const cnt = material(pos);
    const opp = -color;
    let html = '';
    for (const t of [1, 2, 3, 4, 5]) {
      const n = Math.max(0, START[t] - cnt[opp][t]);
      if (!n) continue;
      html += '<span class="grp">';
      for (let i = 0; i < n; i++) html += `<img src="assets/pieces/${opp === WHITE ? 'w' : 'b'}${PIECE_LETTER[t]}.svg" alt="">`;
      html += '</span>';
    }
    let mine = 0, theirs = 0;
    for (let t = 1; t <= 5; t++) { mine += cnt[color][t] * VAL[t]; theirs += cnt[opp][t] * VAL[t]; }
    if (mine > theirs) html += `<span class="adv">+${mine - theirs}</span>`;
    return html;
  }

  function renderBars() {
    if (!G) return;
    const pos = viewPosition();
    const bottomColor = flipped ? BLACK : WHITE;
    for (const [id, color] of [['barTop', -bottomColor], ['barBottom', bottomColor]]) {
      const el = $(id);
      const info = playerInfo(color);
      const thinking = info.isBot && G.thinking;
      const bubble = el.querySelector('.bubble');
      el.innerHTML = `
        <div class="avatar" style="background:${info.bg}">${info.avatar}</div>
        <div class="who">
          <div class="pname">${info.name} ${info.rating ? `<span class="rating">(${info.rating})</span>` : ''}${thinking ? '<span class="thinking-dots"><i></i><i></i><i></i></span>' : ''}</div>
          <div class="captured">${capturedHtml(pos, color)}</div>
        </div>
        ${G.clock ? `<div class="clock ${color === WHITE ? 'white-clock' : 'black-clock'}" data-color="${color}"></div>` : ''}`;
      if (bubble && info.isBot) el.appendChild(bubble);
    }
    updateClocks();
  }

  let bubbleTimer = null;
  function botSay(kind, ms) {
    if (!G || !G.bot || !settings.chat) return;
    const lines = G.bot.chat[kind];
    if (!lines || !lines.length) return;
    const text = lines[(Math.random() * lines.length) | 0];
    document.querySelectorAll('.bubble').forEach((b) => b.remove());
    const botColor = -G.playerColor;
    const bottomColor = flipped ? BLACK : WHITE;
    const bar = $(botColor === bottomColor ? 'barBottom' : 'barTop');
    const b = document.createElement('div');
    b.className = 'bubble ' + (bar.id === 'barTop' ? 'below' : 'above');
    b.textContent = text;
    bar.appendChild(b);
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => b.remove(), ms || 3000);
  }

  function renderHead() {
    const h = $('spHead');
    if (G.mode === 'bot') {
      h.innerHTML = `<div class="avatar" style="background:${G.bot.color}">${G.bot.avatar}</div>
        <div><div class="t">${G.bot.name} <span class="rating">(${G.bot.rating})</span></div>
        <small>${G.bot.level} bot · ${fmtTC(G.tc)}</small></div>`;
    } else {
      h.innerHTML = `<div class="avatar" style="background:#5d5b57">👥</div>
        <div><div class="t">Pass &amp; Play</div><small>Two players · ${fmtTC(G.tc)}</small></div>`;
    }
  }

  function setStatus(html) { $('status').innerHTML = html; }
  function updateStatus() {
    if (!G) return;
    if (G.over) {
      const r = G.over.result;
      let t;
      if (r === '1/2-1/2') t = 'Draw';
      else {
        const winner = r === '1-0' ? WHITE : BLACK;
        t = G.mode === 'bot' ? (winner === G.playerColor ? 'You won' : `${G.bot.name} won`) : `${colorName(winner)} won`;
      }
      setStatus(`<b>${t}</b> by ${G.over.reason}.`);
      return;
    }
    if (!isLive()) { setStatus(`Reviewing move ${Math.ceil(G.view / 2) || 0}. Press ⏭ or click the board to return.`); return; }
    if (G.thinking) { setStatus(`<b>${G.bot.name}</b> is thinking…`); return; }
    const check = G.pos.inCheck() ? ' — <b>check!</b>' : '';
    if (G.mode === 'local') setStatus(`<b>${colorName(G.pos.turn)}</b> to move${check}`);
    else setStatus(`<b>Your move</b> (${colorName(G.playerColor)})${check}`);
  }

  function renderMoves() {
    const el = $('moves');
    let html = '';
    const startBlack = G.fens[0].split(' ')[1] === 'b';
    let num = parseInt(G.fens[0].split(' ')[5], 10) || 1;
    let i = 0;
    if (startBlack && G.moves.length) {
      html += `<div class="mrow"><span class="num">${num}.</span><span class="mv">…</span>${mvSpan(0)}</div>`;
      i = 1; num++;
    }
    for (; i < G.moves.length; i += 2, num++) {
      html += `<div class="mrow"><span class="num">${num}.</span>${mvSpan(i)}${i + 1 < G.moves.length ? mvSpan(i + 1) : '<span></span>'}</div>`;
    }
    if (G.over) {
      html += `<div class="result">${G.over.result.replace('1/2-1/2', '½-½')}<small>${G.over.reason}</small></div>`;
    }
    el.innerHTML = html;
    const cur = el.querySelector('.mv.cur');
    if (cur) {
      const top = cur.offsetTop, bottom = top + cur.offsetHeight;
      if (top < el.scrollTop || bottom > el.scrollTop + el.clientHeight) el.scrollTop = top - el.clientHeight / 2;
    } else if (isLive()) el.scrollTop = el.scrollHeight;
  }
  function mvSpan(i) { return `<span class="mv${G.view === i + 1 ? ' cur' : ''}" data-ply="${i + 1}">${G.moves[i].san}</span>`; }

  function updateButtons() {
    const live = isLive();
    $('hintBtn').disabled = !G || !!G.over || !live || !playerOwnsTurn();
    $('undoBtn').disabled = !G || !G.moves.length || (G.mode === 'bot' && G.moves.length === 1 && G.playerColor === BLACK);
    $('resignBtn').disabled = !G || !!G.over;
    $('navFirst').disabled = $('navPrev').disabled = !G || G.view === 0;
    $('navNext').disabled = $('navLast').disabled = !G || live;
  }

  function goTo(ply) {
    if (!G) return;
    ply = Math.max(0, Math.min(G.moves.length, ply));
    if (ply === G.view) return;
    const forwardOne = ply === G.view + 1;
    G.view = ply;
    selected = -1; closePromotion();
    renderBoard(forwardOne ? G.moves[ply - 1].m : null);
    renderBars(); renderMoves(); updateStatus(); updateButtons();
    if (forwardOne) {
      const mv = G.moves[ply - 1];
      Sound.play(mv.san.includes('+') || mv.san.includes('#') ? 'check' : mv.captured ? 'capture' : 'move');
    }
  }

  // ---------------------------------------------------------------- promotion picker
  function showPromotion(from, to, cands) {
    closePromotion();
    const board = $('board');
    const { c, r } = sqToCR(to);
    const color = G.pos.turn === WHITE ? 'w' : 'b';
    const up = r >= 4;
    const shade = document.createElement('div');
    shade.className = 'promo-shade';
    const picker = document.createElement('div');
    picker.className = 'promo-picker' + (up ? ' up' : '');
    picker.style.left = (c * 12.5) + '%';
    if (up) picker.style.bottom = ((7 - r) * 12.5) + '%'; else picker.style.top = (r * 12.5) + '%';
    for (const t of [5, 2, 4, 3]) {
      const b = document.createElement('button');
      b.style.backgroundImage = `url(assets/pieces/${color}${PIECE_LETTER[t]}.svg)`;
      b.title = ['', '', 'Knight', 'Bishop', 'Rook', 'Queen'][t];
      b.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        const m = cands.find((x) => mPromo(x) === t);
        closePromotion();
        applyMove(m, false);
      });
      picker.appendChild(b);
    }
    const x = document.createElement('button');
    x.className = 'x'; x.textContent = '✕';
    x.addEventListener('pointerdown', (e) => { e.stopPropagation(); closePromotion(); selected = -1; renderBoard(); });
    picker.appendChild(x);
    shade.addEventListener('pointerdown', (e) => { e.stopPropagation(); closePromotion(); selected = -1; renderBoard(); });
    board.appendChild(shade); board.appendChild(picker);
    promoPending = { shade, picker };
    // hide the pawn being promoted, show it on the target square
    const pawn = board.querySelector(`.piece[data-sq="${from}"]`);
    if (pawn) pawn.style.transform = `translate(${c * 100}%,${r * 100}%)`;
  }
  function closePromotion() {
    if (promoPending) { promoPending.shade.remove(); promoPending.picker.remove(); promoPending = null; }
  }

  // ---------------------------------------------------------------- board input
  function setupBoardInput() {
    const board = $('board');
    board.addEventListener('contextmenu', (e) => e.preventDefault());
    board.addEventListener('pointerdown', (e) => {
      Sound.unlock();
      if (!G || promoPending) return;
      const sq = squareAtPoint(e.clientX, e.clientY);
      if (e.button === 2) { rightDown = sq; return; }
      if (e.button !== 0) return;
      if (marks.size || (arrows.size && !hintMove)) { marks.clear(); arrows.clear(); renderBoard(); }
      if (!isLive()) { goTo(G.moves.length); return; }
      if (!playerOwnsTurn() || sq < 0) { if (selected >= 0) { selected = -1; renderBoard(); } return; }

      if (selected >= 0 && selected !== sq && targetsFrom(selected).some((m) => mTo(m) === sq)) {
        tryMove(selected, sq, true);
        return;
      }
      const p = G.pos.board[sq];
      if (p && Math.sign(p) === G.pos.turn) {
        const wasSelected = selected === sq;
        selected = sq;
        renderBoard();
        const el = board.querySelector(`.piece[data-sq="${sq}"]`);
        drag = { from: sq, el, x0: e.clientX, y0: e.clientY, moved: false, wasSelected, hover: -1 };
        e.preventDefault();
        return;
      }
      if (selected >= 0) Sound.play('illegal');
      selected = -1;
      renderBoard();
    });

    window.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 4) return;
      drag.moved = true;
      const rect = board.getBoundingClientRect();
      const size = rect.width / 8;
      if (drag.el) {
        drag.el.classList.add('dragging');
        drag.el.classList.remove('anim');
        drag.el.style.transform = `translate(${e.clientX - rect.left - size / 2}px,${e.clientY - rect.top - size / 2}px)`;
      }
      const sq = squareAtPoint(e.clientX, e.clientY);
      if (sq !== drag.hover) {
        const prev = board.querySelector('.sq.hover');
        if (prev) prev.classList.remove('hover');
        if (sq >= 0) { const s = board.querySelector(`.sq[data-sq="${sq}"]`); if (s) s.classList.add('hover'); }
        drag.hover = sq;
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (e.button === 2 && rightDown !== -1 && G) {
        const sq = squareAtPoint(e.clientX, e.clientY);
        if (sq >= 0) {
          if (hintMove) { arrows.clear(); hintMove = null; }
          if (sq === rightDown) { marks.has(sq) ? marks.delete(sq) : marks.add(sq); }
          else { const k = rightDown + '-' + sq; arrows.has(k) ? arrows.delete(k) : arrows.set(k, 'user'); }
          renderBoard();
        }
        rightDown = -1;
        return;
      }
      if (!drag) return;
      const d = drag; drag = null;
      if (!d.moved) {
        if (d.wasSelected) { selected = -1; renderBoard(); }
        return;
      }
      const sq = squareAtPoint(e.clientX, e.clientY);
      if (sq !== d.from && sq >= 0 && targetsFrom(d.from).some((m) => mTo(m) === sq)) {
        if (!tryMove(d.from, sq, false)) renderBoard();
      } else {
        if (sq >= 0 && sq !== d.from) Sound.play('illegal');
        renderBoard();
      }
    });
    window.addEventListener('pointercancel', () => { if (drag) { drag = null; renderBoard(); } });
  }

  // ---------------------------------------------------------------- modals
  function openModal(html) { $('modal').innerHTML = html; $('overlay').classList.remove('hidden'); }
  function closeModal() { $('overlay').classList.add('hidden'); }
  $('overlay').addEventListener('pointerdown', (e) => { if (e.target === $('overlay')) closeModal(); });

  function confirmBox(title, text, okLabel, onOk) {
    openModal(`<div class="confirm"><h2>${title}</h2><p>${text}</p>
      <div class="row2"><button class="btn-secondary" id="cNo">Cancel</button><button class="btn-play danger" id="cYes">${okLabel}</button></div></div>`);
    $('cNo').onclick = closeModal;
    $('cYes').onclick = () => { closeModal(); onOk(); };
  }

  function showGameOver(outcome) {
    const reason = G.over.reason;
    let title, cls;
    if (G.mode === 'local') {
      if (outcome === 'draw') { title = 'Draw'; cls = ''; }
      else { title = `${G.over.result === '1-0' ? 'White' : 'Black'} Won!`; cls = 'win'; }
    } else {
      title = outcome === 'win' ? 'You Won!' : outcome === 'lose' ? `${G.bot.name} Won` : 'Draw';
      cls = outcome === 'win' ? 'win' : outcome === 'lose' ? 'lose' : '';
    }
    const w = playerInfo(WHITE), b = playerInfo(BLACK);
    const winner = G.over.result === '1-0' ? WHITE : G.over.result === '0-1' ? BLACK : 0;
    const p = (info, color) => `<div class="p${winner === color ? ' winner' : ''}"><div class="avatar" style="background:${info.bg}">${info.avatar}</div>${info.name}</div>`;
    const extra = G.mode === 'bot' && (G.hints || G.takebacks) ? `<div style="text-align:center;color:var(--muted);font-size:13px">Hints used: ${G.hints} · Takebacks: ${G.takebacks}</div>` : '';
    openModal(`
      <div class="go-head ${cls}"><h2>${title}</h2><p>by ${reason}</p></div>
      <div class="go-players">${p(w, WHITE)}<div class="vs">${G.over.result.replace('1/2-1/2', '½-½')}</div>${p(b, BLACK)}</div>
      <div class="go-body">
        ${extra}
        <button class="btn-play" id="goRematch">Rematch</button>
        <div class="row2">
          <button class="btn-secondary" id="goNew">New Bot</button>
          <button class="btn-secondary" id="goReview">Review Game</button>
        </div>
        <button class="btn-secondary" id="goPgn">Download PGN</button>
      </div>`);
    $('goRematch').onclick = () => { closeModal(); rematch(); };
    $('goNew').onclick = () => { closeModal(); goHome(); };
    $('goReview').onclick = () => { closeModal(); };
    $('goPgn').onclick = () => downloadPgn();
  }

  function rematch() {
    if (!G) return;
    if (G.mode === 'bot') newGame({ mode: 'bot', botId: G.bot.id, playerColor: -G.playerColor, tc: G.tc });
    else newGame({ mode: 'local', tc: G.tc });
  }

  // ---------------------------------------------------------------- PGN
  function pgn() {
    const d = G.date;
    const date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    const name = (c) => (G.mode === 'bot' ? (c === G.playerColor ? 'You' : `${G.bot.name} (bot)`) : colorName(c));
    const result = G.over ? G.over.result : '*';
    const tags = [
      ['Event', G.mode === 'bot' ? 'Casual game vs bot' : 'Pass and play'], ['Site', 'ChessBots'], ['Date', date],
      ['White', name(WHITE)], ['Black', name(BLACK)], ['Result', result],
    ];
    if (G.mode === 'bot') tags.push([G.playerColor === WHITE ? 'BlackElo' : 'WhiteElo', String(G.bot.rating)]);
    tags.push(['TimeControl', G.tc ? `${G.tc.base}+${G.tc.inc}` : '-']);
    if (G.over) tags.push(['Termination', G.over.reason]);
    if (G.startFen !== START_FEN) { tags.push(['SetUp', '1']); tags.push(['FEN', G.startFen]); }
    let body = '', num = parseInt(G.fens[0].split(' ')[5], 10) || 1;
    G.moves.forEach((mv, i) => {
      if (mv.color === WHITE) body += `${num}. `;
      else if (i === 0) body += `${num}... `;
      body += mv.san + ' ';
      if (mv.color === BLACK) num++;
    });
    body += result;
    // wrap at ~80 chars
    const words = body.split(' '); let lines = [], line = '';
    for (const w of words) { if ((line + ' ' + w).length > 80) { lines.push(line.trim()); line = ''; } line += ' ' + w; }
    lines.push(line.trim());
    return tags.map(([k, v]) => `[${k} "${v}"]`).join('\n') + '\n\n' + lines.join('\n') + '\n';
  }
  function downloadPgn() {
    const blob = new Blob([pgn()], { type: 'application/x-chess-pgn' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `chess-${G.mode === 'bot' ? G.bot.id : 'local'}-${Date.now()}.pgn`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function copyPgn() {
    const text = pgn();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => toast('PGN copied to clipboard'), () => toast('Could not copy'));
    } else toast('Clipboard not available');
  }
  let toastTimer = null;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 2000);
  }

  // ---------------------------------------------------------------- home screen
  let homeBotId = settings.botId;
  function renderHome() {
    const stats = store.get('stats', {});
    const levels = ['Beginner', 'Intermediate', 'Advanced', 'Master'];
    let html = '';
    for (const lvl of levels) {
      html += `<div class="level-title">${lvl}</div><div class="bots">`;
      for (const b of BOTS.filter((x) => x.level === lvl)) {
        const s = stats[b.id];
        html += `<button class="bot-card${b.id === homeBotId ? ' active' : ''}" data-bot="${b.id}">
          <div class="avatar" style="background:${b.color}">${b.avatar}</div>
          <div class="name">${b.name}</div><div class="rating">${b.rating}</div>
          <div class="rec">${s ? `<span class="w">${s.w}W</span> · ${s.l}L · ${s.d}D` : ''}</div></button>`;
      }
      html += '</div>';
    }
    $('botList').innerHTML = html;
    $('botList').querySelectorAll('.bot-card').forEach((el) => {
      el.onclick = () => {
        homeBotId = el.dataset.bot; settings.botId = homeBotId; saveSettings();
        renderHome();
        if (window.innerWidth <= 1000) $('botPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      el.ondblclick = () => startFromHome();
    });
    const b = botById(homeBotId);
    $('bpAvatar').textContent = b.avatar; $('bpAvatar').style.background = b.color;
    $('bpName').textContent = b.name; $('bpRating').textContent = `(${b.rating})`;
    $('bpLevel').textContent = b.level;
    $('bpQuote').textContent = b.chat.hello[0];
    $('bpDesc').textContent = b.desc;
    const s = stats[b.id];
    $('bpStats').innerHTML = s ? `Your record: <b style="color:var(--green)">${s.w} wins</b> · ${s.l} losses · ${s.d} draws` : 'You haven\'t played this bot yet.';
    $('playBtn').textContent = `Play ${b.name}`;
    document.querySelectorAll('#colorSeg button').forEach((x) => x.classList.toggle('active', x.dataset.color === settings.color));
    document.querySelectorAll('#tcChips button').forEach((x) => x.classList.toggle('active', x.dataset.tc === settings.tc));

    const saved = store.get('game', null);
    const box = $('resumeBox');
    if (saved && saved.moves && saved.moves.length) {
      const sb = saved.mode === 'bot' ? botById(saved.botId) : null;
      box.innerHTML = `<div class="avatar" style="background:${sb ? sb.color : '#5d5b57'}">${sb ? sb.avatar : '👥'}</div>
        <div class="txt"><b>Unfinished game</b><small>${sb ? `vs ${sb.name} (${sb.rating})` : 'Pass & Play'} · ${saved.moves.length} moves played</small></div>
        <button id="resumeBtn">Continue</button>`;
      box.classList.remove('hidden');
      $('resumeBtn').onclick = () => newGame(saved);
    } else box.classList.add('hidden');
  }

  function startFromHome() {
    let color = settings.color === 'w' ? WHITE : settings.color === 'b' ? BLACK : (Math.random() < 0.5 ? WHITE : BLACK);
    newGame({ mode: 'bot', botId: homeBotId, playerColor: color, tc: parseTC(settings.tc) });
  }

  function goHome() {
    if (G && !G.over) { cancelBotThinking(); saveGame(); }
    stopClock();
    closeModal();
    G = null;
    renderHome();
    showScreen('home');
  }

  // ---------------------------------------------------------------- settings
  const THEMES = [['green', '#ebecd0', '#739552'], ['brown', '#f0d9b5', '#b58863'], ['blue', '#dee3e6', '#8ca2ad'], ['purple', '#e8e3f0', '#8877b7'], ['gray', '#d9d9d9', '#8c8c8c'], ['wood', '#e6c79c', '#a5714a']];
  function renderSettings() {
    $('themeList').innerHTML = THEMES.map(([n, l, d]) =>
      `<button class="theme-swatch${settings.theme === n ? ' active' : ''}" data-theme="${n}" title="${n}" style="--light:${l};--dark:${d}"><i></i><i></i><i></i><i></i></button>`).join('');
    $('themeList').querySelectorAll('button').forEach((b) => { b.onclick = () => { settings.theme = b.dataset.theme; saveSettings(); renderSettings(); if (G) renderBoard(); }; });
    const bind = (id, key, after) => { const el = $(id); el.checked = !!settings[key]; el.onchange = () => { settings[key] = el.checked; saveSettings(); if (after) after(); if (G) renderBoard(); }; };
    bind('optLegal', 'legal'); bind('optCoords', 'coords'); bind('optAnim', 'anim');
    bind('optSound', 'sound', () => { Sound.setEnabled(settings.sound); updateSoundBtn(); });
    bind('optQueen', 'autoQueen'); bind('optChat', 'chat');
  }
  function updateSoundBtn() { $('soundBtn').textContent = settings.sound ? '🔊' : '🔇'; }

  // ---------------------------------------------------------------- wiring
  function init() {
    setupBoardInput();
    renderHome();
    renderSettings();
    updateSoundBtn();

    $('playBtn').onclick = () => { Sound.unlock(); startFromHome(); };
    $('localBtn').onclick = () => { Sound.unlock(); newGame({ mode: 'local', tc: parseTC(settings.tc) }); };
    document.querySelectorAll('#colorSeg button').forEach((b) => { b.onclick = () => { settings.color = b.dataset.color; saveSettings(); renderHome(); }; });
    document.querySelectorAll('#tcChips button').forEach((b) => { b.onclick = () => { settings.tc = b.dataset.tc; saveSettings(); renderHome(); }; });

    $('brandLink').onclick = (e) => { e.preventDefault(); goHome(); };
    $('newBtn').onclick = () => {
      if (G && !G.over && G.moves.length) confirmBox('Leave game?', 'Your game will be saved so you can continue it later.', 'Leave', goHome);
      else goHome();
    };
    $('settingsBtn').onclick = () => { renderSettings(); $('settingsOverlay').classList.remove('hidden'); };
    $('settingsClose').onclick = () => $('settingsOverlay').classList.add('hidden');
    $('settingsOverlay').addEventListener('pointerdown', (e) => { if (e.target === $('settingsOverlay')) $('settingsOverlay').classList.add('hidden'); });
    $('soundBtn').onclick = () => { settings.sound = !settings.sound; Sound.setEnabled(settings.sound); saveSettings(); updateSoundBtn(); if (settings.sound) Sound.play('move'); };

    $('hintBtn').onclick = hint;
    $('undoBtn').onclick = takeback;
    $('flipBtn').onclick = () => { flipped = !flipped; closePromotion(); renderAll(); };
    $('resignBtn').onclick = resign;
    $('pgnBtn').onclick = downloadPgn;
    $('copyBtn').onclick = copyPgn;
    $('navFirst').onclick = () => goTo(0);
    $('navPrev').onclick = () => goTo(G.view - 1);
    $('navNext').onclick = () => goTo(G.view + 1);
    $('navLast').onclick = () => goTo(G.moves.length);
    $('moves').addEventListener('click', (e) => { const t = e.target.closest('.mv[data-ply]'); if (t) goTo(+t.dataset.ply); });

    document.addEventListener('keydown', (e) => {
      if (!G || $('game').classList.contains('hidden')) return;
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;
      if (e.key === 'ArrowLeft') { goTo(G.view - 1); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { goTo(G.view + 1); e.preventDefault(); }
      else if (e.key === 'ArrowUp' || e.key === 'Home') { goTo(0); e.preventDefault(); }
      else if (e.key === 'ArrowDown' || e.key === 'End') { goTo(G.moves.length); e.preventDefault(); }
      else if (e.key === 'f' || e.key === 'F') { flipped = !flipped; renderAll(); }
      else if (e.key === 'Escape') { closeModal(); closePromotion(); selected = -1; renderBoard(); }
    });
    window.addEventListener('beforeunload', () => { if (G && !G.over) saveGame(); });
    document.addEventListener('visibilitychange', () => { if (G) updateClocks(); });
  }

  init();
  // expose for debugging/tests
  window.__chessApp = { get game() { return G; }, newGame, applyMove, goHome };
})();
