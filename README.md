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

| Level | Bot | Rating | Favourite openings |
|---|---|---|---|
| Beginner | 🐣 Pip | 250 | Bongcloud, Damiano, Wayward Queen |
| Beginner | 🐢 Benny | 400 | Giuoco Piano, Philidor, Four Knights |
| Beginner | 🌻 Rosa | 600 | Wayward Queen (Scholar's Mate tries), Bishop's Opening, Scandinavian |
| Beginner | 🧢 Max | 800 | Fried Liver, Englund Gambit, Two Knights |
| Intermediate | 📚 Nora | 1000 | Queen's Gambit, Ruy Lopez, French, London |
| Intermediate | ⚽ Diego | 1200 | King's Gambit, Danish, Smith-Morra, Evans, Dragon |
| Intermediate | 🎋 Hana | 1400 | Caro-Kann, London, Slav, Catalan |
| Advanced | 🦊 Felix | 1600 | Trap openings: Stafford, Englund, Blackburne, Traxler |
| Advanced | 🔮 Iris | 1800 | Najdorf, Grünfeld, King's Indian, Nimzo-Indian |
| Master | 🧪 Dr. Vex | 2000 | Sveshnikov, Marshall, Benoni, Dragon |
| Master | 👑 Kaiser | 2200 | Ruy Lopez, Queen's Gambit, Catalan, Berlin |
| Master | 🤖 Atlas | 2500 | Any main line, at full engine strength |

Every bot plays real openings from a book of about 110 named lines (90+ openings). Weaker bots leave the book sooner. After that, they make human-style mistakes: they play natural-looking moves without seeing the reply, so they hang pieces. They don't just play random moves.

Ratings are rough estimates. The bots were played against each other (`tests/ladder.js`) to make sure each one beats the bot below it most of the time.

## Game Review
After a game, or at any time during one, press **⭐ Game Review**. The engine analyses every move, the way chess.com does:
- Every move gets a label: **Brilliant !!**, **Great !**, **Best ★**, **Excellent**, **Good**, **Book 📖**, **Inaccuracy ?!**, **Mistake ?**, **Miss ✕**, **Blunder ??** or **Forced**
- **Accuracy** % for both players, an estimated **Game Rating**, and how many moves of each type each player made
- An **evaluation bar**, an **evaluation graph** (click it to jump to a move), and the name of the **opening** you played
- Step through the game with coach comments. When you missed something, a green arrow shows the best move

**Move feedback while you play:** turn on **✨ Feedback** (in the game or in Settings) to see these labels during the game. Brilliant, Great and Blunder moves play their own sounds. The other labels are silent.

**Sound test:** Settings → *Sound test* lets you hear every sound (Brilliant, Great, Blunder, Checkmate…) without playing a game.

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
- 6 board themes and works on phones
- Synthesized sound effects: wooden piece sounds plus jingles for checkmate, Brilliant and Great moves. Jingles use a soft "bubbles" sound pack (water drops and pops). Volume control

## How the AI works
`js/engine.js` handles the rules: a 0x88 board, legal move generation and SAN/FEN. It is checked with standard perft positions.
`js/ai.js` is the search: iterative-deepening alpha-beta (PVS) with a transposition table, quiescence search, null-move pruning, late-move reductions and killer/history move ordering. It evaluates positions with tapered piece-square tables. The search runs in a Web Worker (`js/worker.js`), so the page stays smooth while a bot thinks.

Weaker bots use the same engine, held back in a few ways:
- They search fewer moves ahead.
- They pick moves at random weighted by score (softmax), not always the best one.
- They sometimes blunder on purpose.
- The weakest bots only count material.

The opening book is in `js/book.js`. Game review and move labels are in `js/review.js`. Brilliant means a sound sacrifice of material that is the best (or nearly best) move. Great means the only good move, where every alternative is much worse. Accuracy uses the win-probability model that lichess uses.

## Tests
```bash
node tests/perft.test.js   # move generation correctness
node tests/ai.test.js      # tactics, mates, every bot returns a legal move
node tests/review.test.js  # move classification (brilliant, blunder, book, forced…)
node tests/ladder.js 6     # bot-vs-bot strength ladder (slow)
```

## Credits
Piece images: "cburnett" set by [Colin M.L. Burnett](https://en.wikipedia.org/wiki/User:Cburnett), licensed under [GPLv2+](https://www.gnu.org/licenses/gpl-2.0.txt).
