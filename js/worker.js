/* Web Worker: runs the bot search off the main thread. */
importScripts('engine.js', 'book.js', 'ai.js');
const searcher = new ChessAI.Searcher();
self.onmessage = (e) => {
  const { id, fen, moves, cfg, fromStart } = e.data;
  const pos = new ChessEngine.Chess(fen);
  for (const u of moves) pos.makeMove(pos.moveFromUci(u));
  const res = ChessAI.chooseMove(pos, cfg, searcher, { played: moves, fromStart });
  self.postMessage({ id, uci: res ? res.uci : null, score: res ? res.score : null, depth: res ? res.depth : 0, kind: res ? res.kind : null });
};
