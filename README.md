# ♞ ChessBots

Play chess in your browser against **12 bots, from total beginner (~250) to engine strength (~2500)**. No server, no build step, no sign-up. Everything runs in the browser.

## Play it

**Option 1: GitHub Pages (recommended)**
1. On GitHub, open the repo → **Settings** → **Pages**.
2. Under *Build and deployment*, choose **Deploy from a branch**, pick your branch and the `/ (root)` folder, and click **Save**.
3. After a minute your game is live at `https://<your-username>.github.io/chess/`.

**Option 2: Run it locally**
```bash
python3 -m http.server 8000
```
Then open http://localhost:8000. You can also double-click `index.html`. It still works that way, but the bots think on the main thread, so the page can pause briefly while they move.

## The bots

| Level | Bot | Rating | Style |
|---|---|---|---|
| Beginner | 🐣 Pip | 250 | Mostly random moves |
| Beginner | 🐢 Benny | 400 | Grabs pieces, forgets to defend |
| Beginner | 🌻 Rosa | 600 | Early queen attacks |
| Beginner | 🧢 Max | 800 | Knows a few tricks |
| Intermediate | 📚 Nora | 1000 | Book openings, shaky tactics |
| Intermediate | ⚽ Diego | 1200 | Fast and aggressive |
| Intermediate | 🎋 Hana | 1400 | Solid and patient |
| Advanced | 🦊 Felix | 1600 | Sets traps |
| Advanced | 🔮 Iris | 1800 | Strong tactician |
| Master | 🧪 Dr. Vex | 2000 | Deep calculation |
| Master | 👑 Kaiser | 2200 | Precise and positional |
| Master | 🤖 Atlas | 2500 | Full engine strength |

Ratings are rough estimates. The bots were played against each other (`tests/ladder.js`) to make sure each one beats the bot below it most of the time.

## Features
- All chess rules: castling, en passant, promotion (with a piece picker), check, checkmate, stalemate, threefold repetition, the 50-move rule, and insufficient material
- Move by dragging or by clicking. Shows legal-move dots, highlights the last move and the king in check
- Right-click to mark squares and draw arrows
- Time controls (3|2, 5, 10, 15|10, 30 min) or no clock
- Hints, takebacks, resign, board flip, and step through the moves of the game (← → keys)
- Bot avatars with chat bubbles. Tracks your win/loss record against each bot
- Pass & Play mode for two people on one device
- Unfinished games are saved automatically, so you can continue later
- Download or copy the game as PGN
- 6 board themes, sound effects, works on phones

## How the AI works
`js/engine.js` handles the rules: a 0x88 board, legal move generation and SAN/FEN. It is checked with standard perft positions.
`js/ai.js` is the search: iterative-deepening alpha-beta (PVS) with a transposition table, quiescence search, null-move pruning, late-move reductions and killer/history move ordering. It evaluates positions with tapered piece-square tables. The search runs in a Web Worker (`js/worker.js`), so the page stays smooth while a bot thinks.

Weaker bots use the same engine, held back in a few ways:
- They search fewer moves ahead.
- They pick moves at random weighted by score (softmax), not always the best one.
- They sometimes blunder on purpose.
- The weakest bots only count material.

Most bots play from a small opening book (`js/book.js`).

## Tests
```bash
node tests/perft.test.js   # move generation correctness
node tests/ai.test.js      # tactics, mates, every bot returns a legal move
node tests/ladder.js 6     # bot-vs-bot strength ladder (slow)
```

## Credits
Piece images: "cburnett" set by [Colin M.L. Burnett](https://en.wikipedia.org/wiki/User:Cburnett), licensed under [GPLv2+](https://www.gnu.org/licenses/gpl-2.0.txt).
