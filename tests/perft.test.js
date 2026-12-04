// Run: node tests/perft.test.js
const { Chess } = require('../js/engine.js');
const cases = [
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 4, 197281],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 5, 674624],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 4, 422333],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
  ['r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', 3, 89890],
];
let ok = true;
for (const [fen, d, exp] of cases) {
  const c = new Chess(fen);
  const t = Date.now();
  const n = c.perft(d);
  const pass = n === exp && c.fen() === new Chess(fen).fen();
  if (!pass) ok = false;
  console.log(pass ? 'PASS' : 'FAIL', `depth ${d}`, n, 'expected', exp, `${Date.now() - t}ms`);
}
// SAN / status checks
const c = new Chess();
for (const s of ['f3', 'e5', 'g4', 'Qh4#']) { const m = c.moveFromSan(s); if (!m) { ok = false; console.log('FAIL san', s); } c.makeMove(m); }
const st = c.status();
console.log(st.reason === 'checkmate' && st.result === '0-1' ? 'PASS' : 'FAIL', 'fool\'s mate', JSON.stringify(st));
if (st.reason !== 'checkmate') ok = false;
const r = new Chess();
for (const s of ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8']) r.makeMove(r.moveFromSan(s));
console.log(r.status().reason === 'repetition' ? 'PASS' : 'FAIL', 'threefold repetition');
if (r.status().reason !== 'repetition') ok = false;
const d = new Chess('R6R/8/8/8/8/8/8/1k5K w - - 0 1');
const amb = d.moveFromUci('a8d8'); const sanOk = d.san(amb) === 'Rad8'; if (!sanOk) ok = false; console.log(sanOk ? 'PASS' : 'FAIL', 'disambiguation', d.san(amb));
process.exit(ok ? 0 : 1);
