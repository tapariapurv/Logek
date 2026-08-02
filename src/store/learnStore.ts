// ============================================================
// LOGEK — Learn Tab Zustand Store
// ============================================================

import { create } from 'zustand';
import type { Word, Challenge } from '../types';
import { getWord, getWordsForLevel, getCachedWords } from '../services/words';
import { generateChallenge } from '../services/challenges';
import { getDifficultyWindow } from '../services/learning';

// Shared by loadWords and loadWordsFromList: resolve a list of word strings
// into full Word objects, revealing cached ones immediately and streaming
// in any uncached ones (small concurrent batches, falls through to the
// next candidate if one word fails) rather than blocking on the whole set.
async function resolveWordQueue(
  wordStrings: string[],
  set: (partial: Partial<LearnStore> | ((state: LearnStore) => Partial<LearnStore>)) => void,
  get: () => LearnStore
): Promise<void> {
  const cached = await getCachedWords(wordStrings);
  const initial = wordStrings.map(w => cached.get(w.toLowerCase().trim())).filter((w): w is Word => !!w);
  const missing = wordStrings.filter(w => !cached.has(w.toLowerCase().trim()));

  if (initial.length > 0) {
    set({ words: initial, currentIndex: 0, loading: false, phase: 'know_check', loadingMore: missing.length > 0 });
  } else if (missing.length > 0) {
    let first: Word | null = null;
    while (!first && missing.length > 0) {
      first = await getWord(missing.shift()!);
    }
    if (!first) {
      set({ loading: false, error: 'Failed to load words. Check your connection.' });
      return;
    }
    set({ words: [first], currentIndex: 0, loading: false, phase: 'know_check', loadingMore: missing.length > 0 });
  } else {
    set({ loading: false, error: 'No words available. Check your connection.' });
    return;
  }

  const CONCURRENCY = 3;
  for (let i = 0; i < missing.length; i += CONCURRENCY) {
    const batch = missing.slice(i, i + CONCURRENCY);
    const resolved = await Promise.all(batch.map(w => getWord(w)));
    const newWords = resolved.filter((w): w is Word => !!w);
    if (newWords.length > 0) {
      set(state => ({ words: [...state.words, ...newWords] }));
      // If the user caught up to the queue and was waiting, advance now
      // that there's actually a next word instead of leaving them stuck.
      const state = get();
      if (state.waitingForMore && state.currentIndex + 1 < state.words.length) {
        set({ currentIndex: state.currentIndex + 1, phase: 'know_check', challenge: null, lastResult: null, waitingForMore: false });
      }
    }
  }
  set({ loadingMore: false });
}

interface SessionStats {
  correct: number;
  incorrect: number;
  unknown: number;
  xpEarned: number;
}

interface LearnStore {
  // Word queue
  words: Word[];
  currentIndex: number;
  loading: boolean;
  loadingMore: boolean;
  waitingForMore: boolean;
  error: string | null;

  // Interaction state machine
  phase: 'know_check' | 'challenge' | 'result' | 'definition';
  challenge: Challenge | null;
  lastResult: 'correct' | 'incorrect' | null;

  // Session
  sessionStats: SessionStats;

  // Actions
  loadWords: (userId: string, skillLevel: number) => Promise<void>;
  loadWordsFromList: (words: string[]) => Promise<void>;
  nextWord: () => void;
  startChallenge: () => void;
  submitAnswer: (answer: string) => boolean; // returns isCorrect
  showDefinition: () => void;
  resetSession: () => void;
  addXP: (amount: number) => void;
}

export const useLearnStore = create<LearnStore>((set, get) => ({
  words: [],
  currentIndex: 0,
  loading: false,
  loadingMore: false,
  waitingForMore: false,
  error: null,
  phase: 'know_check',
  challenge: null,
  lastResult: null,
  sessionStats: { correct: 0, incorrect: 0, unknown: 0, xpEarned: 0 },

  loadWords: async (userId: string, skillLevel: number) => {
    set({ loading: true, error: null, words: [], currentIndex: 0 });
    try {
      const { min, max } = getDifficultyWindow(skillLevel);
      const wordStrings = await getWordsForLevel(userId, min, max, 15);
      await resolveWordQueue(wordStrings, set, get);
    } catch (e) {
      console.error('[learnStore] loadWords failed:', e);
      set({ loading: false, loadingMore: false,
  waitingForMore: false, error: 'Failed to load words. Check your connection.' });
    }
  },

  // Practice a user-authored custom list instead of the adaptive queue.
  loadWordsFromList: async (words: string[]) => {
    set({ loading: true, error: null, words: [], currentIndex: 0 });
    try {
      if (words.length === 0) {
        set({ loading: false, error: 'This list is empty.' });
        return;
      }
      await resolveWordQueue(words, set, get);
    } catch (e) {
      console.error('[learnStore] loadWordsFromList failed:', e);
      set({ loading: false, loadingMore: false,
  waitingForMore: false, error: 'Failed to load words. Check your connection.' });
    }
  },

  nextWord: () => {
    const { words, currentIndex, loadingMore } = get();
    const nextIndex = currentIndex + 1;
    if (nextIndex < words.length) {
      set({ currentIndex: nextIndex, phase: 'know_check', challenge: null, lastResult: null });
    } else if (loadingMore) {
      // Ran out of already-loaded words while more are still streaming in
      // from the background fetch — wait for them instead of silently
      // looping back to word #1, which looked like the app freezing/
      // repeating rather than what was actually happening.
      set({ waitingForMore: true });
    } else {
      // Genuinely out of words — restart the queue.
      set({ currentIndex: 0, phase: 'know_check', challenge: null, lastResult: null, waitingForMore: false });
    }
  },

  startChallenge: () => {
    const { words, currentIndex } = get();
    const word = words[currentIndex];
    if (!word) return;

    const challenge = generateChallenge(word, words);
    if (!challenge) {
      // No challenge possible — show definition instead
      set({ phase: 'definition' });
      return;
    }
    set({ phase: 'challenge', challenge });
  },

  submitAnswer: (answer: string): boolean => {
    const { challenge } = get();
    if (!challenge) return false;

    const isCorrect = answer === challenge.correctAnswer;
    const result: 'correct' | 'incorrect' = isCorrect ? 'correct' : 'incorrect';

    // Stay in 'challenge' phase — the UI shows correct/incorrect feedback
    // inline there (driven by lastResult + selectedOption). Switching phase
    // away from 'challenge' here made the screen go blank on every answer,
    // since the 'result' phase has no UI of its own.
    set(state => ({
      lastResult: result,
      sessionStats: {
        ...state.sessionStats,
        correct: state.sessionStats.correct + (isCorrect ? 1 : 0),
        incorrect: state.sessionStats.incorrect + (isCorrect ? 0 : 1),
      },
    }));

    return isCorrect;
  },

  showDefinition: () => {
    set(state => ({
      phase: 'definition',
      sessionStats: {
        ...state.sessionStats,
        unknown: state.sessionStats.unknown + 1,
      },
    }));
  },

  addXP: (amount: number) => {
    set(state => ({
      sessionStats: {
        ...state.sessionStats,
        xpEarned: state.sessionStats.xpEarned + amount,
      },
    }));
  },

  resetSession: () => {
    set({
      currentIndex: 0,
      phase: 'know_check',
      challenge: null,
      lastResult: null,
      sessionStats: { correct: 0, incorrect: 0, unknown: 0, xpEarned: 0 },
    });
  },
}));
