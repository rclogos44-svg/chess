// Run: node tests/ai.test.js
const { Chess } = require('../js/engine.js');
const { Searcher, chooseMove } = require('../js/ai.js');
let ok = true;
function check(name, cond, extra) { console.log(cond ? 'PASS' : 'FAIL', name, extra || ''); if (!cond) ok = false; }
const s = new Searcher();
const tests = [
  ['mate in 1', '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1d8'],
  ['mate in 2', 'r2qkb1r/pp2nppp/3p4/2pNN1B1/2BnP3/3P4/PPP2PPP/R2bK2R w KQkq - 1 0', 'd5f6'],
  ['win queen (fork)', '4k3/8/8/1q6/4N3/8/8/4K3 w - - 0 1', 'e4d6'],
  ['take hanging queen', 'rnb1kbnr/pppp1ppp/8/4p1q1/3P4/2N5/PPP1PPPP/R1BQKBNR w KQkq - 0 1', 'c1g5'],
];
for (const [name, fen, exp] of tests) {
  const p = new Chess(fen);
  const t = Date.now();
  const r = s.think(p, { timeMs: 3000 });
  check(name, p.uci(r.move) === exp, `${p.uci(r.move)} d=${r.depth} n=${r.nodes} ${Date.now() - t}ms score=${r.score}`);
  check(name + ' (position restored)', p.fen() === new Chess(fen).fen());
}
// Speed from the start position
const p = new Chess();
let t = Date.now();
let r = s.think(p, { timeMs: 2000 });
console.log('INFO start position 2s:', p.uci(r.move), 'depth', r.depth, 'nodes', r.nodes, (r.nodes / ((Date.now() - t) / 1000) | 0) + ' nps');
// KQ vs K should be converted to mate by the engine within 40 moves
const g = new Chess('8/8/8/4k3/8/8/8/KQ6 w - - 0 1');
let plies = 0;
while (!g.status().over && plies < 80) {
  const res = chooseMove(g, { time: 300 }, s);
  g.makeMove(res.move); plies++;
}
check('KQ vs K mates', g.status().reason === 'checkmate', `${plies} plies, ${g.status().reason}`);
// Every bot config produces legal moves quickly
const BOTS = require('../js/bots.js');
for (const b of BOTS) {
  const pos = new Chess('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3');
  t = Date.now();
  const res = chooseMove(pos, b.cfg, s);
  check(`bot ${b.name} (${b.rating})`, res && pos.moves().includes(res.move), `${res.uci} ${Date.now() - t}ms ${res.kind}`);
}
// Opening book: every line is legal, and book bots follow it
const Book = require('../js/book.js');
let bookOk = true;
try { check('book lines legal', Book.lines(Chess).length === Book.LINES.length); } catch (e) { bookOk = false; check('book lines legal', false, e.message); }
if (bookOk) {
  const pos = new Chess();
  const res = chooseMove(pos, { book: 1, depth: 2, temp: 30 }, s, { fromStart: true, played: [] });
  check('book move from start', res.kind === 'book', res.uci);
}
process.exit(ok ? 0 : 1);
