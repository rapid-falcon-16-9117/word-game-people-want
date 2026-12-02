// Round plan and scoring numbers for WORDSEED. One seed per round: the word every
// guess must hide, letters in order. Later rounds get longer seeds and more time.
export const ROUNDS = [
  { seed: 'STAR', seconds: 60, target: 6, hints: 3 },
  { seed: 'PLANT', seconds: 75, target: 6, hints: 3 },
  { seed: 'BRIGHT', seconds: 90, target: 5, hints: 3 },
];

/** A guess shorter than this is not a word for this game. */
export const MIN_WORD_LENGTH = 3;
/** Points per letter of a valid guess. */
export const POINTS_PER_LETTER = 10;
/** A guess this long or longer earns the long-word bonus. */
export const LONG_WORD_LENGTH = 8;
export const LONG_WORD_BONUS = 25;
/** Points per second left when a round is finished early. */
export const TIME_BONUS_PER_SECOND = 2;
/** How many attempts the feedback list keeps on screen. */
export const FEEDBACK_KEPT = 4;
