/*
 * Chess rules engine.
 * 0x88 board representation, full legal move generation (castling, en passant,
 * promotion), SAN/UCI/FEN, check/mate/stalemate and all draw rules.
 * Works in the browser (window.ChessEngine), in Web Workers and in Node.
 */
(function (global) {
  'use strict';

  const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
  const WHITE = 1, BLACK = -1;
  const F_CAPTURE = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8, F_PROMO = 16;
  const WK = 1, WQ = 2, BK = 4, BQ = 8;
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const KNIGHT_D = [33, 31, 18, 14, -33, -31, -18, -14];
  const BISHOP_D = [17, 15, -17, -15];
  const ROOK_D = [16, -16, 1, -1];
  const KING_D = [17, 15, -17, -15, 16, -16, 1, -1];
  const PIECE_CHARS = ' pnbrqk';

  function sqName(sq) { return 'abcdefgh'[sq & 7] + ((sq >> 4) + 1); }
  function sqParse(s) {
    if (!s || s.length < 2) return -1;
    const f = s.charCodeAt(0) - 97, r = s.charCodeAt(1) - 49;
    if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
    return r * 16 + f;
  }
  const mFrom = (m) => m & 127;
  const mTo = (m) => (m >> 7) & 127;
  const mPromo = (m) => (m >> 14) & 7;
  const mFlags = (m) => (m >> 17) & 31;
  function encode(from, to, promo, flags) { return from | (to << 7) | (promo << 14) | (flags << 17); }
  const pidx = (p) => (p > 0 ? p - 1 : 5 - p); // 0..11

  // ---- Zobrist keys (deterministic PRNG so worker & page agree) ----
  let seed = 0x2545F491;
  function rnd32() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; }
  const ZPL = new Int32Array(12 * 128), ZPH = new Int32Array(12 * 128);
  for (let i = 0; i < ZPL.length; i++) { ZPL[i] = rnd32(); ZPH[i] = rnd32(); }
  const ZCL = new Int32Array(16), ZCH = new Int32Array(16);
  for (let i = 0; i < 16; i++) { ZCL[i] = rnd32(); ZCH[i] = rnd32(); }
  const ZEL = new Int32Array(8), ZEH = new Int32Array(8);
  for (let i = 0; i < 8; i++) { ZEL[i] = rnd32(); ZEH[i] = rnd32(); }
  const ZSL = rnd32(), ZSH = rnd32();

  const CASTLE_MASK = new Uint8Array(128).fill(15);
  CASTLE_MASK[0] = 15 & ~WQ; CASTLE_MASK[7] = 15 & ~WK; CASTLE_MASK[4] = 15 & ~(WK | WQ);
  CASTLE_MASK[112] = 15 & ~BQ; CASTLE_MASK[119] = 15 & ~BK; CASTLE_MASK[116] = 15 & ~(BK | BQ);

  function Chess(fen) {
    this.board = new Int8Array(128);
    this.kings = [0, 0];
    this.load(fen || START_FEN);
  }
  const P = Chess.prototype;

  P.load = function (fen) {
    const parts = String(fen).trim().split(/\s+/);
    if (parts.length < 2) throw new Error('Invalid FEN');
    const b = this.board; b.fill(0);
    let r = 7, f = 0, wk = 0, bk = 0;
    for (const ch of parts[0]) {
      if (ch === '/') { r--; f = 0; continue; }
      if (ch >= '1' && ch <= '8') { f += +ch; continue; }
      const t = PIECE_CHARS.indexOf(ch.toLowerCase());
      if (t <= 0 || r < 0 || f > 7) throw new Error('Invalid FEN');
      const p = ch === ch.toUpperCase() ? t : -t;
      b[r * 16 + f] = p;
      if (p === KING) { this.kings[0] = r * 16 + f; wk++; }
      if (p === -KING) { this.kings[1] = r * 16 + f; bk++; }
      f++;
    }
    if (wk !== 1 || bk !== 1) throw new Error('Invalid FEN: need exactly one king per side');
    this.turn = parts[1] === 'b' ? BLACK : WHITE;
    let c = 0; const cs = parts[2] || '-';
    if (cs.includes('K') && b[4] === KING && b[7] === ROOK) c |= WK;
    if (cs.includes('Q') && b[4] === KING && b[0] === ROOK) c |= WQ;
    if (cs.includes('k') && b[116] === -KING && b[119] === -ROOK) c |= BK;
    if (cs.includes('q') && b[116] === -KING && b[112] === -ROOK) c |= BQ;
    this.castling = c;
    this.ep = parts[3] && parts[3] !== '-' ? sqParse(parts[3]) : -1;
    this.half = parseInt(parts[4], 10) || 0;
    this.full = parseInt(parts[5], 10) || 1;
    this.history = [];
    this.computeHash();
  };

  P.computeHash = function () {
    let lo = 0, hi = 0;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = this.board[sq];
      if (p) { const k = pidx(p) * 128 + sq; lo ^= ZPL[k]; hi ^= ZPH[k]; }
    }
    lo ^= ZCL[this.castling]; hi ^= ZCH[this.castling];
    if (this.ep !== -1) { lo ^= ZEL[this.ep & 7]; hi ^= ZEH[this.ep & 7]; }
    if (this.turn === BLACK) { lo ^= ZSL; hi ^= ZSH; }
    this.hlo = lo; this.hhi = hi;
  };

  P.fen = function () {
    let s = '';
    for (let r = 7; r >= 0; r--) {
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.board[r * 16 + f];
        if (!p) { empty++; continue; }
        if (empty) { s += empty; empty = 0; }
        const ch = PIECE_CHARS[Math.abs(p)];
        s += p > 0 ? ch.toUpperCase() : ch;
      }
      if (empty) s += empty;
      if (r) s += '/';
    }
    let c = '';
    if (this.castling & WK) c += 'K';
    if (this.castling & WQ) c += 'Q';
    if (this.castling & BK) c += 'k';
    if (this.castling & BQ) c += 'q';
    return [s, this.turn === WHITE ? 'w' : 'b', c || '-', this.ep === -1 ? '-' : sqName(this.ep), this.half, this.full].join(' ');
  };

  P.kingSq = function (color) { return this.kings[color === WHITE ? 0 : 1]; };

  P.attacked = function (sq, by) {
    const b = this.board;
    let s;
    if (by === WHITE) {
      s = sq - 15; if (!(s & 0x88) && b[s] === PAWN) return true;
      s = sq - 17; if (!(s & 0x88) && b[s] === PAWN) return true;
    } else {
      s = sq + 15; if (!(s & 0x88) && b[s] === -PAWN) return true;
      s = sq + 17; if (!(s & 0x88) && b[s] === -PAWN) return true;
    }
    const n = by * KNIGHT, k = by * KING;
    for (let i = 0; i < 8; i++) {
      s = sq + KNIGHT_D[i]; if (!(s & 0x88) && b[s] === n) return true;
      s = sq + KING_D[i]; if (!(s & 0x88) && b[s] === k) return true;
    }
    const bi = by * BISHOP, ro = by * ROOK, qu = by * QUEEN;
    for (let i = 0; i < 4; i++) {
      let d = BISHOP_D[i]; s = sq + d;
      while (!(s & 0x88)) { const p = b[s]; if (p) { if (p === bi || p === qu) return true; break; } s += d; }
      d = ROOK_D[i]; s = sq + d;
      while (!(s & 0x88)) { const p = b[s]; if (p) { if (p === ro || p === qu) return true; break; } s += d; }
    }
    return false;
  };

  P.inCheck = function () { return this.attacked(this.kingSq(this.turn), -this.turn); };

  // Pseudo-legal move generation. capturesOnly also includes promotions.
  P.genPseudo = function (out, capturesOnly) {
    const b = this.board, us = this.turn;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p || (p > 0) !== (us > 0)) continue;
      const t = p * us;
      if (t === PAWN) {
        const dir = 16 * us, rank = sq >> 4;
        const startRank = us === WHITE ? 1 : 6, promoRank = us === WHITE ? 7 : 0;
        const to = sq + dir;
        if (!b[to]) {
          if ((to >> 4) === promoRank) {
            for (let pr = QUEEN; pr >= KNIGHT; pr--) out.push(encode(sq, to, pr, F_PROMO));
          } else if (!capturesOnly) {
            out.push(encode(sq, to, 0, 0));
            if (rank === startRank && !b[to + dir]) out.push(encode(sq, to + dir, 0, F_DOUBLE));
          }
        }
        for (let i = -1; i <= 1; i += 2) {
          const t2 = to + i;
          if (t2 & 0x88) continue;
          const q = b[t2];
          if (q && (q > 0) !== (us > 0)) {
            if ((t2 >> 4) === promoRank) {
              for (let pr = QUEEN; pr >= KNIGHT; pr--) out.push(encode(sq, t2, pr, F_PROMO | F_CAPTURE));
            } else out.push(encode(sq, t2, 0, F_CAPTURE));
          } else if (t2 === this.ep) {
            out.push(encode(sq, t2, 0, F_CAPTURE | F_EP));
          }
        }
      } else if (t === KNIGHT || t === KING) {
        const D = t === KNIGHT ? KNIGHT_D : KING_D;
        for (let i = 0; i < 8; i++) {
          const to = sq + D[i];
          if (to & 0x88) continue;
          const q = b[to];
          if (!q) { if (!capturesOnly) out.push(encode(sq, to, 0, 0)); }
          else if ((q > 0) !== (us > 0)) out.push(encode(sq, to, 0, F_CAPTURE));
        }
      } else {
        const D = t === BISHOP ? BISHOP_D : t === ROOK ? ROOK_D : KING_D;
        for (let i = 0; i < D.length; i++) {
          const d = D[i];
          let to = sq + d;
          while (!(to & 0x88)) {
            const q = b[to];
            if (!q) { if (!capturesOnly) out.push(encode(sq, to, 0, 0)); }
            else { if ((q > 0) !== (us > 0)) out.push(encode(sq, to, 0, F_CAPTURE)); break; }
            to += d;
          }
        }
      }
    }
    if (!capturesOnly && this.castling) {
      const them = -us;
      if (us === WHITE) {
        if ((this.castling & WK) && !b[5] && !b[6] && !this.attacked(4, them) && !this.attacked(5, them) && !this.attacked(6, them))
          out.push(encode(4, 6, 0, F_CASTLE));
        if ((this.castling & WQ) && !b[1] && !b[2] && !b[3] && !this.attacked(4, them) && !this.attacked(3, them) && !this.attacked(2, them))
          out.push(encode(4, 2, 0, F_CASTLE));
      } else {
        if ((this.castling & BK) && !b[117] && !b[118] && !this.attacked(116, them) && !this.attacked(117, them) && !this.attacked(118, them))
          out.push(encode(116, 118, 0, F_CASTLE));
        if ((this.castling & BQ) && !b[113] && !b[114] && !b[115] && !this.attacked(116, them) && !this.attacked(115, them) && !this.attacked(114, them))
          out.push(encode(116, 114, 0, F_CASTLE));
      }
    }
    return out;
  };

  P.makeMove = function (m) {
    const b = this.board, from = mFrom(m), to = mTo(m), fl = mFlags(m), us = this.turn;
    const piece = b[from];
    let capSq = to;
    if (fl & F_EP) capSq = to - 16 * us;
    const captured = b[capSq];
    this.history.push({ m, captured, castling: this.castling, ep: this.ep, half: this.half, lo: this.hlo, hi: this.hhi });
    let lo = this.hlo, hi = this.hhi, k;
    k = pidx(piece) * 128 + from; lo ^= ZPL[k]; hi ^= ZPH[k];
    if (captured) { k = pidx(captured) * 128 + capSq; lo ^= ZPL[k]; hi ^= ZPH[k]; b[capSq] = 0; }
    const placed = (fl & F_PROMO) ? mPromo(m) * us : piece;
    b[from] = 0; b[to] = placed;
    k = pidx(placed) * 128 + to; lo ^= ZPL[k]; hi ^= ZPH[k];
    if (piece * us === KING) this.kings[us === WHITE ? 0 : 1] = to;
    if (fl & F_CASTLE) {
      let rf, rt;
      if (to > from) { rf = from + 3; rt = from + 1; } else { rf = from - 4; rt = from - 1; }
      const rook = b[rf]; b[rf] = 0; b[rt] = rook;
      k = pidx(rook) * 128 + rf; lo ^= ZPL[k]; hi ^= ZPH[k];
      k = pidx(rook) * 128 + rt; lo ^= ZPL[k]; hi ^= ZPH[k];
    }
    const nc = this.castling & CASTLE_MASK[from] & CASTLE_MASK[to];
    if (nc !== this.castling) { lo ^= ZCL[this.castling] ^ ZCL[nc]; hi ^= ZCH[this.castling] ^ ZCH[nc]; this.castling = nc; }
    if (this.ep !== -1) { lo ^= ZEL[this.ep & 7]; hi ^= ZEH[this.ep & 7]; }
    this.ep = -1;
    if (fl & F_DOUBLE) {
      // only record en-passant square when a capture is actually possible
      const ep = -us * PAWN;
      if ((!((to - 1) & 0x88) && b[to - 1] === ep) || (!((to + 1) & 0x88) && b[to + 1] === ep)) {
        this.ep = from + 16 * us; lo ^= ZEL[this.ep & 7]; hi ^= ZEH[this.ep & 7];
      }
    }
    this.half = (piece * us === PAWN || captured) ? 0 : this.half + 1;
    if (us === BLACK) this.full++;
    this.turn = -us; lo ^= ZSL; hi ^= ZSH;
    this.hlo = lo; this.hhi = hi;
  };

  P.undoMove = function () {
    const h = this.history.pop();
    if (!h) return 0;
    const b = this.board, m = h.m, from = mFrom(m), to = mTo(m), fl = mFlags(m);
    this.turn = -this.turn;
    const us = this.turn;
    const piece = (fl & F_PROMO) ? PAWN * us : b[to];
    b[from] = piece; b[to] = 0;
    if (h.captured) b[(fl & F_EP) ? to - 16 * us : to] = h.captured;
    if (piece * us === KING) this.kings[us === WHITE ? 0 : 1] = from;
    if (fl & F_CASTLE) {
      let rf, rt;
      if (to > from) { rf = from + 3; rt = from + 1; } else { rf = from - 4; rt = from - 1; }
      b[rf] = b[rt]; b[rt] = 0;
    }
    this.castling = h.castling; this.ep = h.ep; this.half = h.half;
    this.hlo = h.lo; this.hhi = h.hi;
    if (us === BLACK) this.full--;
    return m;
  };

  // Null move (search only)
  P.makeNull = function () {
    this.history.push({ m: 0, captured: 0, castling: this.castling, ep: this.ep, half: this.half, lo: this.hlo, hi: this.hhi });
    if (this.ep !== -1) { this.hlo ^= ZEL[this.ep & 7]; this.hhi ^= ZEH[this.ep & 7]; this.ep = -1; }
    this.turn = -this.turn; this.hlo ^= ZSL; this.hhi ^= ZSH; this.half++;
  };
  P.undoNull = function () {
    const h = this.history.pop();
    this.turn = -this.turn; this.ep = h.ep; this.half = h.half; this.hlo = h.lo; this.hhi = h.hi;
  };

  P.moves = function () {
    const pseudo = this.genPseudo([], false), legal = [], us = this.turn;
    for (let i = 0; i < pseudo.length; i++) {
      this.makeMove(pseudo[i]);
      if (!this.attacked(this.kingSq(us), -us)) legal.push(pseudo[i]);
      this.undoMove();
    }
    return legal;
  };

  P.isInsufficientMaterial = function () {
    let minors = 0, knights = 0; const bishopColors = [];
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const t = Math.abs(this.board[sq]);
      if (!t || t === KING) continue;
      if (t === PAWN || t === ROOK || t === QUEEN) return false;
      minors++;
      if (t === KNIGHT) knights++;
      else bishopColors.push(((sq >> 4) + (sq & 7)) & 1);
    }
    if (minors <= 1) return true;
    if (knights === 0 && bishopColors.every((c) => c === bishopColors[0])) return true;
    return false;
  };

  // How many times the current position occurred before (within reversible span)
  P.repetitionCount = function () {
    let n = 0;
    const h = this.history, len = h.length;
    for (let i = len - 2; i >= 0 && i >= len - this.half; i -= 2) {
      if (h[i].lo === this.hlo && h[i].hi === this.hhi) n++;
    }
    return n;
  };

  P.status = function () {
    const legal = this.moves();
    if (legal.length === 0) {
      if (this.inCheck()) return { over: true, result: this.turn === WHITE ? '0-1' : '1-0', reason: 'checkmate' };
      return { over: true, result: '1/2-1/2', reason: 'stalemate' };
    }
    if (this.isInsufficientMaterial()) return { over: true, result: '1/2-1/2', reason: 'insufficient material' };
    if (this.half >= 100) return { over: true, result: '1/2-1/2', reason: '50-move rule' };
    if (this.repetitionCount() >= 2) return { over: true, result: '1/2-1/2', reason: 'repetition' };
    return { over: false };
  };

  P.san = function (m, legal) {
    legal = legal || this.moves();
    const b = this.board, from = mFrom(m), to = mTo(m), fl = mFlags(m);
    const piece = b[from], t = Math.abs(piece);
    let s;
    if (fl & F_CASTLE) s = to > from ? 'O-O' : 'O-O-O';
    else {
      s = '';
      if (t !== PAWN) {
        s = PIECE_CHARS[t].toUpperCase();
        let ambig = false, sameFile = false, sameRank = false;
        for (const o of legal) {
          if (o === m || mTo(o) !== to || mFrom(o) === from || b[mFrom(o)] !== piece) continue;
          ambig = true;
          if ((mFrom(o) & 7) === (from & 7)) sameFile = true;
          if ((mFrom(o) >> 4) === (from >> 4)) sameRank = true;
        }
        if (ambig) {
          if (!sameFile) s += 'abcdefgh'[from & 7];
          else if (!sameRank) s += (from >> 4) + 1;
          else s += sqName(from);
        }
      }
      if (fl & F_CAPTURE) { if (t === PAWN) s += 'abcdefgh'[from & 7]; s += 'x'; }
      s += sqName(to);
      if (fl & F_PROMO) s += '=' + PIECE_CHARS[mPromo(m)].toUpperCase();
    }
    this.makeMove(m);
    if (this.inCheck()) s += this.moves().length === 0 ? '#' : '+';
    this.undoMove();
    return s;
  };

  P.uci = function (m) {
    return sqName(mFrom(m)) + sqName(mTo(m)) + (mPromo(m) ? PIECE_CHARS[mPromo(m)] : '');
  };

  P.moveFromUci = function (u) {
    const from = sqParse(u.slice(0, 2)), to = sqParse(u.slice(2, 4));
    const pr = u.length > 4 ? PIECE_CHARS.indexOf(u[4].toLowerCase()) : 0;
    for (const m of this.moves()) {
      if (mFrom(m) === from && mTo(m) === to && mPromo(m) === pr) return m;
    }
    return 0;
  };

  P.moveFromSan = function (san) {
    const clean = (x) => x.replace(/[+#?!]/g, '').replace(/0/g, 'O');
    const target = clean(san);
    const legal = this.moves();
    for (const m of legal) if (clean(this.san(m, legal)) === target) return m;
    return 0;
  };

  // piece on a square given algebraic name: returns {type:'p'..'k', color:'w'|'b'} or null
  P.get = function (name) {
    const p = this.board[sqParse(name)];
    if (!p) return null;
    return { type: PIECE_CHARS[Math.abs(p)], color: p > 0 ? 'w' : 'b' };
  };

  Chess.prototype.perft = function (depth) {
    if (depth === 0) return 1;
    const moves = this.moves();
    if (depth === 1) return moves.length;
    let n = 0;
    for (const m of moves) { this.makeMove(m); n += this.perft(depth - 1); this.undoMove(); }
    return n;
  };

  const api = {
    Chess, START_FEN, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, WHITE, BLACK,
    F_CAPTURE, F_EP, F_CASTLE, F_DOUBLE, F_PROMO, PIECE_CHARS,
    mFrom, mTo, mPromo, mFlags, encode, sqName, sqParse, pidx,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.ChessEngine = api;
})(typeof self !== 'undefined' ? self : this);
