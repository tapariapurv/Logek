// ============================================================
// LOGEK — Achievement System
// ============================================================

import { doc, getDoc, setDoc, collection, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import type { Achievement, UserProfile } from '../types';
import { events } from './analytics';

// ---- Achievement definitions ----
export const ACHIEVEMENTS: Achievement[] = [
  // Words
  {
    id: 'first_word',
    title: 'First Steps',
    description: 'Learned your first word',
    icon: '🌱',
    xpReward: 25,
    condition: { type: 'words_seen', threshold: 1 },
  },
  {
    id: 'ten_words',
    title: 'Getting Started',
    description: 'Learned 10 words',
    icon: '📚',
    xpReward: 50,
    condition: { type: 'words_seen', threshold: 10 },
  },
  {
    id: 'fifty_words',
    title: 'Word Collector',
    description: 'Encountered 50 words',
    icon: '📖',
    xpReward: 100,
    condition: { type: 'words_seen', threshold: 50 },
  },
  {
    id: 'hundred_words',
    title: 'Centurion',
    description: 'Encountered 100 words',
    icon: '💯',
    xpReward: 200,
    condition: { type: 'words_seen', threshold: 100 },
  },
  {
    id: 'five_hundred_words',
    title: 'Lexical Explorer',
    description: 'Encountered 500 words',
    icon: '🗺️',
    xpReward: 500,
    condition: { type: 'words_seen', threshold: 500 },
  },
  // Mastery
  {
    id: 'first_mastered',
    title: 'First Mastery',
    description: 'Mastered your first word',
    icon: '⭐',
    xpReward: 30,
    condition: { type: 'words_mastered', threshold: 1 },
  },
  {
    id: 'ten_mastered',
    title: 'Growing Lexicon',
    description: 'Mastered 10 words',
    icon: '🌟',
    xpReward: 100,
    condition: { type: 'words_mastered', threshold: 10 },
  },
  {
    id: 'fifty_mastered',
    title: 'Word Master',
    description: 'Mastered 50 words',
    icon: '🏆',
    xpReward: 300,
    condition: { type: 'words_mastered', threshold: 50 },
  },
  {
    id: 'hundred_mastered',
    title: 'Vocabulary Champion',
    description: 'Mastered 100 words',
    icon: '👑',
    xpReward: 750,
    condition: { type: 'words_mastered', threshold: 100 },
  },
  // Streaks
  {
    id: 'streak_3',
    title: 'Habit Forming',
    description: '3-day learning streak',
    icon: '🔥',
    xpReward: 50,
    condition: { type: 'streak_days', threshold: 3 },
  },
  {
    id: 'streak_7',
    title: 'Week Warrior',
    description: '7-day learning streak',
    icon: '🔥',
    xpReward: 150,
    condition: { type: 'streak_days', threshold: 7 },
  },
  {
    id: 'streak_30',
    title: 'Monthly Master',
    description: '30-day learning streak',
    icon: '🔥',
    xpReward: 500,
    condition: { type: 'streak_days', threshold: 30 },
  },
  {
    id: 'streak_100',
    title: 'Centurion Streaker',
    description: '100-day learning streak',
    icon: '⚡',
    xpReward: 2000,
    condition: { type: 'streak_days', threshold: 100 },
  },
  // Accuracy
  {
    id: 'accuracy_80',
    title: 'Sharp Mind',
    description: 'Achieve 80% accuracy overall',
    icon: '🎯',
    xpReward: 200,
    condition: { type: 'accuracy', threshold: 80 },
  },
  {
    id: 'accuracy_95',
    title: 'Perfect Scholar',
    description: 'Achieve 95% accuracy overall',
    icon: '💎',
    xpReward: 500,
    condition: { type: 'accuracy', threshold: 95 },
  },
  // Levels
  {
    id: 'level_5',
    title: 'Rising Star',
    description: 'Reached level 5',
    icon: '⬆️',
    xpReward: 100,
    condition: { type: 'level', threshold: 5 },
  },
  {
    id: 'level_10',
    title: 'Veteran Learner',
    description: 'Reached level 10',
    icon: '🚀',
    xpReward: 300,
    condition: { type: 'level', threshold: 10 },
  },
];

// ---- Check and award achievements ----
export async function checkAchievements(
  userId: string,
  profile: UserProfile
): Promise<Achievement[]> {
  const earnedRef = collection(db, `achievements/${userId}/earned`);
  const earnedSnap = await getDocs(earnedRef);
  const alreadyEarned = new Set(earnedSnap.docs.map(d => d.id));

  const newlyEarned: Achievement[] = [];

  for (const achievement of ACHIEVEMENTS) {
    if (alreadyEarned.has(achievement.id)) continue;

    const { type, threshold } = achievement.condition;
    let met = false;

    switch (type) {
      case 'words_seen':     met = profile.totalWordsSeen >= threshold; break;
      case 'words_mastered': met = profile.totalWordsMastered >= threshold; break;
      case 'streak_days':    met = profile.dailyStreak >= threshold; break;
      case 'accuracy':       met = profile.accuracyRate >= threshold; break;
      case 'level':          met = profile.level >= threshold; break;
      case 'xp':             met = profile.xp >= threshold; break;
    }

    if (met) {
      const earned = { ...achievement, earnedAt: Date.now() };
      await setDoc(doc(earnedRef, achievement.id), earned);
      newlyEarned.push(earned);
      events.achievementUnlocked(achievement.id);
    }
  }

  return newlyEarned;
}

// ---- Get all earned achievements for user ----
export async function getEarnedAchievements(userId: string): Promise<Achievement[]> {
  const snap = await getDocs(collection(db, `achievements/${userId}/earned`));
  return snap.docs.map(d => d.data() as Achievement);
}
