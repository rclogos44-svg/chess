// Bot-vs-bot matches to sanity-check that ratings are ordered.
// Run: node tests/ladder.js [games-per-pair]
const { Chess, START_FEN } = require('../js/engine.js');
const { Searcher, chooseMove } = require('../js/ai.js');
const BOTS = require('../js/bots.js');
const N = +process.argv[2] || 6;
const by = (id) => BOTS.find((b) => b.id === id);
const pairs = process.argv[3] ? JSON.parse(process.argv[3]) : [['pip', 'benny'], ['benny', 'rosa'], ['rosa', 'max'], ['max', 'nora'], ['nora', 'diego'], ['diego', 'hana'], ['hana', 'felix'], ['felix', 'iris'], ['iris', 'vex']];
const sA = new Searcher(), sB = new Searcher();
function play(white, black) {
  const pos = new Chess(), played = [];
  for (let ply = 0; ply < 300; ply++) {
    const st = pos.status();
    if (st.over) return st.result;
    const bot = pos.turn === 1 ? white : black;
    const res = chooseMove(pos, bot.cfg, pos.turn === 1 ? sA : sB, { played, fromStart: true });
    played.push(res.uci); pos.makeMove(res.move);
  }
  return '1/2-1/2';
}
for (const [a, b] of pairs) {
  const A = by(a), B = by(b); let sa = 0; const t = Date.now();
  for (let g = 0; g < N; g++) {
    const r = g % 2 ? play(B, A) : play(A, B);
    if (r === '1/2-1/2') sa += 0.5; else if ((r === '1-0') === (g % 2 === 0)) sa += 1;
  }
  console.log(`${A.name} (${A.rating}) vs ${B.name} (${B.rating}): ${sa}-${N - sa}  [${((Date.now() - t) / 1000).toFixed(0)}s]`);
}
