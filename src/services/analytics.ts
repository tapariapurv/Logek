// ============================================================
// LOGEK — Analytics Service
// Thin wrapper around Firebase Analytics
// ============================================================

import { analytics as analyticsPromise } from './firebase';
import { logEvent as firebaseLogEvent, type Analytics } from 'firebase/analytics';

let analyticsInstance: Analytics | null = null;

// Resolve analytics instance once
analyticsPromise.then(a => { analyticsInstance = a; });

export function logEvent(eventName: string, params?: Record<string, unknown>) {
  if (!analyticsInstance) return;
  try {
    firebaseLogEvent(analyticsInstance, eventName, params);
  } catch (e) {
    // Analytics failures should never break the app
    console.warn('[Analytics] Failed to log event:', eventName, e);
  }
}

// Predefined events for type safety and discoverability
export const events = {
  // Auth
  signUp: (method: string) => logEvent('sign_up', { method }),
  signIn: (method: string) => logEvent('login', { method }),
  signOut: () => logEvent('sign_out'),

  // Waitlist
  waitlistSubmit: (source: string) => logEvent('waitlist_submit', { source }),
  waitlistError: (reason: string) => logEvent('waitlist_error', { reason }),

  // Learning
  wordShown: (wordId: string, difficulty: number) =>
    logEvent('word_shown', { word_id: wordId, difficulty }),
  wordKnown: (wordId: string) => logEvent('word_known', { word_id: wordId }),
  wordUnknown: (wordId: string) => logEvent('word_unknown', { word_id: wordId }),
  challengeStarted: (type: string, wordId: string) =>
    logEvent('challenge_started', { challenge_type: type, word_id: wordId }),
  challengeCorrect: (wordId: string, xp: number) =>
    logEvent('challenge_correct', { word_id: wordId, xp_earned: xp }),
  challengeIncorrect: (wordId: string) =>
    logEvent('challenge_incorrect', { word_id: wordId }),
  sessionCompleted: (wordsAttempted: number, accuracy: number, xp: number) =>
    logEvent('session_completed', { words_attempted: wordsAttempted, accuracy, xp_earned: xp }),

  // Progress
  levelUp: (newLevel: number) => logEvent('level_up', { new_level: newLevel }),
  streakAchieved: (days: number) => logEvent('streak_achieved', { days }),
  achievementUnlocked: (achievementId: string) =>
    logEvent('achievement_unlocked', { achievement_id: achievementId }),
  wordMastered: (wordId: string) => logEvent('word_mastered', { word_id: wordId }),

  // Navigation
  screenView: (screenName: string) => logEvent('screen_view', { screen_name: screenName }),
};
