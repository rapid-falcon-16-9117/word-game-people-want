// The game state and its rules in motion: rounds, the clock, guesses, hints and
// scoring. Rendering and input live elsewhere; this file only changes the state.
import { ROUNDS, TIME_BONUS_PER_SECOND } from './seeds.js';
import { WORDS, WORD_SET } from './words.js';
import { hidesSeed, partialSeedMatch, scoreWord, validateGuess } from './rules.js';
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND = 'round';
export const SCREEN_OVER = 'over';

/** A fresh game: title screen, round 1 armed, nothing scored yet. */
export function createGameState(random) {
  return {
    random,
    screen: SCREEN_TITLE,
    roundIndex: 0,
    seed: ROUNDS[0].seed,
    seconds: ROUNDS[0].seconds,
    target: ROUNDS[0].target,
    timeLeft: ROUNDS[0].seconds,
    score: 0,
    roundScore: 0,
    timeBonus: 0,
    words: [],
    played: new Set(),
    feedback: [],
    hintsLeft: ROUNDS[0].hints,
    hintWord: null,
    currentInput: '',
    best: 0,
    roundResults: [],
    lastRound: null,
  };
}

/** Set the state up for its current round: fresh clock, hints and word list. */
export function startRound(state) {
  const round = ROUNDS[state.roundIndex];
  state.seed = round.seed;
  state.seconds = round.seconds;
  state.target = round.target;
  state.timeLeft = round.seconds;
  state.roundScore = 0;
  state.timeBonus = 0;
  state.words = [];
  state.played = new Set();
  state.feedback = [];
  state.hintsLeft = round.hints;
  state.hintWord = null;
  state.currentInput = '';
  state.screen = SCREEN_PLAY;
}

/** From the title screen into round 1. */
export function startGame(state) {
  state.roundIndex = 0;
  state.score = 0;
  state.roundResults = [];
  state.lastRound = null;
  startRound(state);
}

/** Judge one typed guess and, when it counts, bank its points. */
export function submitWord(state, rawWord) {
  if (state.screen !== SCREEN_PLAY) return null;
  const verdict = validateGuess(rawWord, state.seed, WORD_SET, state.played);
  const word = rawWord.trim().toLowerCase();
  if (verdict.ok) {
    state.played.add(word);
    state.words.push({ word, points: verdict.points, match: verdict.match });
    state.roundScore += verdict.points;
    state.score += verdict.points;
    state.feedback.unshift({ word, ok: true, message: `+${verdict.points} points`, points: verdict.points });
  } else {
    state.feedback.unshift({ word, ok: false, message: verdict.reason, points: 0 });
  }
  state.feedback = state.feedback.slice(0, 4);
  state.currentInput = '';
  state.hintWord = null;
  return verdict;
}

/**
 * Reveal one unplayed word that hides the seed. Costs one hint and shows the word
 * in the hint line; the player still has to type it in to score it.
 */
export function useHint(state) {
  if (state.screen !== SCREEN_PLAY || state.hintsLeft <= 0) return null;
  const seed = state.seed.toLowerCase();
  const candidates = WORDS.filter((word) => !state.played.has(word) && hidesSeed(word, seed));
  if (candidates.length === 0) return null;
  const pick = candidates[Math.floor(state.random() * candidates.length)];
  state.hintsLeft -= 1;
  state.hintWord = pick;
  return pick;
}

/** End the round now: bank the time bonus and record how the round went. */
export function finishRound(state) {
  if (state.screen !== SCREEN_PLAY) return;
  state.timeBonus = Math.round(state.timeLeft) * TIME_BONUS_PER_SECOND;
  state.roundScore += state.timeBonus;
  state.score += state.timeBonus;
  const result = {
    seed: state.seed,
    words: state.words.map((entry) => ({ word: entry.word, points: entry.points })),
    score: state.roundScore,
    timeBonus: state.timeBonus,
    target: state.target,
    cleared: state.words.length >= state.target,
  };
  state.roundResults.push(result);
  state.lastRound = result;
  state.screen = state.roundIndex >= ROUNDS.length - 1 ? SCREEN_OVER : SCREEN_ROUND;
}

/** From a round summary into the next round. */
export function nextRound(state) {
  if (state.screen !== SCREEN_ROUND) return;
  state.roundIndex += 1;
  startRound(state);
}

/** From the final screen back to a fresh game. */
export function restartGame(state) {
  startGame(state);
}

/** Advance the clock by dt seconds; the round ends when it runs out. */
export function tickGame(state, dt) {
  if (state.screen !== SCREEN_PLAY) return;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    finishRound(state);
  }
}

/** The best-scoring word of the whole game, for the final screen. */
export function bestWord(state) {
  let best = null;
  for (const result of state.roundResults) {
    for (const entry of result.words) {
      if (best === null || entry.points > best.points) best = entry;
    }
  }
  return best;
}

/** The seed letters the current typed input already hides, for live highlighting. */
export function liveSeedMatch(state) {
  const typed = state.currentInput.trim().toLowerCase();
  if (typed.length === 0) return [];
  return partialSeedMatch(typed, state.seed.toLowerCase());
}
