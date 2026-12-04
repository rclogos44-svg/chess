/*
 * Bot roster. Ratings are approximate playing strengths.
 * See chooseMove() in ai.js for what each cfg field does.
 */
(function (global) {
  'use strict';
  const BOTS = [
    {
      id: 'pip', name: 'Pip', rating: 250, level: 'Beginner', avatar: '🐣', color: '#f4c542',
      desc: 'Just hatched. Pip knows how the pieces move… most of the time.',
      cfg: { bookPlies: 4, favorites: ['Bongcloud', 'Damiano', 'Wayward Queen'], random: 0.3, shallow: 1, shallowTemp: 80 },
      chat: {
        hello: ['Hi! Is the horsey the one that jumps?', 'Peep! Let\'s play!'],
        win: ['I won?! PEEP PEEP!'], lose: ['Good game! You\'re really good!'], draw: ['A tie! Yay, nobody lost!'],
        capture: ['Ooh, shiny piece!', 'Got one!'], lost: ['Hey, I needed that one…'],
      },
    },
    {
      id: 'benny', name: 'Benny', rating: 400, level: 'Beginner', avatar: '🐢', color: '#5fae5a',
      desc: 'Slow and steady. Benny likes grabbing pieces, but forgets to guard his own.',
      cfg: { bookPlies: 6, favorites: ['Italian Game: Giuoco', 'Philidor', 'Four Knights'], random: 0.08, shallow: 0.75, shallowTemp: 40, depth: 1, temp: 30 },
      chat: {
        hello: ['Take your time. I always do.'], win: ['Slow and steady wins the race!'],
        lose: ['Well played, friend.'], draw: ['Even-steven.'],
        capture: ['Munch.'], lost: ['Oops. Didn\'t see that.'],
      },
    },
    {
      id: 'rosa', name: 'Rosa', rating: 600, level: 'Beginner', avatar: '🌻', color: '#e8a33c',
      desc: 'Rosa learned chess last summer and loves an early queen attack.',
      cfg: { bookPlies: 8, favorites: ['Wayward Queen', "Bishop's Opening", 'Scandinavian'], random: 0.02, shallow: 0.45, shallowTemp: 35, depth: 1, temp: 25 },
      chat: {
        hello: ['Let\'s have a sunny game!'], win: ['That was fun! Rematch?'],
        lose: ['You got me! Nice job.'], draw: ['A draw — I\'ll take it!'],
        capture: ['Thank you!'], lost: ['Hmm, I should have seen that.'],
      },
    },
    {
      id: 'max', name: 'Max', rating: 800, level: 'Beginner', avatar: '🧢', color: '#3d7fd6',
      desc: 'Plays at recess every day. Knows a few tricks and checks a lot.',
      cfg: { bookPlies: 10, favorites: ['Fried Liver', 'Englund', 'Italian Game: Two Knights', 'Center Game'], shallow: 0.3, shallowTemp: 30, depth: 2, temp: 18 },
      chat: {
        hello: ['Ready? I check a LOT.', 'Let\'s go!'], win: ['GG! Too easy… just kidding.'],
        lose: ['Aw man. GG.'], draw: ['Draw? Weird.'],
        capture: ['Yoink!'], lost: ['Nooo, my piece!'],
      },
    },
    {
      id: 'nora', name: 'Nora', rating: 1000, level: 'Intermediate', avatar: '📚', color: '#9a6fd1',
      desc: 'Nora reads chess books on the bus. She knows her openings, mostly.',
      cfg: { bookPlies: 12, favorites: ["Queen's Gambit", 'Ruy Lopez', 'French', 'London'], shallow: 0.18, shallowTemp: 25, depth: 2, temp: 15 },
      chat: {
        hello: ['Page one: control the center.'], win: ['Just like the book said.'],
        lose: ['I need to study more. Well played!'], draw: ['A theoretical draw.'],
        capture: ['Material advantage noted.'], lost: ['That wasn\'t in the book…'],
      },
    },
    {
      id: 'diego', name: 'Diego', rating: 1200, level: 'Intermediate', avatar: '⚽', color: '#2fa36b',
      desc: 'Plays fast and aggressive, like on the pitch. Watch for tactics.',
      cfg: { bookPlies: 14, favorites: ["King's Gambit", 'Danish', 'Smith-Morra', 'Evans', 'Latvian', 'Dragon'], shallow: 0.1, shallowTemp: 25, depth: 2, temp: 12 },
      chat: {
        hello: ['Kick-off! Let\'s attack.'], win: ['GOOOOL!'],
        lose: ['Great match. You earned it.'], draw: ['Extra time ends level.'],
        capture: ['Intercepted!'], lost: ['Foul! …no? Fine.'],
      },
    },
    {
      id: 'hana', name: 'Hana', rating: 1400, level: 'Intermediate', avatar: '🎋', color: '#3aa39a',
      desc: 'Calm and patient. Hana builds solid positions and waits for mistakes.',
      cfg: { bookPlies: 16, favorites: ['Caro-Kann', 'London', 'Slav', 'Catalan'], shallow: 0.06, shallowTemp: 20, depth: 3, temp: 10 },
      chat: {
        hello: ['Breathe. Then move.'], win: ['Patience rewarded.'],
        lose: ['A lesson learned. Thank you.'], draw: ['Balance.'],
        capture: ['Thank you for this gift.'], lost: ['I was too hasty.'],
      },
    },
    {
      id: 'felix', name: 'Felix', rating: 1600, level: 'Advanced', avatar: '🦊', color: '#e2703a',
      desc: 'A sly club player who sets traps. Don\'t take free pieces without checking!',
      cfg: { bookPlies: 18, favorites: ['Stafford', 'Englund', 'Blackburne', 'Traxler', 'Albin', 'Benko'], shallow: 0.03, shallowTemp: 20, depth: 3, temp: 8 },
      chat: {
        hello: ['Careful… not everything free is free.'], win: ['Fell for it, didn\'t you?'],
        lose: ['Outfoxed the fox. Impressive.'], draw: ['Neither of us got the henhouse.'],
        capture: ['Heh.'], lost: ['Clever. Very clever.'],
      },
    },
    {
      id: 'iris', name: 'Iris', rating: 1800, level: 'Advanced', avatar: '🔮', color: '#7a5bd6',
      desc: 'Tournament regular who seems to see your plans before you do.',
      cfg: { bookPlies: 40, favorites: ['Najdorf', 'Grünfeld', "King's Indian", 'Nimzo'], shallow: 0.01, shallowTemp: 15, depth: 4, temp: 5 },
      chat: {
        hello: ['I already know how this ends.'], win: ['As foreseen.'],
        lose: ['The future was cloudy today.'], draw: ['The fates are undecided.'],
        capture: ['I saw that coming.'], lost: ['Hm. I didn\'t foresee that.'],
      },
    },
    {
      id: 'vex', name: 'Dr. Vex', rating: 2000, level: 'Master', avatar: '🧪', color: '#56b33f',
      desc: 'A mad scientist of the board. Calculates deep and punishes loose pieces.',
      cfg: { bookPlies: 40, favorites: ['Sveshnikov', 'Marshall', 'Benoni', 'Dragon'], time: 700, depth: 6, noise: 18, openingNoise: 30 },
      chat: {
        hello: ['Let the experiment begin!'], win: ['Hypothesis confirmed: I win.'],
        lose: ['Impossible! I must recalibrate…'], draw: ['Inconclusive results.'],
        capture: ['Fascinating.'], lost: ['An anomaly!'],
      },
    },
    {
      id: 'kaiser', name: 'Kaiser', rating: 2200, level: 'Master', avatar: '👑', color: '#c9a227',
      desc: 'A former national champion. Positional, precise, and very hard to beat.',
      cfg: { bookPlies: 40, favorites: ['Ruy Lopez', "Queen's Gambit", 'Catalan', 'Berlin'], time: 1500, depth: 9, noise: 6, openingNoise: 20 },
      chat: {
        hello: ['Show me what you have.'], win: ['A crown is not given. It is taken.'],
        lose: ['Bravo. You have earned my respect.'], draw: ['An honourable draw.'],
        capture: ['Expected.'], lost: ['A worthy blow.'],
      },
    },
    {
      id: 'atlas', name: 'Atlas', rating: 2500, level: 'Master', avatar: '🤖', color: '#5b6b7a',
      desc: 'The engine at full strength. Thinks hard on every move. Good luck.',
      cfg: { bookPlies: 40, time: 3000, depth: 64, openingNoise: 12 },
      chat: {
        hello: ['SYSTEM ONLINE. CALCULATING.'], win: ['RESULT: 0 ERRORS.'],
        lose: ['ERROR. RE-EVALUATING EXISTENCE.'], draw: ['EQUILIBRIUM REACHED.'],
        capture: ['MATERIAL +1.'], lost: ['UNEXPECTED INPUT.'],
      },
    },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = BOTS;
  else global.CHESS_BOTS = BOTS;
})(typeof self !== 'undefined' ? self : this);
