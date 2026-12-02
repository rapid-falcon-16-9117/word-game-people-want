// Input only: the keyboard and the buttons, wired to the handlers main.js passes
// in. Letters go to the state's current input; Enter submits; H asks for a hint.
import { SCREEN_PLAY } from './state.js';

const $ = (id) => document.getElementById(id);

/**
 * Wire the page's controls. `handlers` carries onStart, onSubmit, onHint,
 * onFinish, onNext and onAgain; `readInput`/`writeInput` move the typed word
 * between the box and the state. Returns a function that focuses the guess box.
 */
export function createInput(state, handlers) {
  const input = $('guess-input');

  function submitNow() {
    const word = input.value;
    if (word.trim().length === 0) return;
    handlers.onSubmit(word);
  }

  input.addEventListener('input', () => {
    // Letters only, lowercased: the box never holds anything the rules cannot read.
    const cleaned = input.value.toLowerCase().replace(/[^a-z]/g, '');
    if (cleaned !== input.value) input.value = cleaned;
    state.currentInput = cleaned;
    handlers.onTyped();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submitNow();
    }
  });
  $('btn-submit').addEventListener('click', submitNow);
  $('btn-hint').addEventListener('click', () => handlers.onHint());
  $('btn-finish').addEventListener('click', () => handlers.onFinish());
  $('btn-start').addEventListener('click', () => handlers.onStart());
  $('btn-next-round').addEventListener('click', () => handlers.onNext());
  $('btn-again').addEventListener('click', () => handlers.onAgain());

  document.addEventListener('keydown', (event) => {
    if (state.screen !== SCREEN_PLAY) return;
    if ((event.key === 'h' || event.key === 'H') && document.activeElement !== input) {
      handlers.onHint();
    }
  });

  return function focusGuess() {
    input.focus();
  };
}
