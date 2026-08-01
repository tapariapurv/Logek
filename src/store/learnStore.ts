// ============================================================
// LOGEK — Learn Tab Zustand Store
// ============================================================

import { create } from 'zustand';
import type { Word, Challenge } from '../types';
import { getWord, getWordsForLevel } from '../services/words';
import { generateChallenge } from '../services/challenges';
import { getDifficultyWindow } from '../services/learning';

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
  error: string | null;

  // Interaction state machine
  phase: 'know_check' | 'challenge' | 'result' | 'definition';
  challenge: Challenge | null;
  lastResult: 'correct' | 'incorrect' | null;

  // Session
  sessionStats: SessionStats;

  // Actions
  loadWords: (userId: string, skillLevel: number) => Promise<void>;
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

      // Load just the first word so the UI unblocks fast, then stream the
      // rest in sequentially in the background — the free dictionary API
      // errors out under concurrent bursts, so one-at-a-time is what's
      // reliable, but the user shouldn't have to wait for all 15 up front.
      let i = 0;
      let first: Word | null = null;
      while (!first && i < wordStrings.length) {
        first = await getWord(wordStrings[i]);
        i++;
      }

      if (!first) {
        set({ loading: false, error: 'Failed to load words. Check your connection.' });
        return;
      }

      set({ words: [first], currentIndex: 0, loading: false, phase: 'know_check', loadingMore: true });

      for (; i < wordStrings.length; i++) {
        const word = await getWord(wordStrings[i]);
        if (word) set(state => ({ words: [...state.words, word] }));
      }
      set({ loadingMore: false });
    } catch (e) {
      set({ loading: false, loadingMore: false, error: 'Failed to load words. Check your connection.' });
    }
  },

  nextWord: () => {
    const { words, currentIndex } = get();
    const nextIndex = currentIndex + 1;
    if (nextIndex < words.length) {
      set({ currentIndex: nextIndex, phase: 'know_check', challenge: null, lastResult: null });
    } else {
      // End of queue — could trigger reload
      set({ currentIndex: 0, phase: 'know_check', challenge: null, lastResult: null });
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

    set(state => ({
      phase: 'result',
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
