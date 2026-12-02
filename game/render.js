// Drawing only: the game's state in, the page's text and tiles out. No rules live
// here — renderGame reads the state and paints the four screens (title, play, round
// summary, game over), the seed tiles, the clock, the feedback and the found words.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_ROUND, SCREEN_TITLE, bestWord, liveSeedMatch } from './state.js';
import { FEEDBACK_KEPT } from './seeds.js';

const $ = (id) => document.getElementById(id);

function showOnly(id) {
  for (const view of ['view-title', 'view-play', 'view-round', 'view-over']) {
    $(view).hidden = view !== id;
  }
}

function formatClock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** The seed's letters as tiles, lit up where the typed word already hides them. */
function paintSeedTiles(state) {
  const tiles = $('seed-tiles');
  // The match is greedy in seed order, so the first N seed letters are the lit ones.
  const covered = liveSeedMatch(state).length;
  tiles.innerHTML = '';
  for (let i = 0; i < state.seed.length; i += 1) {
    const tile = document.createElement('span');
    tile.className = `seed-tile${i < covered ? ' lit' : ''}`;
    tile.textContent = state.seed[i];
    tiles.appendChild(tile);
  }
}

/** The line under the guess box: what the typed word hides so far, and what it still needs. */
function paintLiveMatch(state) {
  const line = $('live-match');
  const typed = state.currentInput.trim().toUpperCase();
  if (typed.length === 0) {
    line.textContent = `Type a word that hides ${state.seed} — its letters, in order.`;
    return;
  }
  const matched = liveSeedMatch(state);
  const covered = matched.length;
  if (covered === state.seed.length) {
    line.textContent = `${typed} hides the whole seed ${state.seed} — press Enter to play it!`;
    line.className = 'live-match good';
    return;
  }
  const hidden = state.seed.slice(0, covered);
  const needed = state.seed.slice(covered);
  line.textContent = `${typed} hides ${hidden || 'nothing yet'} — still needs ${needed.split('').join('·')}.`;
  line.className = 'live-match';
}

/** The newest attempts first, good ones green with their points, bad ones with the reason. */
function paintFeedback(state) {
  const list = $('feedback-list');
  list.innerHTML = '';
  for (const entry of state.feedback.slice(0, FEEDBACK_KEPT)) {
    const item = document.createElement('li');
    item.className = entry.ok ? 'feedback-good' : 'feedback-bad';
    const word = document.createElement('strong');
    word.textContent = entry.word.toUpperCase();
    item.appendChild(word);
    const note = document.createElement('span');
    note.textContent = entry.ok ? ` ${entry.message}` : ` — ${entry.message}`;
    item.appendChild(note);
    list.appendChild(item);
  }
}

/** The words found this round, as chips with their points. */
function paintFoundWords(state) {
  const list = $('found-list');
  list.innerHTML = '';
  for (const entry of state.words) {
    const chip = document.createElement('li');
    chip.className = 'found-chip';
    const word = document.createElement('span');
    word.className = 'found-word';
    // The seed's letters inside the word are gold, the rest plain.
    const letters = entry.word.toUpperCase().split('');
    letters.forEach((letter, index) => {
      const span = document.createElement('span');
      span.className = entry.match.includes(index) ? 'seed-letter' : '';
      span.textContent = letter;
      word.appendChild(span);
    });
    chip.appendChild(word);
    const points = document.createElement('span');
    points.className = 'found-points';
    points.textContent = `+${entry.points}`;
    chip.appendChild(points);
    list.appendChild(chip);
  }
  if (state.words.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'found-empty';
    empty.textContent = 'No words yet — hide the seed to start scoring.';
    list.appendChild(empty);
  }
}

function paintRoundSummary(state) {
  const result = state.lastRound;
  if (result === null) return;
  $('round-title').textContent = result.cleared
    ? `Round ${state.roundIndex + 1} complete — target cleared!`
    : `Round ${state.roundIndex + 1} complete`;
  $('round-summary').textContent = result.cleared
    ? `You found ${result.words.length} words hiding ${result.seed} — the target was ${result.target}.`
    : `You found ${result.words.length} of the ${result.target} words hiding ${result.seed}.`;
  const list = $('round-words');
  list.innerHTML = '';
  for (const entry of result.words) {
    const item = document.createElement('li');
    item.textContent = `${entry.word.toUpperCase()} — +${entry.points}`;
    list.appendChild(item);
  }
  $('round-bonus').textContent = `Time bonus: +${result.timeBonus} (${Math.round(state.timeLeft)}s left on the clock).`;
  $('round-total').textContent = String(result.score);
  $('round-grand').textContent = String(state.score);
}

function paintGameOver(state) {
  const totalWords = state.roundResults.reduce((sum, result) => sum + result.words.length, 0);
  $('over-summary').textContent = `You found ${totalWords} words hiding three seeds and scored ${state.score} points.`;
  const list = $('over-rounds');
  list.innerHTML = '';
  for (const result of state.roundResults) {
    const item = document.createElement('li');
    item.textContent = `${result.seed}: ${result.words.length} words, ${result.score} points${result.cleared ? ' — target cleared' : ''}`;
    list.appendChild(item);
  }
  const best = bestWord(state);
  $('over-best-word').textContent = best === null
    ? 'No word was played — the seeds are still waiting.'
    : `Best word: ${best.word.toUpperCase()} (+${best.points} points).`;
  $('over-best').textContent = state.score > state.best && state.best > 0
    ? `A new best score! The old best was ${state.best}.`
    : state.best > 0
      ? `Best score: ${state.best}.`
      : 'Your first game is in the book.';
}

/** Paint the whole page from the state: the visible screen and every number in it. */
export function renderGame(state) {
  $('hud-score').textContent = String(state.score);
  $('hud-round').textContent = `${Math.min(state.roundIndex + 1, 3)} / 3`;
  $('hud-best').textContent = String(Math.max(state.best, state.score));
  const input = $('guess-input');
  if (document.activeElement !== input || input.value !== state.currentInput) {
    input.value = state.currentInput;
  }

  if (state.screen === SCREEN_TITLE) {
    showOnly('view-title');
    return;
  }
  if (state.screen === SCREEN_PLAY) {
    showOnly('view-play');
    paintSeedTiles(state);
    $('seed-progress').textContent = `${state.words.length} / ${state.target} words found`;
    $('timer-text').textContent = formatClock(state.timeLeft);
    $('timer-fill').style.width = `${Math.max(0, (state.timeLeft / state.seconds) * 100)}%`;
    $('timer-fill').className = state.timeLeft <= 10 ? 'low' : '';
    $('target-text').textContent = `Target: ${state.target} words hiding ${state.seed} · Round ${state.roundIndex + 1} of 3`;
    $('hints-left').textContent = String(state.hintsLeft);
    $('hint-line').textContent = state.hintWord === null
      ? ''
      : `Hint: “${state.hintWord.toUpperCase()}” hides ${state.seed} — type it in to score it.`;
    $('btn-hint').disabled = state.hintsLeft <= 0;
    paintLiveMatch(state);
    paintFeedback(state);
    paintFoundWords(state);
    $('round-score').textContent = String(state.roundScore);
    return;
  }
  if (state.screen === SCREEN_ROUND) {
    showOnly('view-round');
    paintRoundSummary(state);
    return;
  }
  if (state.screen === SCREEN_OVER) {
    showOnly('view-over');
    paintGameOver(state);
  }
}
