// The pure word rules of WORDSEED: a guess counts only when it is a real word in the
// list and it hides the round's seed inside itself, the seed's letters in order.
// Nothing here touches the screen or the clock, so it is easy to test on its own.
import { LONG_WORD_BONUS, LONG_WORD_LENGTH, MIN_WORD_LENGTH, POINTS_PER_LETTER } from './seeds.js';

/**
 * The positions in `word` where the seed's letters appear, in order, or null when the
 * word does not hide the seed. Greedy left-to-right matching is the only match: the
 * first seed letter takes the earliest word letter that equals it, and so on.
 */
export function seedMatch(word, seed) {
  const match = [];
  let at = 0;
  for (let i = 0; i < seed.length; i += 1) {
    const letter = seed[i];
    let found = -1;
    for (let j = at; j < word.length; j += 1) {
      if (word[j] === letter) {
        found = j;
        break;
      }
    }
    if (found === -1) return null;
    match.push(found);
    at = found + 1;
  }
  return match;
}

/** True when `word` hides `seed`, letters in order. */
export function hidesSeed(word, seed) {
  return seedMatch(word, seed) !== null;
}

/**
 * The positions in `word` where the seed's letters appear, in order, stopping at
 * the first seed letter the word does not hide yet. Unlike seedMatch this never
 * returns null: a word hiding only S and T of STAR gives [0, 1], which is what
 * the live "hides … so far" line and the seed tiles read while the player types.
 */
export function partialSeedMatch(word, seed) {
  const match = [];
  let at = 0;
  for (let i = 0; i < seed.length; i += 1) {
    const letter = seed[i];
    let found = -1;
    for (let j = at; j < word.length; j += 1) {
      if (word[j] === letter) {
        found = j;
        break;
      }
    }
    if (found === -1) break;
    match.push(found);
    at = found + 1;
  }
  return match;
}

/**
 * The first seed letter a word fails to hide, with how far the match got, for feedback
 * such as "hides S and T, then needs A". Null when the word hides the whole seed.
 */
export function firstMissingLetter(word, seed) {
  let at = 0;
  for (let i = 0; i < seed.length; i += 1) {
    const letter = seed[i];
    let found = -1;
    for (let j = at; j < word.length; j += 1) {
      if (word[j] === letter) {
        found = j;
        break;
      }
    }
    if (found === -1) return { letter, matched: i };
    at = found + 1;
  }
  return null;
}

/** Points for a valid guess: ten a letter, plus a bonus for a long word. */
export function scoreWord(word) {
  return word.length * POINTS_PER_LETTER + (word.length >= LONG_WORD_LENGTH ? LONG_WORD_BONUS : 0);
}

/**
 * Judge one guess. Returns { ok, points, match, reason }: ok with points and the seed
 * positions to light up, or not ok with the one-sentence reason the screen shows.
 */
export function validateGuess(rawWord, seed, wordSet, playedWords) {
  const word = rawWord.trim().toLowerCase();
  if (word.length < MIN_WORD_LENGTH) {
    return { ok: false, points: 0, match: null, reason: `"${word.toUpperCase()}" is too short — words need ${MIN_WORD_LENGTH} letters or more.` };
  }
  if (!wordSet.has(word)) {
    return { ok: false, points: 0, match: null, reason: `"${word.toUpperCase()}" is not in this game's word list.` };
  }
  if (playedWords.has(word)) {
    return { ok: false, points: 0, match: null, reason: `"${word.toUpperCase()}" was already played this round.` };
  }
  const match = seedMatch(word, seed.toLowerCase());
  if (match === null) {
    const missing = firstMissingLetter(word, seed.toLowerCase());
    const shown = seed.slice(0, missing.matched);
    const hint = missing.matched === 0
      ? `it needs to start hiding ${seed[0]}`
      : `it hides ${shown} but then needs ${missing.letter.toUpperCase()}`;
    return { ok: false, points: 0, match: null, reason: `"${word.toUpperCase()}" does not hide ${seed} — ${hint}.` };
  }
  return { ok: true, points: scoreWord(word), match, reason: '' };
}
