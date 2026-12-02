// The screenshot scenes behind ?shot=howto|play|round|end. Each one plays the real
// rules forward from a fresh game — the same submitWord and finishRound a player
// uses — so every frame is what a short game really looks like, and the same seed
// always gives the same frame. The clock is set by hand because a still frame has
// no time passing in it.
import { finishRound, nextRound, startGame, submitWord } from './state.js';

/** Round 1's six words, each hiding STAR; the play scene shows the first three. */
const ROUND_ONE_WORDS = ['stare', 'start', 'stair', 'starter', 'starfish', 'starlight'];
/** Round 2's six words, each hiding PLANT. */
const ROUND_TWO_WORDS = ['plant', 'planet', 'pleasant', 'implant', 'complaint', 'transplant'];
/** Round 3's five words, each hiding BRIGHT. */
const ROUND_THREE_WORDS = ['bright', 'brighten', 'brightly', 'brightness', 'birthright'];

/**
 * Set `state` to the named scene (howto, play, round or end; any other name is
 * howto). Returns nothing: main.js paints the state and marks the shot ready.
 */
export function stageShot(name, state) {
  if (name === 'play') {
    startGame(state);
    submitWord(state, ROUND_ONE_WORDS[0]);
    submitWord(state, ROUND_ONE_WORDS[1]);
    submitWord(state, 'stone');
    submitWord(state, ROUND_ONE_WORDS[2]);
    state.timeLeft = 42;
    state.currentInput = 'str';
    return;
  }
  if (name === 'round') {
    startGame(state);
    for (const word of ROUND_ONE_WORDS) submitWord(state, word);
    state.timeLeft = 37;
    finishRound(state);
    return;
  }
  if (name === 'end') {
    startGame(state);
    for (const word of ROUND_ONE_WORDS) submitWord(state, word);
    state.timeLeft = 12;
    finishRound(state);
    nextRound(state);
    for (const word of ROUND_TWO_WORDS) submitWord(state, word);
    state.timeLeft = 20;
    finishRound(state);
    nextRound(state);
    for (const word of ROUND_THREE_WORDS) submitWord(state, word);
    state.timeLeft = 8;
    finishRound(state);
    return;
  }
  // howto, and anything else: the title screen, untouched.
}
