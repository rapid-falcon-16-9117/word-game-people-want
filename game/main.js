// Boot and the one loop: input is read as it happens, the clock advances in small
// steps, and the renderer paints what is there. The game moves between four
// screens: title, play, round summary and game over.
//
// ?seed=N fixes the hint picks. ?shot=howto|play|round|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { SCREEN_OVER, SCREEN_PLAY, createGameState, finishRound, nextRound, restartGame, startGame, submitWord, tickGame, useHint } from './state.js';
import { createRandom } from './random.js';
import { createInput } from './input.js';
import { renderGame } from './render.js';
import { stageShot } from './shots.js';

/** Where the best score is kept between visits (this browser only). */
const BEST_KEY = 'wordseed.best';
/** The clock's step, in seconds: the timer is checked four times a second. */
const TICK = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const state = createGameState(createRandom(seed));
const status = document.getElementById('status');

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

state.best = readBest();

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  stageShot(name, state);
  let painted = 0;
  function paint() {
    renderGame(state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const focusGuess = createInput(state, {
    onStart() {
      startGame(state);
      announce(`Round 1. Hide ${state.seed} in every word. ${state.seconds} seconds.`);
      renderGame(state);
      focusGuess();
    },
    onSubmit(word) {
      const verdict = submitWord(state, word);
      if (verdict !== null) {
        announce(verdict.ok ? `${word.toUpperCase()} scores ${verdict.points}.` : verdict.reason);
      }
      renderGame(state);
      focusGuess();
    },
    onTyped() {
      renderGame(state);
    },
    onHint() {
      const hint = useHint(state);
      announce(hint === null ? 'No hints left.' : `Hint: ${hint.toUpperCase()} hides ${state.seed}.`);
      renderGame(state);
      focusGuess();
    },
    onFinish() {
      finishRound(state);
      if (state.screen === SCREEN_OVER) announce(`Game over. Score ${state.score}.`);
      else announce(`Round over. Score ${state.score}.`);
      renderGame(state);
    },
    onNext() {
      nextRound(state);
      announce(`Round ${state.roundIndex + 1}. Hide ${state.seed} in every word.`);
      renderGame(state);
      focusGuess();
    },
    onAgain() {
      restartGame(state);
      announce(`Round 1. Hide ${state.seed} in every word.`);
      renderGame(state);
      focusGuess();
    },
  });

  setInterval(() => {
    if (state.screen !== SCREEN_PLAY) return;
    tickGame(state, TICK);
    if (state.screen !== SCREEN_PLAY) {
      if (state.score > state.best) {
        state.best = state.score;
        saveBest(state.best);
      }
      announce(state.screen === SCREEN_OVER ? `Game over. Score ${state.score}.` : `Round over. Score ${state.score}.`);
    }
    renderGame(state);
  }, TICK * 1000);

  announce('WORDSEED. Every word hides a seed. Press Start to play.');
  renderGame(state);
}

if (shot) runShot(shot);
else runGame();
