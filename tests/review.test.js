// Run: node tests/review.test.js
const { Chess } = require('../js/engine.js');
const { Searcher, analyze } = require('../js/ai.js');
const R = require('../js/review.js');
const Book = require('../js/book.js');
let ok = true;
const check = (n, c, x) => { console.log(c ? 'PASS' : 'FAIL', n, x || ''); if (!c) ok = false; };
const s = new Searcher();
function classifyAt(fen, uci, prev) {
  const pos = new Chess(fen);
  const a1 = analyze(pos, { timeMs: 800 }, s);
  const p2 = new Chess(fen); p2.makeMove(p2.moveFromUci(uci));
  const a2 = analyze(p2, { timeMs: 800 }, s);
  return R.classifyPly(pos, uci, a1, a2, prev || null, Book);
}
// Book move
check('book move', classifyAt(new Chess().fen(), 'e2e4').cls === 'book');
// Blunder: hang the queen
let r = classifyAt('r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3', 'h5e5');
check('hanging the queen is a blunder', r.cls === 'blunder', r.cls + ' loss=' + r.loss.toFixed(1));
// Brilliant: queen sacrifice that mates (Qxh7+?? style). Classic: Qh6!! threatening mate; use a known sac:
// White: Qd8+!! Kxd8 Bg5++ ... use simple smothered mate pattern: Qg8+!! Rxg8 Nf7#
r = classifyAt('r5rk/5Npp/8/8/8/8/1Q4PP/7K w - - 0 1', 'b2g7'); // Qxg7+?? Rxg7 — not brilliant (loses queen)
console.log('  (info) Qxg7+ ->', r.cls);
r = classifyAt('5r1k/6pp/7N/8/8/8/Q5PP/7K w - - 0 1', 'a2g8'); // Qg8+!! Rxg8 Nf7# (smothered mate)
check('smothered-mate queen sac is brilliant', r.cls === 'brilliant', r.cls + ' best=' + r.best);
// Forced: only one legal move
r = classifyAt('k7/8/8/8/8/8/6q1/7K w - - 0 1', 'h1g2');
check('only legal move is forced', r.cls === 'forced', r.cls);
// Taking a free piece is "best", not "great"
r = classifyAt('r1bqkbnr/pppp1ppp/B1n5/4p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3', 'b7a6');
check('capturing a hanging piece is not great', r.cls === 'best', r.cls);
// Delivering checkmate: the mated position must count as a win for the mating side
const mated = R.toWhite({ cp: -30000, mate: 0 }, -1); // black to move, black is mated
check('checkmated black => white winning', mated.win === 100 && mated.mate > 0, JSON.stringify(mated));
r = classifyAt('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'h5f7');
check('mating move is best with no loss', r.cls === 'best' && r.loss === 0, r.cls + ' ' + r.loss);
// Throwing away material in an already-lost position is not "best"
const lostBefore = R.toWhite({ cp: 1100, mate: null }, 1), lostAfter = R.toWhite({ cp: 1400, mate: null }, 1);
check('losing more material when already lost counts', R.effectiveLoss(lostBefore, lostAfter, -1) >= 10, R.effectiveLoss(lostBefore, lostAfter, -1).toFixed(1));
// Missing a mate in 1 is a miss
r = classifyAt('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'g1f1');
check('missing mate in 1 is a miss', r.cls === 'miss', r.cls);
// Accuracy / rating helpers
check('accuracy of 0 loss = 100', Math.round(R.moveAccuracy(0)) === 100);
check('rating estimate monotonic', R.estimateRating(90) > R.estimateRating(60));
process.exit(ok ? 0 : 1);
