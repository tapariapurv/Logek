// ============================================================
// LOGEK — Core TypeScript Types
// ============================================================

// --- User ---
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  createdAt: number;
  lastActiveAt: number;
  // Gamification
  xp: number;
  level: number;
  levelTitle: string;
  // Vocabulary
  vocabularyScore: number; // 0–10 estimated skill level
  vocabularyLevel: VocabularyLevel;
  totalWordsSeen: number;
  totalWordsMastered: number;
  totalWordsKnown: number;
  totalWordsUnknown: number;
  totalWordsWeak: number;
  accuracyRate: number; // 0–100
  // Streaks
  dailyStreak: number;
  weeklyStreak: number;
  longestDailyStreak: number;
  lastStudyDate: string; // 'YYYY-MM-DD'
  // Settings
  dailyGoal: number; // words per day
  notifications: boolean;
  // Gamification: currency, powerups, cosmetics
  coins: number;
  powerups: { streakFreeze: number; immunity: number; doubleXp: number; skip: number };
  unlockedThemes: string[];
  activeTheme: string;
  unlockedPacks: string[];
}

// ---- Shop / rewards ----
export type ThemeId = 'midnight' | 'forest' | 'sunset' | 'ocean' | 'royal' | 'crimson' | 'gold';

export interface ThemeDef {
  id: ThemeId;
  name: string;
  cost: number;
  colors: { accent: string; accentDark: string };
}

export type PowerupId = 'streakFreeze' | 'immunity' | 'doubleXp' | 'skip';

export interface PowerupDef {
  id: PowerupId;
  name: string;
  emoji: string;
  cost: number;
  description: string;
}

// ---- Vocabulary packs — curated word lists purchasable with coins. Unlike
// cosmetics, these are real content: a new set of words to actually learn. ----
export interface WordPackDef {
  id: string;
  name: string;
  emoji: string;
  cost: number;
  description: string;
  words: string[];
}

export type VocabularyLevel =
  | 'beginner'
  | 'elementary'
  | 'intermediate'
  | 'upper-intermediate'
  | 'advanced'
  | 'expert'
  | 'master';

// --- Word ---
export interface Word {
  id: string; // normalized word
  word: string;
  phonetic?: string | null;
  pronunciation?: string;
  partOfSpeech: string;
  definitions: Definition[];
  synonyms: string[];
  antonyms: string[];
  examples: string[];
  etymology?: string;
  // Difficulty metadata
  difficulty: WordDifficulty;
  // API metadata
  apiSource: 'dictionary-api' | 'manual' | 'fallback';
  fetchedAt: number;
}

export interface Definition {
  partOfSpeech: string;
  definition: string;
  example?: string;
  synonyms?: string[];
  antonyms?: string[];
}

export interface WordDifficulty {
  score: number; // 0–10
  category: DifficultyCategory;
  gradeLevel: number; // 1–16 (grade)
  frequency?: number; // corpus frequency rank
  evaluatedAt?: number;
}

export type DifficultyCategory =
  | 'beginner'     // 0–2
  | 'elementary'   // 2–4
  | 'intermediate' // 4–6
  | 'advanced'     // 6–8
  | 'expert';      // 8–10

// --- User Word Progress ---
export interface UserWordProgress {
  wordId: string;
  word: string;
  status: WordStatus;
  // SRS fields (SM-2)
  easeFactor: number;      // default 2.5
  interval: number;        // days until next review
  repetitions: number;     // successful repetition count
  lastReviewedAt: number | null;
  nextReviewAt: number | null;
  dueForReview: boolean;
  // Performance
  masteryScore: number;    // 0–100
  correctCount: number;
  incorrectCount: number;
  seenCount: number;
  lastResult: 'correct' | 'incorrect' | 'unknown' | null;
  addedAt: number;
  updatedAt: number;
}

export type WordStatus = 'unknown' | 'weak' | 'known' | 'mastered';

// --- Review ---
export interface ReviewItem {
  wordId: string;
  word: string;
  dueAt: number;
  interval: number;
  easeFactor: number;
  repetitions: number;
}

// --- MCQ Challenge ---
export interface Challenge {
  type: 'definition' | 'synonym' | 'antonym';
  word: Word;
  question: string;
  correctAnswer: string;
  distractors: string[];
  options: string[]; // shuffled [correct + distractors]
}

// --- Learning Session ---
export interface LearningSession {
  sessionId: string;
  userId: string;
  startedAt: number;
  endedAt?: number;
  wordsAttempted: number;
  wordsCorrect: number;
  wordsIncorrect: number;
  wordsUnknown: number;
  xpEarned: number;
  pointsEarned: number;
  // Adaptive metrics
  startingSkillLevel: number;
  endingSkillLevel: number;
}

// --- Achievement ---
export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  condition: AchievementCondition;
  earnedAt?: number;
}

export interface AchievementCondition {
  type: 'words_mastered' | 'streak_days' | 'words_seen' | 'accuracy' | 'level' | 'xp';
  threshold: number;
}

// --- Waitlist ---
export interface WaitlistEntry {
  id?: string;
  email: string;
  timestamp: number;
  source: string;
  status: 'pending' | 'notified' | 'converted';
  name?: string;
}

// --- API Response Types ---
export interface DictionaryAPIResponse {
  word: string;
  phonetic?: string;
  phonetics: {
    text?: string;
    audio?: string;
  }[];
  meanings: {
    partOfSpeech: string;
    definitions: {
      definition: string;
      example?: string;
      synonyms?: string[];
      antonyms?: string[];
    }[];
    synonyms: string[];
    antonyms: string[];
  }[];
  license?: { name: string; url: string };
  sourceUrls?: string[];
}

// --- Store Types ---
export interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  initialized: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

export interface LearnState {
  currentWords: Word[];
  currentIndex: number;
  currentChallenge: Challenge | null;
  showChallenge: boolean;
  showDefinition: boolean;
  sessionStats: {
    correct: number;
    incorrect: number;
    unknown: number;
    xpEarned: number;
  };
  loading: boolean;
  loadWords: (userId: string, skillLevel: number) => Promise<void>;
  nextWord: () => void;
  setChallenge: (challenge: Challenge | null) => void;
  recordResult: (result: 'correct' | 'incorrect' | 'unknown') => void;
}

export interface AdaptiveState {
  skillLevel: number;         // 0–10
  confidenceInterval: number; // uncertainty
  recentPerformance: number[]; // last N results (1=correct, 0=wrong)
  updateSkill: (result: 'correct' | 'incorrect' | 'unknown', wordDifficulty: number) => void;
  getDifficultyWindow: () => { min: number; max: number };
}

// --- Custom word lists ---
export interface WordList {
  id: string;
  uid: string;
  name: string;
  words: string[];
  createdAt: number;
}
