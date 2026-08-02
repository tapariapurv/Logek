// ============================================================
// LOGEK — Profile Screen
// User info, settings, sign out, account deletion.
// ============================================================

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { getVocabLevel, updateUserProfile } from '../services/auth';
import { THEMES, POWERUPS, purchaseTheme, setActiveTheme, purchasePowerup } from '../services/rewards';
import { formatNumber, formatDate } from '../utils/format';
import toast from 'react-hot-toast';
import type { ThemeId, PowerupId } from '../types';

const DAILY_GOAL_PRESETS = [5, 10, 15, 20, 30];

export function ProfileScreen() {
  const { user, signOut, deleteAccount, updateUser } = useAuthStore();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  if (!user) return null;

  const vocabInfo = getVocabLevel(user.vocabularyScore);

  const cycleDailyGoal = () => {
    const idx = DAILY_GOAL_PRESETS.indexOf(user.dailyGoal);
    const next = DAILY_GOAL_PRESETS[(idx + 1) % DAILY_GOAL_PRESETS.length];
    updateUser({ dailyGoal: next });
    updateUserProfile(user.uid, { dailyGoal: next }).catch(() =>
      toast.error('Could not save daily goal.')
    );
  };

  const toggleNotifications = () => {
    const next = !user.notifications;
    updateUser({ notifications: next });
    updateUserProfile(user.uid, { notifications: next }).catch(() =>
      toast.error('Could not save notification setting.')
    );
  };

  const handleThemeTap = async (themeId: ThemeId) => {
    if (!user) return;
    try {
      if (user.unlockedThemes.includes(themeId)) {
        const updates = await setActiveTheme(user, themeId);
        updateUser(updates);
      } else {
        const updates = await purchaseTheme(user, themeId);
        updateUser(updates);
        toast.success('Theme unlocked!');
      }
    } catch (e) {
      toast.error((e as Error).message ?? 'Could not update theme.');
    }
  };

  const handleBuyPowerup = async (powerupId: PowerupId) => {
    if (!user) return;
    try {
      const updates = await purchasePowerup(user, powerupId);
      updateUser(updates);
      toast.success('Purchased!');
    } catch (e) {
      toast.error((e as Error).message ?? 'Could not purchase.');
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } catch {
      toast.error('Sign-out failed. Please try again.');
      setSigningOut(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await deleteAccount();
      toast.success('Account deleted.');
    } catch {
      toast.error('Failed to delete account. Please try again.');
      setDeletingAccount(false);
      setShowDeleteConfirm(false);
    }
  };

  const MENU_SECTIONS = [
    {
      title: 'Learning',
      items: [
        { icon: '🎯', label: 'Daily Goal', value: `${user.dailyGoal} words/day`, action: cycleDailyGoal },
        { icon: '🔔', label: 'Notifications', value: user.notifications ? 'On' : 'Off', action: toggleNotifications },
      ],
    },
    {
      title: 'Account',
      items: [
        { icon: '📅', label: 'Member Since', value: formatDate(user.createdAt), action: null },
        { icon: '📊', label: 'Total XP', value: `⚡ ${formatNumber(user.xp)}`, action: null },
        { icon: '📖', label: 'Words Seen', value: formatNumber(user.totalWordsSeen), action: null },
      ],
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar">
      <div className="px-4 pt-6 pb-8 space-y-5">
        {/* User card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-accent/8 to-transparent pointer-events-none" />
          <div className="relative flex items-center gap-4">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                className="w-16 h-16 rounded-full border-2 border-accent/30"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-accent/20 border-2 border-accent/30 flex items-center justify-center">
                <span className="text-2xl font-bold text-accent">
                  {user.displayName.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold text-text-primary truncate">{user.displayName}</h2>
              <p className="text-text-secondary text-sm truncate">{user.email}</p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <Badge variant="accent">Lv.{user.level} {user.levelTitle}</Badge>
                <Badge variant="teal">{vocabInfo.title}</Badge>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Quick stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="grid grid-cols-3 gap-3"
        >
          {[
            { label: 'Streak', value: `${user.dailyStreak}🔥` },
            { label: 'Mastered', value: formatNumber(user.totalWordsMastered) },
            { label: 'Accuracy', value: `${user.accuracyRate}%` },
          ].map(({ label, value }) => (
            <div key={label} className="card text-center py-4">
              <p className="text-lg font-bold text-text-primary">{value}</p>
              <p className="text-xs text-text-secondary mt-0.5">{label}</p>
            </div>
          ))}
        </motion.div>

        {/* Coins & Powerups */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          className="card"
        >
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-text-muted uppercase tracking-wider">Rewards</p>
            <Badge variant="accent">🪙 {formatNumber(user.coins)}</Badge>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {POWERUPS.map(p => (
              <div key={p.id} className="rounded-2xl border border-white/8 p-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-lg">{p.emoji}</span>
                  <span className="text-xs font-semibold text-text-primary">×{user.powerups[p.id]}</span>
                </div>
                <p className="text-xs text-text-secondary leading-snug">{p.description}</p>
                <button
                  onClick={() => handleBuyPowerup(p.id)}
                  disabled={user.coins < p.cost}
                  className="mt-1 text-xs font-semibold py-1.5 rounded-lg bg-accent/15 text-accent disabled:opacity-40 disabled:cursor-not-allowed active:opacity-70"
                >
                  Buy · 🪙{p.cost}
                </button>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Themes */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.07 }}
          className="card"
        >
          <p className="text-xs text-text-muted uppercase tracking-wider mb-3">Themes</p>
          <div className="grid grid-cols-5 gap-2">
            {THEMES.map(theme => {
              const unlocked = user.unlockedThemes.includes(theme.id);
              const active = user.activeTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  onClick={() => handleThemeTap(theme.id)}
                  className={`relative flex flex-col items-center gap-1 py-2 rounded-xl border transition-colors ${
                    active ? 'border-accent' : 'border-white/8'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full"
                    style={{ background: theme.colors.accent, opacity: unlocked ? 1 : 0.35 }}
                  />
                  <span className="text-[10px] text-text-secondary">{unlocked ? theme.name : `🪙${theme.cost}`}</span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Settings sections */}
        {MENU_SECTIONS.map((section, si) => (
          <motion.div
            key={section.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 + si * 0.04 }}
            className="card"
          >
            <p className="text-xs text-text-muted uppercase tracking-wider mb-3">{section.title}</p>
            <div className="space-y-1">
              {section.items.map(item => (
                <div
                  key={item.label}
                  role={item.action ? 'button' : undefined}
                  tabIndex={item.action ? 0 : undefined}
                  onClick={item.action ?? undefined}
                  className={`flex items-center justify-between py-2.5 border-b border-white/5 last:border-0 ${
                    item.action ? 'cursor-pointer active:opacity-60' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span>{item.icon}</span>
                    <span className="text-text-primary text-sm">{item.label}</span>
                  </div>
                  <span className="text-text-secondary text-sm">{item.value}</span>
                </div>
              ))}
            </div>
          </motion.div>
        ))}

        {/* Sign out */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16 }}
        >
          <Button
            variant="secondary"
            fullWidth
            size="lg"
            loading={signingOut}
            onClick={handleSignOut}
          >
            Sign Out
          </Button>
        </motion.div>

        {/* Danger zone */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="card border border-error/10"
        >
          <p className="text-xs text-text-muted uppercase tracking-wider mb-3">Danger Zone</p>
          <p className="text-text-secondary text-xs mb-4 leading-relaxed">
            Deleting your account is permanent. All your progress, streaks, and word history will be lost forever.
          </p>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setShowDeleteConfirm(true)}
          >
            Delete Account
          </Button>
        </motion.div>

        {/* App version */}
        <p className="text-center text-text-muted text-xs">Logek v0.1.0</p>
      </div>

      {/* Delete confirmation modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
              onClick={() => !deletingAccount && setShowDeleteConfirm(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="fixed inset-x-4 bottom-8 z-50 glass-elevated rounded-3xl p-6"
            >
              <h3 className="text-text-primary font-bold text-lg mb-2">Delete Account?</h3>
              <p className="text-text-secondary text-sm mb-6 leading-relaxed">
                This action cannot be undone. All your data will be permanently deleted.
              </p>
              <div className="flex gap-3">
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deletingAccount}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  fullWidth
                  loading={deletingAccount}
                  onClick={handleDeleteAccount}
                >
                  Delete
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
