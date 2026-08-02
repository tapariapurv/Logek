// ============================================================
// LOGEK — Progress Screen
// Shows XP, level, streaks, accuracy, vocab score, history.
// ============================================================

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/authStore';
import { getEarnedAchievements, ACHIEVEMENTS } from '../services/achievements';
import { getLevelFromXP } from '../services/learning';
import { getVocabLevel } from '../services/auth';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { formatNumber, formatStreak } from '../utils/format';
import type { Achievement } from '../types';

export function ProgressScreen() {
  const { user } = useAuthStore();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loadingAchievements, setLoadingAchievements] = useState(true);

  useEffect(() => {
    if (!user) return;
    getEarnedAchievements(user.uid)
      .then(setAchievements)
      .finally(() => setLoadingAchievements(false));
  }, [user?.uid]);

  if (!user) return null;

  const levelInfo = getLevelFromXP(user.xp);
  const vocabInfo = getVocabLevel(user.vocabularyScore);
  const totalAttempts = user.totalWordsKnown + user.totalWordsWeak;

  const statsGrid = [
    { label: 'Words Seen', value: formatNumber(user.totalWordsSeen), icon: '👁️' },
    { label: 'Mastered', value: formatNumber(user.totalWordsMastered), icon: '⭐' },
    { label: 'Accuracy', value: `${user.accuracyRate}%`, icon: '🎯' },
    { label: 'Daily Streak', value: formatStreak(user.dailyStreak), icon: '🔥' },
  ];

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar">
      <div className="px-4 pt-6 pb-8 space-y-4">
        {/* Header */}
        <div className="mb-2">
          <h1 className="text-2xl font-black text-text-primary">Progress</h1>
          <p className="text-text-secondary text-sm mt-0.5">Your learning journey</p>
        </div>

        {/* Level card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card card-glow-accent relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-accent/10 to-accent-teal/5 pointer-events-none" />
          <div className="relative">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-xs text-text-muted uppercase tracking-wider mb-1">Current Level</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-black text-gradient">Lv.{user.level}</span>
                  <span className="text-text-secondary font-semibold">{user.levelTitle}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-text-muted mb-1">Total XP</p>
                <p className="text-xl font-bold text-xp">⚡ {formatNumber(user.xp)}</p>
              </div>
            </div>
            <ProgressBar
              value={levelInfo.progress}
              color="accent"
              size="md"
              animated
            />
            <p className="text-xs text-text-muted mt-2">{formatNumber(levelInfo.xpToNext)} XP to next level</p>
          </div>
        </motion.div>

        {/* Vocabulary Score */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="card"
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-xs text-text-muted uppercase tracking-wider mb-1">Vocabulary Level</p>
              <p className="text-xl font-bold text-text-primary">{vocabInfo.title}</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-black text-text-primary">{user.vocabularyScore.toFixed(1)}</p>
              <p className="text-xs text-text-muted">/ 10.0</p>
            </div>
          </div>
          <ProgressBar value={user.vocabularyScore * 10} color="teal" animated />
          <div className="flex justify-between text-xs text-text-muted mt-2">
            <span>Beginner</span>
            <span>Master</span>
          </div>
        </motion.div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3">
          {statsGrid.map(({ label, value, icon }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 + i * 0.04 }}
              className="card"
            >
              <p className="text-2xl mb-2">{icon}</p>
              <p className="text-xl font-bold text-text-primary">{value}</p>
              <p className="text-xs text-text-secondary mt-0.5">{label}</p>
            </motion.div>
          ))}
        </div>

        {/* Streak card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="card"
        >
          <p className="text-xs text-text-muted uppercase tracking-wider mb-3">Streaks</p>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-3xl font-black text-streak">{user.dailyStreak}</p>
              <p className="text-xs text-text-secondary mt-1">Daily streak</p>
            </div>
            <div>
              <p className="text-3xl font-black text-text-secondary">{user.weeklyStreak}</p>
              <p className="text-xs text-text-secondary mt-1">Weekly streak</p>
            </div>
            <div>
              <p className="text-3xl font-black text-text-secondary">{user.longestDailyStreak}</p>
              <p className="text-xs text-text-secondary mt-1">Best streak</p>
            </div>
          </div>
        </motion.div>

        {/* Word breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="card"
        >
          <p className="text-xs text-text-muted uppercase tracking-wider mb-4">Word Breakdown</p>
          <div className="space-y-3">
            {[
              { label: 'Mastered', count: user.totalWordsMastered, color: 'success' as const, total: user.totalWordsSeen },
              { label: 'Known', count: user.totalWordsKnown, color: 'teal' as const, total: user.totalWordsSeen },
              { label: 'Weak', count: user.totalWordsWeak, color: 'warning' as const, total: user.totalWordsSeen },
              { label: 'Unknown', count: user.totalWordsUnknown, color: 'error' as const, total: user.totalWordsSeen },
            ].map(({ label, count, color, total }) => (
              <div key={label}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-text-secondary">{label}</span>
                  <span className="font-semibold text-text-primary">{count}</span>
                </div>
                <ProgressBar
                  value={total > 0 ? (count / total) * 100 : 0}
                  color={color}
                  size="sm"
                  animated
                />
              </div>
            ))}
          </div>
        </motion.div>

        {/* Achievements */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card"
        >
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs text-text-muted uppercase tracking-wider">Achievements</p>
            <Badge variant="accent">{achievements.length} / {ACHIEVEMENTS.length} earned</Badge>
          </div>

          {loadingAchievements ? (
            <div className="grid grid-cols-4 gap-3">
              {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-3">
              {ACHIEVEMENTS.map(a => {
                const earned = achievements.find(e => e.id === a.id);
                return (
                  <motion.div
                    key={a.id}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl p-3 ${earned ? 'bg-accent/10 border border-accent/20' : 'bg-bg-elevated'}`}
                    title={`${a.title}: ${a.description}`}
                  >
                    <span className={`text-2xl ${earned ? '' : 'grayscale opacity-30'}`}>{a.icon}</span>
                    <span className={`text-2xs text-center leading-tight line-clamp-2 ${earned ? 'text-text-primary font-medium' : 'text-text-muted'}`}>
                      {a.title}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
