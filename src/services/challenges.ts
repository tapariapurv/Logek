// ============================================================
// LOGEK — Challenge / MCQ Generator
// Generates definition, synonym, antonym challenges from Word data.
// Distractors are pulled from the same semantic field for realism.
// ============================================================

import type { Word, Challenge } from '../types';
import { WORD_POOLS, shuffleArray } from './words';
import type { DifficultyCategory } from '../types';

// ---- Pool of common distractor definitions ----
// Used when synonyms/antonyms are insufficient
const DEFINITION_DISTRACTORS = [
  'relating to a strong feeling of enthusiasm or excitement',
  'causing or likely to cause harm or injury',
  'showing a lack of experience, wisdom, or judgment',
  'having an excessive desire or fondness for something',
  'done in a hurried and therefore careless way',
  'proceeding in a gradual or indirect way',
  'extremely careful and precise in one\'s work or actions',
  'tending to have a positive attitude about life',
  'providing continuous support or encouragement',
  'deserving of condemnation or blame',
  'showing a willingness to take surprisingly bold risks',
  'having a ready insight into things; shrewdly perceptive',
  'difficult to understand or do; not simple or straightforward',
  'making or becoming less severe, intense, or extreme',
  'characterized by complete openness and honesty',
];

// ---- Generate a challenge for a word ----
export function generateChallenge(word: Word, allWords?: Word[]): Challenge | null {
  const challengeTypes: Array<'definition' | 'synonym' | 'antonym'> = ['definition'];

  if (word.synonyms.length >= 2) challengeTypes.push('synonym');
  if (word.antonyms.length >= 2) challengeTypes.push('antonym');

  const type = challengeTypes[Math.floor(Math.random() * challengeTypes.length)];

  switch (type) {
    case 'definition': return buildDefinitionChallenge(word, allWords);
    case 'synonym':    return buildSynonymChallenge(word);
    case 'antonym':    return buildAntonymChallenge(word);
  }
}

// ---- Definition MCQ ----
function buildDefinitionChallenge(word: Word, allWords?: Word[]): Challenge | null {
  const correct = word.definitions[0]?.definition;
  if (!correct) return null;

  // Try to get distractors from other words' definitions
  let distractors: string[] = [];

  if (allWords && allWords.length > 1) {
    const otherWords = allWords.filter(w => w.id !== word.id);
    distractors = shuffleArray(
      otherWords
        .flatMap(w => w.definitions.slice(0, 1).map(d => d.definition))
        .filter(d => d !== correct && d.length > 0)
    ).slice(0, 3);
  }

  // Pad with generic distractors if needed
  if (distractors.length < 3) {
    const extras = shuffleArray(
      DEFINITION_DISTRACTORS.filter(d => d !== correct)
    ).slice(0, 3 - distractors.length);
    distractors.push(...extras);
  }

  distractors = distractors.slice(0, 3);
  const options = shuffleArray([correct, ...distractors]);

  return {
    type: 'definition',
    word,
    question: `Which definition best matches "${word.word}"?`,
    correctAnswer: correct,
    distractors,
    options,
  };
}

// ---- Synonym MCQ ----
function buildSynonymChallenge(word: Word): Challenge | null {
  if (word.synonyms.length < 1) return null;

  const correct = word.synonyms[0];
  const poolCategories: DifficultyCategory[] = ['intermediate', 'advanced'];

  // Pull distractors from word pools (antonyms or random words)
  const distractorPool = [
    ...word.antonyms,
    ...poolCategories.flatMap(cat => WORD_POOLS[cat]).slice(0, 30),
  ].filter(w => w !== correct && !word.synonyms.includes(w));

  const distractors = shuffleArray(distractorPool).slice(0, 3);
  if (distractors.length < 3) return buildDefinitionChallenge(word, undefined);

  const options = shuffleArray([correct, ...distractors]);

  return {
    type: 'synonym',
    word,
    question: `Which word is a synonym of "${word.word}"?`,
    correctAnswer: correct,
    distractors,
    options,
  };
}

// ---- Antonym MCQ ----
function buildAntonymChallenge(word: Word): Challenge | null {
  if (word.antonyms.length < 1) return null;

  const correct = word.antonyms[0];

  const distractorPool = [
    ...word.synonyms,
    ...WORD_POOLS['intermediate'].slice(0, 30),
  ].filter(w => w !== correct && !word.antonyms.includes(w));

  const distractors = shuffleArray(distractorPool).slice(0, 3);
  if (distractors.length < 3) return buildDefinitionChallenge(word, undefined);

  const options = shuffleArray([correct, ...distractors]);

  return {
    type: 'antonym',
    word,
    question: `Which word is an antonym of "${word.word}"?`,
    correctAnswer: correct,
    distractors,
    options,
  };
}
