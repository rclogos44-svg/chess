/*
 * Chess AI: iterative-deepening alpha-beta (PVS) with transposition table,
 * quiescence search, null-move pruning, late-move reductions, killer/history
 * move ordering and a tapered PeSTO-style evaluation.
 * Bots are weakened via depth limits, softmax move sampling and blunders.
 */
(function (global) {
  'use strict';
  const E = global.ChessEngine || require('./engine.js');
  const { PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, WHITE, F_CAPTURE, F_PROMO, mFrom, mTo, mPromo, mFlags, pidx } = E;

  const MATE = 30000, INF = 32000, MAX_PLY = 64;

  // ---- Evaluation tables (PeSTO, a8..h1 from white's view) ----
  const MG_VAL = [0, 82, 337, 365, 477, 1025, 0];
  const EG_VAL = [0, 94, 281, 297, 512, 936, 0];
  const PHASE = [0, 0, 1, 1, 2, 4, 0];
  const SEE_VAL = [0, 100, 320, 330, 500, 900, 20000];

  const T = {
    mg: [
      [],
      [0,0,0,0,0,0,0,0, 98,134,61,95,68,126,34,-11, -6,7,26,31,65,56,25,-20, -14,13,6,21,23,12,17,-23, -27,-2,-5,12,17,6,10,-25, -26,-4,-4,-10,3,3,33,-12, -35,-1,-20,-23,-15,24,38,-22, 0,0,0,0,0,0,0,0],
      [-167,-89,-34,-49,61,-97,-15,-107, -73,-41,72,36,23,62,7,-17, -47,60,37,65,84,129,73,44, -9,17,19,53,37,69,18,22, -13,4,16,13,28,19,21,-8, -23,-9,12,10,19,17,25,-16, -29,-53,-12,-3,-1,18,-14,-19, -105,-21,-58,-33,-17,-28,-19,-23],
      [-29,4,-82,-37,-25,-42,7,-8, -26,16,-18,-13,30,59,18,-47, -16,37,43,40,35,50,37,-2, -4,5,19,50,37,37,7,-2, -6,13,13,26,34,12,10,4, 0,15,15,15,14,27,18,10, 4,15,16,0,7,21,33,1, -33,-3,-14,-21,-13,-12,-39,-21],
      [32,42,32,51,63,9,31,43, 27,32,58,62,80,67,26,44, -5,19,26,36,17,45,61,16, -24,-11,7,26,24,35,-8,-20, -36,-26,-12,-1,9,-7,6,-23, -45,-25,-16,-17,3,0,-5,-33, -44,-16,-20,-9,-1,11,-6,-71, -19,-13,1,17,16,7,-37,-26],
      [-28,0,29,12,59,44,43,45, -24,-39,-5,1,-16,57,28,54, -13,-17,7,8,29,56,47,57, -27,-27,-16,-16,-1,17,-2,1, -9,-26,-9,-10,-2,-4,3,-3, -14,2,-11,-2,-5,2,14,5, -35,-8,11,2,8,15,-3,1, -1,-18,-9,10,-15,-25,-31,-50],
      [-65,23,16,-15,-56,-34,2,13, 29,-1,-20,-7,-8,-4,-38,-29, -9,24,2,-16,-20,6,22,-22, -17,-20,-12,-27,-30,-25,-14,-36, -49,-1,-27,-39,-46,-44,-33,-51, -14,-14,-22,-46,-44,-30,-15,-27, 1,7,-8,-64,-43,-16,9,8, -15,36,12,-54,8,-28,24,14],
    ],
    eg: [
      [],
      [0,0,0,0,0,0,0,0, 178,173,158,134,147,132,165,187, 94,100,85,67,56,53,82,84, 32,24,13,5,-2,4,17,17, 13,9,-3,-7,-7,-8,3,-1, 4,7,-6,1,0,-5,-1,-8, 13,8,8,10,13,0,2,-7, 0,0,0,0,0,0,0,0],
      [-58,-38,-13,-28,-31,-27,-63,-99, -25,-8,-25,-2,-9,-25,-24,-52, -24,-20,10,9,-1,-9,-19,-41, -17,3,22,22,22,11,8,-18, -18,-6,16,25,16,17,4,-18, -23,-3,-1,15,10,-3,-20,-22, -42,-20,-10,-5,-2,-20,-23,-44, -29,-51,-23,-15,-22,-18,-50,-64],
      [-14,-21,-11,-8,-7,-9,-17,-24, -8,-4,7,-12,-3,-13,-4,-14, 2,-8,0,-1,-2,6,0,4, -3,9,12,9,14,10,3,2, -6,3,13,19,7,10,-3,-9, -12,-3,8,10,13,3,-7,-15, -14,-18,-7,-1,4,-9,-15,-27, -23,-9,-23,-5,-9,-16,-5,-17],
      [13,10,18,15,12,12,8,5, 11,13,13,11,-3,3,8,3, 7,7,7,5,4,-3,-5,-3, 4,3,13,1,2,1,-1,2, 3,5,8,4,-5,-6,-8,-11, -4,0,-5,-1,-7,-12,-8,-16, -6,-6,0,2,-9,-9,-11,-3, -9,2,3,-1,-5,-13,4,-20],
      [-9,22,22,27,27,19,10,20, -17,20,32,41,58,25,30,0, -20,6,9,49,47,35,19,9, 3,22,24,45,57,40,57,36, -18,28,19,47,31,34,39,23, -16,-27,15,6,9,17,10,5, -22,-23,-30,-16,-16,-23,-36,-32, -33,-28,-22,-43,-5,-32,-20,-41],
      [-74,-35,-18,-18,-11,15,4,-17, -12,17,14,17,17,38,23,11, 10,17,23,15,20,45,44,13, -8,22,24,27,26,33,26,3, -18,-4,21,24,27,23,9,-11, -19,-3,11,21,23,16,7,-9, -27,-11,4,13,14,4,-5,-17, -53,-34,-21,-11,-28,-14,-24,-43],
    ],
  };

  // Combined material+PST lookups indexed by pidx(piece)*128 + sq, from white's view.
  const MG = new Int16Array(12 * 128), EG = new Int16Array(12 * 128);
  for (let t = 1; t <= 6; t++) {
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const sq = r * 16 + f;
      const wi = (7 - r) * 8 + f, bi = r * 8 + f;
      MG[pidx(t) * 128 + sq] = MG_VAL[t] + T.mg[t][wi];
      EG[pidx(t) * 128 + sq] = EG_VAL[t] + T.eg[t][wi];
      MG[pidx(-t) * 128 + sq] = -(MG_VAL[t] + T.mg[t][bi]);
      EG[pidx(-t) * 128 + sq] = -(EG_VAL[t] + T.eg[t][bi]);
    }
  }

  function centerDist(sq) {
    const f = sq & 7, r = sq >> 4;
    return Math.max(3 - f, f - 4) + Math.max(3 - r, r - 4);
  }

  // Static evaluation from the side-to-move's perspective.
  function evaluate(pos, simple) {
    const b = pos.board;
    let mg = 0, eg = 0, phase = 0, wb = 0, bb = 0, mat = 0;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p) continue;
      const i = pidx(p) * 128 + sq;
      mg += MG[i]; eg += EG[i];
      const t = p > 0 ? p : -p;
      phase += PHASE[t];
      if (t !== KING) mat += p > 0 ? SEE_VAL[t] : -SEE_VAL[t];
      if (p === BISHOP) wb++; else if (p === -BISHOP) bb++;
    }
    if (simple) return mat * pos.turn; // material only (beginner bots)
    if (phase > 24) phase = 24;
    let score = ((mg * phase + eg * (24 - phase)) / 24) | 0;
    if (wb >= 2) score += 30;
    if (bb >= 2) score -= 30;
    // Mop-up: help the winning side drive the lone king to the edge in endgames.
    if (phase <= 8 && Math.abs(mat) >= 400) {
      const strong = mat > 0 ? WHITE : -WHITE;
      const wk = pos.kingSq(strong), lk = pos.kingSq(-strong);
      const kd = Math.abs((wk & 7) - (lk & 7)) + Math.abs((wk >> 4) - (lk >> 4));
      score += strong * (centerDist(lk) * 12 + (14 - kd) * 5);
    }
    return score * pos.turn + 10;
  }

  function hasNonPawnMaterial(pos) {
    const b = pos.board, us = pos.turn;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const t = b[sq] * us;
      if (t >= KNIGHT && t <= QUEEN) return true;
    }
    return false;
  }

  const TT_BITS = 20, TT_SIZE = 1 << TT_BITS, TT_MASK = TT_SIZE - 1;
  const EXACT = 1, LOWER = 2, UPPER = 3;

  function Searcher() {
    this.ttKey = new Int32Array(TT_SIZE);
    this.ttMove = new Int32Array(TT_SIZE);
    this.ttScore = new Int32Array(TT_SIZE);
    this.ttDepth = new Int8Array(TT_SIZE);
    this.ttFlag = new Uint8Array(TT_SIZE);
    this.killers = new Int32Array(MAX_PLY * 2 + 4);
    this.hist = new Int32Array(12 * 128);
    this.simple = false;
  }
  const S = Searcher.prototype;

  S.clear = function () {
    this.ttKey.fill(0); this.ttFlag.fill(0); this.ttMove.fill(0);
  };

  S.isRepetition = function (pos) {
    const h = pos.history, len = h.length;
    for (let i = len - 2; i >= 0 && i >= len - pos.half; i -= 2) {
      if (h[i].lo === pos.hlo && h[i].hi === pos.hhi) return true;
    }
    return false;
  };

  S.scoreMoves = function (pos, moves, ttMove, ply) {
    const b = pos.board, scores = new Int32Array(moves.length);
    const k1 = this.killers[ply * 2], k2 = this.killers[ply * 2 + 1];
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      if (m === ttMove) { scores[i] = 10000000; continue; }
      const fl = mFlags(m);
      if (fl & F_CAPTURE) {
        const victim = Math.abs(b[mTo(m)]) || PAWN;
        const attacker = Math.abs(b[mFrom(m)]);
        scores[i] = 1000000 + victim * 100 - attacker;
      } else if (fl & F_PROMO) scores[i] = mPromo(m) === QUEEN ? 900000 : -1000;
      else if (m === k1) scores[i] = 800000;
      else if (m === k2) scores[i] = 700000;
      else scores[i] = this.hist[pidx(b[mFrom(m)]) * 128 + mTo(m)];
    }
    return scores;
  };

  function pickNext(moves, scores, i) {
    let best = i;
    for (let j = i + 1; j < moves.length; j++) if (scores[j] > scores[best]) best = j;
    if (best !== i) {
      const tm = moves[i]; moves[i] = moves[best]; moves[best] = tm;
      const ts = scores[i]; scores[i] = scores[best]; scores[best] = ts;
    }
    return moves[i];
  }

  S.checkTime = function () {
    if ((++this.nodes & 1023) === 0 && this.canStop && Date.now() > this.deadline) this.stopped = true;
  };

  S.qsearch = function (pos, alpha, beta, ply) {
    this.checkTime();
    if (this.stopped) return 0;
    const stand = evaluate(pos, this.simple);
    if (stand >= beta) return stand;
    if (ply >= MAX_PLY) return stand;
    if (stand > alpha) alpha = stand;
    const moves = pos.genPseudo([], true);
    const scores = this.scoreMoves(pos, moves, 0, ply);
    const us = pos.turn, b = pos.board;
    for (let i = 0; i < moves.length; i++) {
      const m = pickNext(moves, scores, i);
      if (!(mFlags(m) & F_PROMO)) {
        const victim = Math.abs(b[mTo(m)]) || PAWN;
        if (stand + SEE_VAL[victim] + 200 < alpha) continue; // delta pruning
      }
      pos.makeMove(m);
      if (pos.attacked(pos.kingSq(us), -us)) { pos.undoMove(); continue; }
      const score = -this.qsearch(pos, -beta, -alpha, ply + 1);
      pos.undoMove();
      if (this.stopped) return 0;
      if (score >= beta) return score;
      if (score > alpha) alpha = score;
    }
    return alpha;
  };

  S.negamax = function (pos, depth, alpha, beta, ply, allowNull) {
    this.checkTime();
    if (this.stopped) return 0;
    const root = ply === 0;
    if (!root) {
      if (pos.half >= 100 || this.isRepetition(pos)) return 0;
      if (alpha < -MATE + ply) alpha = -MATE + ply;
      if (beta > MATE - ply - 1) beta = MATE - ply - 1;
      if (alpha >= beta) return alpha;
    }
    const us = pos.turn;
    const inCheck = pos.attacked(pos.kingSq(us), -us);
    if (inCheck && ply < MAX_PLY) depth++;
    if (depth <= 0 || ply >= MAX_PLY) return this.qsearch(pos, alpha, beta, ply);

    const idx = pos.hlo & TT_MASK;
    let ttMove = 0;
    if (this.ttFlag[idx] && this.ttKey[idx] === pos.hhi) {
      ttMove = this.ttMove[idx];
      if (!root && this.ttDepth[idx] >= depth) {
        let s = this.ttScore[idx];
        if (s > MATE - 1000) s -= ply; else if (s < -MATE + 1000) s += ply;
        const f = this.ttFlag[idx];
        if (f === EXACT || (f === LOWER && s >= beta) || (f === UPPER && s <= alpha)) return s;
      }
    }

    const pvNode = beta - alpha > 1;
    if (allowNull && !inCheck && !pvNode && depth >= 3 && hasNonPawnMaterial(pos) && evaluate(pos, this.simple) >= beta) {
      const R = depth > 6 ? 3 : 2;
      pos.makeNull();
      const s = -this.negamax(pos, depth - 1 - R, -beta, -beta + 1, ply + 1, false);
      pos.undoNull();
      if (this.stopped) return 0;
      if (s >= beta && s < MATE - 1000) return beta;
    }

    const moves = pos.genPseudo([], false);
    const scores = this.scoreMoves(pos, moves, ttMove, ply);
    const origAlpha = alpha, b = pos.board;
    let best = -INF, bestMove = 0, legal = 0;
    for (let i = 0; i < moves.length; i++) {
      const m = pickNext(moves, scores, i);
      const fl = mFlags(m);
      const quiet = !(fl & (F_CAPTURE | F_PROMO));
      const movingIdx = pidx(b[mFrom(m)]) * 128 + mTo(m);
      if (root && m === this.exclude) continue;
      pos.makeMove(m);
      if (pos.attacked(pos.kingSq(us), -us)) { pos.undoMove(); continue; }
      legal++;
      const noise = root && this.noise ? this.noise.get(m) || 0 : 0;
      let score;
      if (noise) {
        score = noise - this.negamax(pos, depth - 1, -(beta - noise), -(alpha - noise), ply + 1, true);
      } else if (legal === 1) {
        score = -this.negamax(pos, depth - 1, -beta, -alpha, ply + 1, true);
      } else {
        let R = 0;
        if (depth >= 3 && legal > 3 && quiet && !inCheck && !pos.inCheck()) {
          R = legal > 8 ? 2 : 1;
          if (pvNode) R--;
        }
        score = -this.negamax(pos, depth - 1 - R, -alpha - 1, -alpha, ply + 1, true);
        if (score > alpha && R > 0) score = -this.negamax(pos, depth - 1, -alpha - 1, -alpha, ply + 1, true);
        if (score > alpha && score < beta) score = -this.negamax(pos, depth - 1, -beta, -alpha, ply + 1, true);
      }
      pos.undoMove();
      if (this.stopped) return 0;
      if (score > best) {
        best = score; bestMove = m;
        if (root) { this.rootBest = m; this.rootScore = score; }
        if (score > alpha) {
          alpha = score;
          if (alpha >= beta) {
            if (quiet) {
              if (this.killers[ply * 2] !== m) { this.killers[ply * 2 + 1] = this.killers[ply * 2]; this.killers[ply * 2] = m; }
              this.hist[movingIdx] += depth * depth;
              if (this.hist[movingIdx] > 600000) for (let j = 0; j < this.hist.length; j++) this.hist[j] >>= 1;
            }
            break;
          }
        }
      }
    }
    if (legal === 0) return inCheck ? -MATE + ply : 0;

    if (root && this.exclude) return best;
    let store = best;
    if (store > MATE - 1000) store += ply; else if (store < -MATE + 1000) store -= ply;
    this.ttKey[idx] = pos.hhi;
    this.ttMove[idx] = bestMove;
    this.ttScore[idx] = store;
    this.ttDepth[idx] = depth;
    this.ttFlag[idx] = best <= origAlpha ? UPPER : best >= beta ? LOWER : EXACT;
    return best;
  };

  S.reset = function (opts) {
    this.nodes = 0; this.stopped = false; this.canStop = false;
    this.deadline = opts.timeMs ? Date.now() + opts.timeMs : Infinity;
    this.simple = !!opts.simple;
    this.killers.fill(0);
    for (let j = 0; j < this.hist.length; j++) this.hist[j] >>= 2;
  };

  // Iterative deepening search. Returns {move, score, depth, nodes}.
  S.think = function (pos, opts) {
    opts = opts || {};
    this.reset(opts);
    const legal = pos.moves().filter((m) => m !== opts.exclude);
    if (!legal.length) return { move: 0, score: 0, depth: 0, nodes: 0 };
    this.exclude = opts.exclude || 0;
    this.noise = null;
    if (opts.noise) {
      this.noise = new Map();
      for (const m of legal) this.noise.set(m, (Math.random() * opts.noise) | 0);
    }
    const maxDepth = opts.maxDepth || 64, start = Date.now();
    let best = legal[0], bestScore = 0, done = 0;
    if (legal.length === 1 && opts.timeMs) return { move: best, score: evaluate(pos), depth: 0, nodes: 0 };
    for (let d = 1; d <= maxDepth; d++) {
      this.rootBest = 0;
      const s = this.negamax(pos, d, -INF, INF, 0, false);
      if (this.stopped) {
        // a partial iteration that already improved on the previous best is still usable
        if (this.rootBest && this.rootScore > bestScore && this.rootBest !== best) { best = this.rootBest; bestScore = this.rootScore; }
        break;
      }
      if (this.rootBest) { best = this.rootBest; bestScore = s; }
      done = d;
      this.canStop = true;
      if (Math.abs(s) > MATE - 200 && d > 4) break;
      if (opts.timeMs && Date.now() - start > opts.timeMs * 0.55) break;
    }
    this.noise = null;
    this.exclude = 0;
    return { move: best, score: bestScore, depth: done, nodes: this.nodes };
  };

  // Exact score for every root move at a fixed depth (used for weaker bots).
  S.rootScores = function (pos, depth, opts) {
    opts = opts || {};
    this.reset(opts);
    const legal = pos.moves(), out = [];
    for (const m of legal) {
      pos.makeMove(m);
      let s;
      if (depth <= 1 && opts.noQuiescence) s = -evaluate(pos, this.simple);
      else if (pos.moves().length === 0) s = pos.inCheck() ? MATE - 1 : 0;
      else if (this.isRepetition(pos)) s = 0;
      else s = -this.negamax(pos, depth - 1, -INF, INF, 1, true);
      pos.undoMove();
      out.push({ move: m, score: s });
    }
    return out;
  };

  // Pick among the top `topN` moves, weighted by softmax(score / temp).
  function softmaxPick(list, temp, topN) {
    for (const x of list) x.c = Math.max(-3000, Math.min(3000, x.score));
    list = list.slice().sort((a, b) => b.c - a.c).slice(0, topN || 4);
    const max = list[0].c;
    let sum = 0;
    for (const x of list) { x.w = Math.exp((x.c - max) / temp); sum += x.w; }
    let r = Math.random() * sum;
    for (const x of list) { r -= x.w; if (r <= 0) return x; }
    return list[list.length - 1];
  }

  /*
   * Bot config:
   *  bookPlies    plays opening-book moves for this many plies (half-moves)
   *  favorites    opening names this bot prefers when choosing book moves
   *  random       probability of a completely random move
   *  shallow      probability of a "human" mistake: a natural-looking move chosen
   *               by looking only one move ahead (doesn't see the reply, so it hangs pieces)
   *  shallowTemp  randomness of those shallow moves (centipawns)
   *  depth        fixed search depth (sampled bots) or max depth (engine bots)
   *  topN         only the best N moves are candidates (default 4)
 *  temp         softmax temperature in centipawns for normal moves (0 = always best)
   *  simple       material-only evaluation
   *  time         ms of thinking for engine bots
   *  noise        random centipawn bonus per root move (engine bots)
   */
  function chooseMove(pos, cfg, searcher, ctx) {
    const legal = pos.moves();
    if (!legal.length) return null;
    searcher = searcher || new Searcher();
    ctx = ctx || {};
    const ply = pos.history.length + (ctx.plyOffset || 0);

    const Book = global.ChessBook || (typeof require !== 'undefined' ? require('./book.js') : null);
    if (Book && ply < (cfg.bookPlies || 0)) {
      const u = Book.bookMove(E.Chess, pos.fen(), cfg.favorites);
      const m = u && pos.moveFromUci(u);
      if (m) return { move: m, uci: u, score: null, depth: 0, kind: 'book' };
    }

    if (cfg.random && Math.random() < cfg.random) {
      const m = legal[(Math.random() * legal.length) | 0];
      return { move: m, uci: pos.uci(m), score: null, depth: 0, kind: 'random' };
    }

    if (cfg.shallow && Math.random() < cfg.shallow) {
      const list = searcher.rootScores(pos, 1, { simple: cfg.simple, noQuiescence: true });
      const x = softmaxPick(list, cfg.shallowTemp || 40, cfg.topN || 4);
      return { move: x.move, uci: pos.uci(x.move), score: x.score, depth: 1, kind: 'shallow' };
    }

    if (cfg.temp) {
      const list = searcher.rootScores(pos, cfg.depth || 1, { simple: cfg.simple });
      const x = softmaxPick(list, cfg.temp, cfg.topN || 4);
      return { move: x.move, uci: pos.uci(x.move), score: x.score, depth: cfg.depth || 1, kind: 'sampled' };
    }

    const noise = ply < 16 ? Math.max(cfg.noise || 0, cfg.openingNoise || 0) : cfg.noise || 0;
    const r = searcher.think(pos, { timeMs: cfg.time || 1000, maxDepth: cfg.depth || 64, noise });
    return { move: r.move, uci: pos.uci(r.move), score: r.score, depth: r.depth, nodes: r.nodes, kind: 'search' };
  }

  /*
   * Analyse a position for game review / move feedback.
   * Scores are from the side to move's point of view, in centipawns.
   * Mates are reported as mate = N (side to move mates in N) or -N (gets mated);
   * mate = 0 means the side to move is already checkmated.
   */
  function analyze(pos, opts, searcher) {
    opts = opts || {};
    searcher = searcher || new Searcher();
    const legal = pos.moves();
    if (!legal.length) {
      return pos.inCheck() ? { cp: -MATE, mate: 0, best: null, second: null, depth: 0, legal: 0 } : { cp: 0, mate: null, best: null, second: null, depth: 0, legal: 0 };
    }
    const toMate = (s) => (s > MATE - 1000 ? Math.ceil((MATE - s) / 2) : s < -MATE + 1000 ? -Math.ceil((MATE + s) / 2) : null);
    const r = searcher.think(pos, { timeMs: opts.timeMs || 500, maxDepth: opts.maxDepth || 64 });
    const out = { cp: r.score, mate: toMate(r.score), best: pos.uci(r.move), second: null, secondMate: null, depth: r.depth, legal: legal.length };
    if (legal.length > 1 && opts.second !== false) {
      const r2 = searcher.think(pos, { timeMs: (opts.timeMs || 500) * 0.5, maxDepth: Math.max(1, r.depth - 1), exclude: r.move });
      out.second = r2.score; out.secondMate = toMate(r2.score); out.secondMove = pos.uci(r2.move);
    }
    return out;
  }

  const api = { Searcher, evaluate, chooseMove, analyze, MATE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.ChessAI = api;
})(typeof self !== 'undefined' ? self : this);
