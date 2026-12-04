/*
 * Game review: move classification (Brilliant, Great, Best, ... Blunder),
 * accuracy and an estimated game rating. Pure functions, usable in Node.
 */
(function (global) {
  'use strict';
  const E = global.ChessEngine || require('./engine.js');
  const { mFrom, mTo, mFlags, F_CAPTURE } = E;

  const CLASSES = {
    brilliant: { label: 'Brilliant', symbol: '!!', color: '#26c2a3', text: 'is brilliant' },
    great: { label: 'Great', symbol: '!', color: '#749bbf', text: 'is a great move' },
    best: { label: 'Best', symbol: '★', color: '#81b64c', text: 'is best' },
    excellent: { label: 'Excellent', symbol: '👍', color: '#81b64c', text: 'is excellent' },
    good: { label: 'Good', symbol: '✓', color: '#95b776', text: 'is good' },
    book: { label: 'Book', symbol: '📖', color: '#d5a47d', text: 'is a book move' },
    inaccuracy: { label: 'Inaccuracy', symbol: '?!', color: '#f7c631', text: 'is an inaccuracy' },
    mistake: { label: 'Mistake', symbol: '?', color: '#ffa459', text: 'is a mistake' },
    miss: { label: 'Miss', symbol: '✕', color: '#ff7769', text: 'is a miss' },
    blunder: { label: 'Blunder', symbol: '??', color: '#fa412d', text: 'is a blunder' },
    forced: { label: 'Forced', symbol: '→', color: '#97af8b', text: 'is forced' },
  };
  const ORDER = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];
  const VALUE = [0, 1, 3, 3, 5, 9, 0];

  // Win probability (0-100) for the side whose score this is.
  function winPct(cp, mate) {
    if (mate !== null && mate !== undefined) return mate > 0 ? 100 : mate < 0 || mate === 0 ? 0 : 50;
    return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
  }

  // Analysis result (side-to-move POV) -> white-POV {cp, mate, win}
  function toWhite(a, turn) {
    if (!a) return null;
    let mate = a.mate;
    if (mate === 0) mate = -0.5; // side to move is already checkmated
    const sign = turn === 1 ? 1 : -1;
    const m = mate === null || mate === undefined ? null : mate * sign;
    const cp = m !== null ? (m > 0 ? 10000 : -10000) : a.cp * sign;
    return { cp, mate: m, win: winPct(cp, m) };
  }

  // Static exchange: best material gain (pawn units) for the side to move capturing on `sq`.
  function see(pos, sq) {
    const target = Math.abs(pos.board[sq]);
    if (!target) return 0;
    let best = null, bestVal = Infinity;
    for (const m of pos.moves()) {
      if (mTo(m) !== sq || !(mFlags(m) & F_CAPTURE)) continue;
      const v = VALUE[Math.abs(pos.board[mFrom(m)])] || 100;
      if (v < bestVal) { bestVal = v; best = m; }
    }
    if (!best) return 0;
    pos.makeMove(best);
    const gain = (target === 6 ? 100 : VALUE[target]) - see(pos, sq);
    pos.undoMove();
    return Math.max(0, gain);
  }

  // After `move` was played (pos = position after, opponent to move): how much material
  // the mover is offering (pawn units), net of what the move itself captured.
  function sacrificeAmount(posAfter, capturedValue) {
    const moverSign = -posAfter.turn;
    let maxGain = 0;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = posAfter.board[sq];
      if (!p || Math.sign(p) !== moverSign) continue;
      const t = Math.abs(p);
      if (t === 6 || t === 1) continue; // pawns and king don't count as sacrifices
      const g = see(posAfter, sq);
      if (g > maxGain) maxGain = g;
    }
    return maxGain - capturedValue;
  }

  /*
   * How much a move cost, on a 0-100 scale.
   * Mostly the drop in win probability. But when one side is already completely winning,
   * win probability barely moves (0% stays 0%), so throwing away more material would look
   * free. So we also count the centipawn loss as if the position were equal, at reduced weight.
   */
  function effectiveLoss(before, after, mover) {
    const w = (x) => (mover === 1 ? x.win : 100 - x.win);
    const winLoss = Math.max(0, w(before) - w(after));
    const matedBefore = before.mate !== null && before.mate * mover < 0;
    const matedAfter = after.mate !== null && after.mate * mover < 0;
    // had a forced mate and let it slip
    if (before.mate !== null && before.mate * mover > 0 && !(after.mate !== null && after.mate * mover > 0)) return Math.max(winLoss, 6);
    // walking into a forced mate that wasn't there before
    if (!matedBefore && matedAfter) return Math.max(winLoss, 15);
    // already getting mated: speeding it up by 2+ moves is an inaccuracy
    if (matedBefore && matedAfter) return Math.abs(after.mate) < Math.abs(before.mate) - 1 ? Math.max(winLoss, 6) : winLoss;
    if (before.mate !== null || after.mate !== null) return winLoss;
    const cpLoss = Math.max(0, (before.cp - after.cp) * mover);
    const neutral = 50 - winPct(-Math.min(cpLoss, 2000), null);
    return Math.max(winLoss, neutral * 0.6);
  }

  /*
   * Classify one move.
   * ctx: { before, after }  white-POV evals {cp, mate, win} of the positions
   *      secondWin           mover's win% if the 2nd-best move were played (or null)
   *      mover               1 white / -1 black
   *      played, best        UCI strings
   *      legalCount, isBook, prevClass, sacrifice (pawn units), isRecapture, isFreeCapture
   */
  function classify(ctx) {
    if (ctx.isBook) return 'book';
    if (ctx.legalCount === 1) return 'forced';
    const w = (x) => (ctx.mover === 1 ? x.win : 100 - x.win);
    const pBefore = w(ctx.before), pAfter = w(ctx.after);
    const loss = effectiveLoss(ctx.before, ctx.after, ctx.mover);
    const isBest = ctx.played === ctx.best;
    const keptMate = ctx.mover === 1 ? ctx.after.mate > 0 : ctx.after.mate < 0;

    const hasSecond = ctx.secondWin !== null && ctx.secondWin !== undefined;
    // a sacrifice in an already-won position only counts if the alternatives were clearly worse
    const notTrivial = pBefore < 97 || (hasSecond && ctx.secondWin < 97);
    if ((isBest || loss < 2) && ctx.sacrifice >= 2 && pAfter >= 50 && notTrivial) return 'brilliant';
    if (isBest && hasSecond && pBefore - ctx.secondWin >= 20 && !ctx.isRecapture && !ctx.isFreeCapture && pBefore < 97 && pBefore > 15) return 'great';
    // missing a short forced checkmate
    const hadMate = ctx.before.mate !== null && ctx.before.mate * ctx.mover > 0 && Math.abs(ctx.before.mate) <= 3;
    if (hadMate && !keptMate && !isBest) return 'miss';
    if (isBest || loss < 1 || (keptMate && pBefore === 100 && loss < 1)) return 'best';
    if (loss >= 10 && (ctx.prevClass === 'mistake' || ctx.prevClass === 'blunder' || ctx.prevClass === 'miss') && pBefore >= 60) return 'miss';
    if (loss < 2) return 'excellent';
    if (loss < 5) return 'good';
    if (loss < 10) return 'inaccuracy';
    if (loss < 20) return 'mistake';
    return 'blunder';
  }

  // Per-move accuracy (0-100) from win% loss (lichess-style curve).
  function moveAccuracy(loss) {
    return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
  }

  function gameAccuracy(accs) {
    if (!accs.length) return null;
    const mean = accs.reduce((a, b) => a + b, 0) / accs.length;
    const harm = accs.length / accs.reduce((a, b) => a + 1 / Math.max(b, 5), 0);
    return (mean + harm) / 2;
  }

  // Very rough "how strong did you play" estimate from accuracy (like chess.com's Game Rating).
  function estimateRating(acc) {
    const pts = [[0, 100], [40, 250], [50, 450], [60, 700], [70, 1050], [80, 1500], [88, 1950], [93, 2300], [97, 2700], [100, 3000]];
    for (let i = 1; i < pts.length; i++) {
      if (acc <= pts[i][0]) {
        const [a0, r0] = pts[i - 1], [a1, r1] = pts[i];
        return Math.round((r0 + ((acc - a0) / (a1 - a0)) * (r1 - r0)) / 50) * 50;
      }
    }
    return 3000;
  }

  function fmtEval(e) {
    if (!e) return '';
    if (e.mate !== null && e.mate !== undefined) {
      if (Math.abs(e.mate) < 1) return e.mate > 0 ? '1-0' : '0-1';
      return (e.mate > 0 ? 'M' : '-M') + Math.abs(e.mate);
    }
    const v = e.cp / 100;
    return (v > 0 ? '+' : '') + v.toFixed(1);
  }

  /*
   * Classify the move `uci` played in `pos` (position before the move; restored afterwards).
   * aBefore / aAfter: analysis results (side-to-move POV) for the positions before/after.
   * prev: { cls, uci, captured } for the previous move (or null).
   * Returns { cls, loss, acc, before, after, best, bestSan, san }.
   */
  function classifyPly(pos, uci, aBefore, aAfter, prev, Book) {
    const mover = pos.turn;
    const m = pos.moveFromUci(uci);
    const legal = pos.moves();
    const san = pos.san(m, legal);
    const fenBefore = pos.fen();
    const before = toWhite(aBefore, mover);
    const captured = Math.abs(pos.board[mTo(m)]);
    const bestM = aBefore.best ? pos.moveFromUci(aBefore.best) : 0;
    const bestSan = bestM ? pos.san(bestM, legal) : null;
    // material that was already en prise before the move doesn't count as a new sacrifice
    let hangingBefore = 0;
    if (!pos.inCheck()) { pos.makeNull(); hangingBefore = Math.max(0, sacrificeAmount(pos, 0)); pos.undoNull(); }
    pos.makeMove(m);
    const after = toWhite(aAfter, -mover);
    const capVal = (mFlags(m) & F_CAPTURE) ? VALUE[captured || 1] : 0;
    const sac = sacrificeAmount(pos, capVal) - hangingBefore;
    // taking material that wasn't adequately defended ("free" capture)
    const isFreeCapture = capVal > 0 && capVal - see(pos, mTo(m)) >= 2;
    pos.undoMove();
    let secondWin = null;
    if (aBefore.second !== null && aBefore.second !== undefined) {
      const sw = toWhite({ cp: aBefore.second, mate: aBefore.secondMate }, mover);
      secondWin = mover === 1 ? sw.win : 100 - sw.win;
    }
    const isBook = !!(Book && Book.isBookMove(E.Chess, fenBefore, uci));
    const isRecapture = !!(prev && prev.captured && prev.uci && prev.uci.slice(2, 4) === uci.slice(2, 4));
    const cls = classify({
      before, after, secondWin, mover, played: uci, best: aBefore.best, legalCount: legal.length,
      isBook, prevClass: prev && prev.cls, sacrifice: sac, isRecapture, isFreeCapture,
    });
    const loss = effectiveLoss(before, after, mover);
    return { cls, loss, acc: cls === 'book' || cls === 'forced' ? 100 : moveAccuracy(loss), before, after, best: aBefore.best, bestSan, san, mover, captured: !!(mFlags(m) & F_CAPTURE) };
  }

  const api = { classifyPly, effectiveLoss, CLASSES, ORDER, winPct, toWhite, see, sacrificeAmount, classify, moveAccuracy, gameAccuracy, estimateRating, fmtEval, VALUE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.ChessReview = api;
})(typeof self !== 'undefined' ? self : this);
