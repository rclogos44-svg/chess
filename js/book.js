/*
 * Small opening book (main lines of popular openings) so bots open naturally.
 */
(function (global) {
  'use strict';
  const LINES = [
    'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O',
    'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6',
    'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7',
    'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Nc6',
    'e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7 Bc4 Be7 O-O O-O',
    'e4 e5 Nc3 Nf6 Bc4 Nc6 d3 Bb4 Bg5 h6',
    'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5 Nf6',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6',
    'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6',
    'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6',
    'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6',
    'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6',
    'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7',
    'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4',
    'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6',
    'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5',
    'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6',
    'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O O-O',
    'e4 g6 d4 Bg7 Nc3 d6 Be3 a6',
    'e4 Nf6 e5 Nd5 d4 d6 Nf3 g6',
    'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6',
    'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5',
    'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6',
    'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7',
    'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5',
    'd4 Nf6 c4 e6 Nf3 b6 g3 Bb7 Bg2 Be7 O-O O-O',
    'd4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6',
    'd4 d5 Nf3 Nf6 Bf4 e6 e3 c5 c3 Nc6',
    'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6',
    'd4 f5 g3 Nf6 Bg2 g6 Nf3 Bg7 O-O O-O',
    'd4 Nf6 Bg5 e6 e4 h6 Bxf6 Qxf6',
    'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5 Bg2 Nb6',
    'c4 Nf6 Nc3 e6 e4 d5 e5 d4',
    'c4 c5 Nf3 Nc6 Nc3 g6 g3 Bg7 Bg2 Nf6',
    'Nf3 d5 g3 Nf6 Bg2 c6 O-O Bg4 d3 Nbd7',
    'Nf3 Nf6 c4 g6 Nc3 Bg7 e4 d6 d4 O-O',
  ];

  let cache = null;
  // Convert to UCI move lists lazily (needs the engine).
  function lines(Chess) {
    if (cache) return cache;
    cache = [];
    for (const line of LINES) {
      const c = new Chess(), out = [];
      for (const san of line.split(' ')) {
        const m = c.moveFromSan(san);
        if (!m) throw new Error('Bad book move ' + san + ' in ' + line);
        out.push(c.uci(m));
        c.makeMove(m);
      }
      cache.push(out);
    }
    return cache;
  }

  // Returns a random book continuation (UCI) for the played UCI moves, or null.
  function bookMove(Chess, played) {
    const options = [];
    for (const l of lines(Chess)) {
      if (l.length <= played.length) continue;
      let match = true;
      for (let i = 0; i < played.length; i++) if (l[i] !== played[i]) { match = false; break; }
      if (match) options.push(l[played.length]);
    }
    if (!options.length) return null;
    return options[(Math.random() * options.length) | 0];
  }

  const api = { LINES, lines, bookMove };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.ChessBook = api;
})(typeof self !== 'undefined' ? self : this);
