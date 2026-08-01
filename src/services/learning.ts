// ============================================================
// LOGEK — Adaptive Learning Engine
// Bayesian skill estimation with Elo-inspired updates.
// Continuously converges on true vocabulary level (0–10).
// ============================================================

import { doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { UserProfile } from '../types';

// ---- Constants ----
const LEARNING_RATE = 0.15;          // how fast skill adjusts
const CONFIDENCE_DECAY = 0.95;       // confidence in estimate decays over time
const MIN_SKILL = 0.5;
const MAX_SKILL = 10.0;
const DIFFICULTY_WINDOW = 1.8;       // ± range around skill level

// XP rewards
const XP_CORRECT_BASE = 10;
const XP_BONUS_HARD = 5;             // bonus for correctly answering above-level words
const XP_STREAK_MULTIPLIER = 0.1;    // +10% per streak day (capped at 2x)
const POINTS_CORRECT = 100;
const POINTS_INCORRECT = -25;

// Level thresholds (cumulative XP)
const LEVEL_XP_THRESHOLDS = [
  0, 100, 250, 500, 900, 1500, 2500, 4000, 6000, 9000, 13000,
  18000, 25000, 35000, 50000, 70000, 100000,
];

const LEVEL_TITLES = [
  'Novice', 'Learner', 'Apprentice', 'Student', 'Scholar',
  'Bookworm', 'Linguist', 'Wordsmith', 'Lexicologist', 'Philologist',
  'Savant', 'Maven', 'Virtuoso', 'Luminary', 'Master', 'Grand Master', 'Legend',
];

// ---- Skill update ----
export function updateSkillLevel(
  currentSkill: number,
  result: 'correct' | 'incorrect' | 'unknown',
  wordDifficulty: number
): number {
  // Expected probability of success using logistic model
  const delta = currentSkill - wordDifficulty;
  const expected = 1 / (1 + Math.exp(-delta));

  let actual: number;
  switch (result) {
    case 'correct':   actual = 1.0; break;
    case 'incorrect': actual = 0.0; break;
    case 'unknown':   actual = 0.2; break; // soft signal — word encountered
  }

  const adjustment = LEARNING_RATE * (actual - expected);
  const newSkill = currentSkill + adjustment;
  return Math.max(MIN_SKILL, Math.min(MAX_SKILL, newSkill));
}

// ---- Difficulty window for word selection ----
export function getDifficultyWindow(skillLevel: number): { min: number; max: number } {
  return {
    min: Math.max(0, skillLevel - DIFFICULTY_WINDOW),
    max: Math.min(10, skillLevel + DIFFICULTY_WINDOW),
  };
}

// ---- XP calculation ----
export function calculateXP(
  result: 'correct' | 'incorrect',
  wordDifficulty: number,
  skillLevel: number,
  dailyStreak: number
): number {
  if (result !== 'correct') return 0;

  let xp = XP_CORRECT_BASE;

  // Bonus for answering hard words
  if (wordDifficulty > skillLevel + 0.5) {
    xp += XP_BONUS_HARD;
  }

  // Streak multiplier (capped at 2x)
  const streakMultiplier = Math.min(2.0, 1 + dailyStreak * XP_STREAK_MULTIPLIER);
  xp = Math.round(xp * streakMultiplier);

  return xp;
}

// ---- Points calculation ----
export function calculatePoints(result: 'correct' | 'incorrect'): number {
  return result === 'correct' ? POINTS_CORRECT : POINTS_INCORRECT;
}

// ---- Level from XP ----
export function getLevelFromXP(xp: number): { level: number; title: string; progress: number; xpToNext: number } {
  let level = 1;
  for (let i = LEVEL_XP_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_XP_THRESHOLDS[i]) {
      level = i + 1;
      break;
    }
  }

  const currentThreshold = LEVEL_XP_THRESHOLDS[level - 1] ?? 0;
  const nextThreshold = LEVEL_XP_THRESHOLDS[level] ?? LEVEL_XP_THRESHOLDS[LEVEL_XP_THRESHOLDS.length - 1];
  const progress = nextThreshold > currentThreshold
    ? ((xp - currentThreshold) / (nextThreshold - currentThreshold)) * 100
    : 100;

  return {
    level: Math.min(level, LEVEL_TITLES.length),
    title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)],
    progress: Math.min(100, Math.max(0, progress)),
    xpToNext: Math.max(0, nextThreshold - xp),
  };
}

// ---- Accuracy rate ----
export function calculateAccuracy(correct: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((correct / total) * 100);
}

// ---- Apply result to user profile in Firestore ----
export async function applyResultToProfile(
  profile: UserProfile,
  result: 'correct' | 'incorrect' | 'unknown',
  wordDifficulty: number
): Promise<Partial<UserProfile>> {
  const newSkill = updateSkillLevel(profile.vocabularyScore, result, wordDifficulty);
  const xpEarned = calculateXP(
    result === 'correct' ? 'correct' : 'incorrect',
    wordDifficulty,
    profile.vocabularyScore,
    profile.dailyStreak
  );
  const newXP = profile.xp + xpEarned;
  const levelInfo = getLevelFromXP(newXP);

  const totalAttempts =
    profile.totalWordsKnown + profile.totalWordsWeak + profile.totalWordsUnknown;
  const newCorrect = profile.totalWordsKnown + (result === 'correct' ? 1 : 0);
  const newTotal = totalAttempts + (result !== 'unknown' ? 1 : 0);

  const updates: Partial<UserProfile> = {
    vocabularyScore: newSkill,
    xp: newXP,
    level: levelInfo.level,
    levelTitle: levelInfo.title,
    totalWordsSeen: profile.totalWordsSeen + 1,
    totalWordsKnown: result === 'correct'
      ? profile.totalWordsKnown + 1
      : profile.totalWordsKnown,
    totalWordsWeak: result === 'incorrect'
      ? profile.totalWordsWeak + 1
      : profile.totalWordsWeak,
    totalWordsUnknown: result === 'unknown'
      ? profile.totalWordsUnknown + 1
      : profile.totalWordsUnknown,
    accuracyRate: calculateAccuracy(newCorrect, newTotal),
    lastActiveAt: Date.now(),
  };

  // Coins: 1 per correct answer, +10 bonus on leveling up.
  const leveledUp = levelInfo.level > profile.level;
  const coinsEarned = (result === 'correct' ? 1 : 0) + (leveledUp ? 10 : 0);
  if (coinsEarned > 0) updates.coins = profile.coins + coinsEarned;

  await updateDoc(doc(db, 'users', profile.uid), updates);
  return updates;
}

export { LEVEL_XP_THRESHOLDS, LEVEL_TITLES, XP_CORRECT_BASE };
