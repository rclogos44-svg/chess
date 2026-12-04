/* Web Worker: bot moves and position analysis, off the main thread. */
const V = self.location.search; // same version as the page
importScripts('engine.js' + V, 'book.js' + V, 'ai.js' + V);
const searcher = new ChessAI.Searcher();
self.onmessage = (e) => {
  const d = e.data;
  const pos = new ChessEngine.Chess(d.fen);
  for (const u of d.moves) pos.makeMove(pos.moveFromUci(u));
  if (d.type === 'analyze') {
    const res = ChessAI.analyze(pos, { timeMs: d.timeMs, maxDepth: d.maxDepth }, searcher);
    self.postMessage(Object.assign({ id: d.id }, res));
    return;
  }
  const res = ChessAI.chooseMove(pos, d.cfg, searcher);
  self.postMessage({ id: d.id, uci: res ? res.uci : null, score: res ? res.score : null, depth: res ? res.depth : 0, kind: res ? res.kind : null });
};
