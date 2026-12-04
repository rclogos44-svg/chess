/*
 * Opening book: named main lines of ~90 openings.
 * Indexed by position (so transpositions are recognised) for:
 *  - bots choosing book moves (weighted toward each bot's favourite openings)
 *  - game review marking "Book" moves and naming the opening
 */
(function (global) {
  'use strict';
  const LINES = [
    // ---- 1.e4 e5
    ['Italian Game: Giuoco Piano', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6'],
    ['Italian Game: Giuoco Pianissimo', 'e4 e5 Nf3 Nc6 Bc4 Bc5 d3 Nf6 O-O d6 c3 O-O'],
    ['Italian Game: Evans Gambit', 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O'],
    ['Italian Game: Four Knights', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Nc3 Bc5 d3 d6 O-O O-O'],
    ['Italian Game: Hungarian Defense', 'e4 e5 Nf3 Nc6 Bc4 Be7 d4 d6 Nc3 Nf6'],
    ['Italian Game: Two Knights Defense', 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6'],
    ['Italian Game: Two Knights, Main Line', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6 Be2 h6 Nf3 e4 Ne5'],
    ['Italian Game: Fried Liver Attack', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+ Ke6 Nc3'],
    ['Italian Game: Traxler Counterattack', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 Bc5 Nxf7 Bxf2+ Kxf2 Nxe4+'],
    ['Italian Game: Blackburne Shilling Gambit', 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxd4 exd4 O-O Nf6 e5 d5'],
    ['Ruy Lopez: Closed', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5'],
    ['Ruy Lopez: Marshall Attack', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d5 exd5 Nxd5 Nxe5 Nxe5 Rxe5 c6'],
    ['Ruy Lopez: Berlin Defense', 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8'],
    ['Ruy Lopez: Exchange Variation', 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6 d4 exd4 Nxd4 c5'],
    ['Ruy Lopez: Open', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4 b5 Bb3 d5 dxe5 Be6'],
    ['Scotch Game', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4'],
    ['Scotch Game: Classical', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7 Bc4'],
    ['Scotch Gambit', 'e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6 e5 d5 Bb5 Ne4'],
    ['Four Knights Game: Spanish', 'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O d3 d6'],
    ['Four Knights Game: Scotch', 'e4 e5 Nf3 Nc6 Nc3 Nf6 d4 exd4 Nxd4 Bb4 Nxc6 bxc6 Bd3 d5'],
    ['Ponziani Opening', 'e4 e5 Nf3 Nc6 c3 Nf6 d4 Nxe4 d5 Ne7 Nxe5 Ng6'],
    ['Petrov Defense', 'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Nc6 O-O Be7'],
    ['Petrov Defense: Stafford Gambit', 'e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5 Be2 h5'],
    ['Philidor Defense', 'e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7 Bc4 Be7 O-O O-O'],
    ['Philidor Defense: Exchange', 'e4 e5 Nf3 d6 d4 exd4 Nxd4 Nf6 Nc3 Be7 Be2 O-O'],
    ['Latvian Gambit', 'e4 e5 Nf3 f5 Nxe5 Qf6 d4 d6 Nc4 fxe4 Nc3'],
    ['Elephant Gambit', 'e4 e5 Nf3 d5 exd5 e4 Qe2 Nf6 d3'],
    ['Damiano Defense', 'e4 e5 Nf3 f6 Nxe5 fxe5 Qh5+ Ke7 Qxe5+ Kf7 Bc4+ d5 Bxd5+ Kg6'],
    ["King's Gambit Accepted", 'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5 Nf6 Bc4 d5'],
    ["King's Gambit Declined", 'e4 e5 f4 Bc5 Nf3 d6 c3 Nf6 d4 exd4'],
    ['Vienna Game: Vienna Gambit', 'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7'],
    ['Vienna Game', 'e4 e5 Nc3 Nc6 Bc4 Nf6 d3 Bb4 Bg5 h6'],
    ["Bishop's Opening", 'e4 e5 Bc4 Nf6 d3 c6 Nf3 d5 Bb3 Bd6'],
    ['Center Game', 'e4 e5 d4 exd4 Qxd4 Nc6 Qe3 Nf6 Nc3 Bb4'],
    ['Danish Gambit', 'e4 e5 d4 exd4 c3 dxc3 Bc4 cxb2 Bxb2 d5 Bxd5 Nf6'],
    ['Wayward Queen Attack', 'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6 Ne2 Bg7'],
    ['Wayward Queen Attack: Scholar\'s Mate Try', 'e4 e5 Bc4 Nc6 Qh5 g6 Qf3 Nf6 g4 Nd4'],
    ['Bongcloud Attack', 'e4 e5 Ke2 Nf6 d3 d5'],
    // ---- Sicilian
    ['Sicilian Defense: Najdorf', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7'],
    ['Sicilian Defense: Najdorf, Bg5', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7'],
    ['Sicilian Defense: Dragon', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6'],
    ['Sicilian Defense: Classical', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6 Bg5 e6 Qd2 Be7'],
    ['Sicilian Defense: Sveshnikov', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5'],
    ['Sicilian Defense: Accelerated Dragon', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 Nc3 Bg7 Be3 Nf6 Bc4 O-O'],
    ['Sicilian Defense: Taimanov', 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be2 a6 O-O Nf6'],
    ['Sicilian Defense: Kan', 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6 Bd3 Nf6 O-O Qc7'],
    ['Sicilian Defense: Alapin', 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6'],
    ['Sicilian Defense: Alapin, 2...d5', 'e4 c5 c3 d5 exd5 Qxd5 d4 Nf6 Nf3 e6'],
    ['Sicilian Defense: Closed', 'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6 f4 e6 Nf3 Nge7'],
    ['Sicilian Defense: Grand Prix Attack', 'e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bc4 e6 f5'],
    ['Sicilian Defense: Rossolimo', 'e4 c5 Nf3 Nc6 Bb5 g6 O-O Bg7 Re1 Nf6 c3 O-O'],
    ['Sicilian Defense: Moscow', 'e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 O-O Nc6 c3 Nf6'],
    ['Sicilian Defense: Smith-Morra Gambit', 'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4 e6 O-O Nf6'],
    // ---- French / Caro / others vs 1.e4
    ['French Defense: Winawer', 'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7 Qg4'],
    ['French Defense: Classical', 'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7 f4 O-O'],
    ['French Defense: Advance', 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4'],
    ['French Defense: Tarrasch', 'e4 e6 d4 d5 Nd2 Nf6 e5 Nfd7 Bd3 c5 c3 Nc6'],
    ['French Defense: Exchange', 'e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6 O-O O-O'],
    ['Caro-Kann Defense: Classical', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7'],
    ['Caro-Kann Defense: Advance', 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3'],
    ['Caro-Kann Defense: Exchange', 'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4'],
    ['Caro-Kann Defense: Two Knights', 'e4 c6 Nc3 d5 Nf3 Bg4 h3 Bxf3 Qxf3 e6'],
    ['Scandinavian Defense', 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5'],
    ['Scandinavian Defense: Modern', 'e4 d5 exd5 Nf6 d4 Nxd5 c4 Nb6 Nf3 g6'],
    ['Scandinavian Defense: Qd6', 'e4 d5 exd5 Qxd5 Nc3 Qd6 d4 Nf6 Nf3 a6'],
    ['Pirc Defense', 'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O O-O c6'],
    ['Pirc Defense: Austrian Attack', 'e4 d6 d4 Nf6 Nc3 g6 f4 Bg7 Nf3 O-O'],
    ['Modern Defense', 'e4 g6 d4 Bg7 Nc3 d6 Be3 a6 Qd2 Nd7'],
    ['Alekhine Defense', 'e4 Nf6 e5 Nd5 d4 d6 Nf3 g6 Bc4 Nb6 Bb3 Bg7'],
    ["Owen's Defense", 'e4 b6 d4 Bb7 Bd3 e6 Nf3 c5 c3'],
    ['Nimzowitsch Defense', 'e4 Nc6 Nf3 d6 d4 Nf6 Nc3 Bg4'],
    ["King's Indian Attack", 'e4 e6 d3 d5 Nd2 Nf6 Ngf3 c5 g3 Nc6 Bg2 Be7 O-O O-O'],
    // ---- 1.d4
    ["Queen's Gambit Declined", 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6'],
    ["Queen's Gambit Declined: Exchange", 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Be7 Bd3 O-O'],
    ["Queen's Gambit Accepted", 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6'],
    ['Slav Defense', 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4'],
    ['Semi-Slav Defense', 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5'],
    ['Albin Countergambit', 'd4 d5 c4 e5 dxe5 d4 Nf3 Nc6 g3 Bg4'],
    ['Chigorin Defense', 'd4 d5 c4 Nc6 Nc3 dxc4 Nf3 Nf6 e4 Bg4'],
    ['London System', 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O'],
    ['London System: 2.Nf3', 'd4 d5 Nf3 Nf6 Bf4 e6 e3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O'],
    ['London System vs King\'s Indian', 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3'],
    ['Colle System', 'd4 d5 Nf3 Nf6 e3 e6 Bd3 c5 c3 Nc6 Nbd2 Bd6 O-O O-O'],
    ['Jobava London System', 'd4 d5 Nc3 Nf6 Bf4 e6 Nb5 Na6 e3 c6'],
    ["Queen's Pawn Game", 'd4 d5 e3 Nf6 Nf3 e6 Bd3 c5 b3'],
    ["King's Indian Defense", 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7'],
    ["King's Indian Defense: Sämisch", 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 e5 d5 c6'],
    ['Grünfeld Defense', 'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5'],
    ['Nimzo-Indian Defense: Rubinstein', 'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O'],
    ['Nimzo-Indian Defense: Classical', 'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3 b6'],
    ["Queen's Indian Defense", 'd4 Nf6 c4 e6 Nf3 b6 g3 Bb7 Bg2 Be7 O-O O-O Nc3 Ne4'],
    ['Bogo-Indian Defense', 'd4 Nf6 c4 e6 Nf3 Bb4+ Bd2 Qe7 g3 Nc6'],
    ['Catalan Opening', 'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O dxc4 Qc2 a6'],
    ['Benoni Defense', 'd4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6 e4 g6 Nf3 Bg7'],
    ['Benko Gambit', 'd4 Nf6 c4 c5 d5 b5 cxb5 a6 bxa6 Bxa6 Nc3 d6'],
    ['Dutch Defense: Leningrad', 'd4 f5 g3 Nf6 Bg2 g6 Nf3 Bg7 O-O O-O c4 d6'],
    ['Dutch Defense: Stonewall', 'd4 f5 c4 Nf6 g3 e6 Bg2 d5 Nf3 c6 O-O Bd6'],
    ['Trompowsky Attack', 'd4 Nf6 Bg5 e6 e4 h6 Bxf6 Qxf6 Nc3 d6'],
    ['Englund Gambit', 'd4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Nc3 Bb4 Rb1 Qa3'],
    // ---- Flank openings
    ['English Opening: Reversed Sicilian', 'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5 Bg2 Nb6 O-O Be7'],
    ['English Opening: Symmetrical', 'c4 c5 Nf3 Nc6 Nc3 g6 g3 Bg7 Bg2 Nf6 O-O O-O'],
    ['English Opening: Mikenas Attack', 'c4 Nf6 Nc3 e6 e4 d5 e5 d4 exf6 dxc3 bxc3 Qxf6'],
    ['English Opening: King\'s Indian Setup', 'c4 Nf6 Nc3 g6 g3 Bg7 Bg2 O-O e4 d6 Nge2 e5'],
    ['Réti Opening', 'Nf3 d5 c4 e6 g3 Nf6 Bg2 Be7 O-O O-O b3 c5'],
    ['Réti Opening: King\'s Indian Attack', 'Nf3 d5 g3 Nf6 Bg2 c6 O-O Bg4 d3 Nbd7 Nbd2 e5'],
    ["Bird's Opening", 'f4 d5 Nf3 Nf6 e3 g6 b3 Bg7 Bb2 O-O'],
    ['Larsen Opening', 'b3 e5 Bb2 Nc6 e3 d5 Bb5 Bd6'],
    ['Polish Opening', 'b4 e5 Bb2 Bxb4 Bxe5 Nf6 c4 O-O'],
    ['Grob Opening', 'g4 d5 Bg2 Bxg4 c4 c6 cxd5 cxd5 Qb3'],
  ];

  // First-move names for positions that are only covered as part of longer lines
  const ROOT_NAMES = {
    e4: "King's Pawn Opening", d4: "Queen's Pawn Opening", c4: 'English Opening', Nf3: 'Réti Opening',
    'e4 e5': "King's Pawn Game", 'e4 e5 Nf3': "King's Knight Opening", 'e4 e5 Nf3 Nc6': "King's Knight Opening: Normal Variation",
    'e4 e5 Nf3 Nc6 Bc4': 'Italian Game', 'e4 e5 Nf3 Nc6 Bb5': 'Ruy Lopez', 'e4 c5': 'Sicilian Defense', 'e4 e6': 'French Defense',
    'e4 c6': 'Caro-Kann Defense', 'd4 d5': "Queen's Pawn Game", 'd4 d5 c4': "Queen's Gambit", 'd4 Nf6': 'Indian Defense',
    'd4 Nf6 c4': 'Indian Defense', 'd4 Nf6 c4 e6': 'Indian Defense: East Indian', 'd4 Nf6 c4 g6': "King's Indian / Grünfeld",
    'e4 c5 Nf3': 'Sicilian Defense', 'e4 c5 Nf3 d6': 'Sicilian Defense: Modern', 'e4 c5 Nf3 Nc6': 'Sicilian Defense: Old Sicilian',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3': 'Sicilian Defense: Open',
    'e4 e5 Nf3 Nc6 Bc4 Nf6': 'Italian Game: Two Knights Defense', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5': 'Italian Game: Two Knights, Knight Attack', 'e4 e5 Nf3 Nc6 Bc4 Bc5': 'Italian Game: Giuoco Piano',
    'e4 e5 Nf3 Nc6 Bb5 a6': 'Ruy Lopez: Morphy Defense', 'e4 e5 Nf3 Nc6 d4': 'Scotch Game', 'e4 e5 Nf3 Nf6': 'Petrov Defense',
    'e4 e5 Nf3 Nc6 Nc3 Nf6': 'Four Knights Game', 'e4 e5 Nc3': 'Vienna Game', 'e4 e5 f4': "King's Gambit",
    'd4 Nf6 c4 e6 Nc3 Bb4': 'Nimzo-Indian Defense', 'e4 d5': 'Scandinavian Defense', 'd4 d5 c4 e6': "Queen's Gambit Declined",
    'd4 d5 c4 c6': 'Slav Defense', 'd4 d5 Bf4': 'London System', 'd4 Nf6 Bf4': 'London System', 'd4 f5': 'Dutch Defense',
  };

  let index = null; // positionKey -> { next: [{uci, name}], name }
  const key = (fen) => fen.split(' ').slice(0, 4).join(' ');

  function build(Chess) {
    if (index) return index;
    index = new Map();
    const touch = (k) => { let e = index.get(k); if (!e) { e = { next: [], lines: new Set(), fixed: null }; index.set(k, e); } return e; };
    for (const [name, line] of LINES) {
      const c = new Chess();
      const sans = line.split(' ');
      sans.forEach((san, i) => {
        const m = c.moveFromSan(san);
        if (!m) throw new Error('Bad book move ' + san + ' in ' + name);
        const e = touch(key(c.fen()));
        const uci = c.uci(m);
        if (!e.next.some((n) => n.uci === uci && n.name === name)) e.next.push({ uci, name });
        c.makeMove(m);
        const after = touch(key(c.fen()));
        after.lines.add(name);
        const fixed = ROOT_NAMES[sans.slice(0, i + 1).join(' ')];
        if (fixed) after.fixed = fixed;
      });
    }
    // Name each position: an explicit name, the only line through it,
    // or the shared part of the names of all lines through it.
    for (const e of index.values()) {
      if (e.fixed) { e.name = e.fixed; continue; }
      const names = [...e.lines];
      if (!names.length) { e.name = null; continue; }
      if (names.length === 1) { e.name = names[0]; continue; }
      const words = names.map((n) => n.split(/(?=[:,])|\s+/));
      let common = [];
      for (let i = 0; i < words[0].length; i++) {
        const w = words[0][i];
        if (words.every((x) => x[i] === w)) common.push(w); else break;
      }
      const joined = common.join(' ').replace(/\s+([:,])/g, '$1').replace(/[\s:,]+$/, '');
      e.name = joined.length >= 4 ? joined : null;
    }
    return index;
  }

  function lookup(Chess, fen) { return build(Chess).get(key(fen)) || null; }

  // Is `uci` a book move in the position `fenBefore`?
  function isBookMove(Chess, fenBefore, uci) {
    const e = lookup(Chess, fenBefore);
    return !!(e && e.next.some((n) => n.uci === uci));
  }

  // Name of the opening for a game given the list of FENs (deepest book position wins).
  function openingName(Chess, fens) {
    let name = null;
    for (let i = 1; i < fens.length && i <= 40; i++) {
      const e = lookup(Chess, fens[i]);
      if (!e || !e.name) continue;
      // never fall back from a specific name to a more generic one
      if (name && name !== e.name && name.startsWith(e.name)) continue;
      name = e.name;
    }
    return name;
  }

  // Joke / trap openings: only played by bots that list them as favourites
  // (unless the game is already inside such a line).
  const OFFBEAT = ['Bongcloud', 'Damiano', 'Wayward Queen', 'Grob', 'Polish', 'Latvian', 'Elephant', 'Englund',
    'Stafford', 'Blackburne', "Owen's", 'Traxler', 'Albin', 'Danish', 'Center Game'];
  const isOffbeat = (name) => OFFBEAT.some((o) => name.includes(o));

  // Pick a book move for this position. Moves are weighted by how many book lines use them,
  // and strongly toward lines whose names contain one of `favorites`.
  function bookMove(Chess, fen, favorites) {
    const e = lookup(Chess, fen);
    if (!e || !e.next.length) return null;
    const fav = (name) => favorites && favorites.some((f) => name.toLowerCase().includes(f.toLowerCase()));
    const hasMainline = e.next.some((n) => !isOffbeat(n.name));
    const weights = new Map();
    for (const n of e.next) {
      const f = fav(n.name);
      if (hasMainline && isOffbeat(n.name) && !f) continue;
      weights.set(n.uci, (weights.get(n.uci) || 0) + (f ? 12 : 1));
    }
    if (!weights.size) return null;
    let total = 0;
    for (const w of weights.values()) total += w;
    let r = Math.random() * total;
    for (const [uci, w] of weights) { r -= w; if (r <= 0) return uci; }
    return [...weights.keys()][0];
  }

  const api = { LINES, build, lookup, isBookMove, openingName, bookMove, key };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.ChessBook = api;
})(typeof self !== 'undefined' ? self : this);
