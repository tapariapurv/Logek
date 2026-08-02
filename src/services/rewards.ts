// ============================================================
// LOGEK — Rewards Service
// Shop catalog (themes, powerups) + purchase logic.
// ============================================================

import { doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { PowerupDef, PowerupId, ThemeDef, ThemeId, UserProfile, WordPackDef } from '../types';
import { WORD_PACKS } from '../data/wordPacks';

export const THEMES: ThemeDef[] = [
  { id: 'midnight', name: 'Midnight', cost: 0, colors: { accent: '#c4f042', accentDark: '#8fb62f' } },
  { id: 'forest', name: 'Forest', cost: 60, colors: { accent: '#4ade80', accentDark: '#15803d' } },
  { id: 'sunset', name: 'Sunset', cost: 60, colors: { accent: '#fb923c', accentDark: '#c2410c' } },
  { id: 'ocean', name: 'Ocean', cost: 80, colors: { accent: '#38bdf8', accentDark: '#0369a1' } },
  { id: 'royal', name: 'Royal', cost: 100, colors: { accent: '#c084fc', accentDark: '#7e22ce' } },
  { id: 'crimson', name: 'Crimson', cost: 100, colors: { accent: '#fb7185', accentDark: '#be123c' } },
  { id: 'gold', name: 'Gold', cost: 120, colors: { accent: '#facc15', accentDark: '#a16207' } },
];

export const POWERUPS: PowerupDef[] = [
  { id: 'streakFreeze', name: 'Streak Freeze', emoji: '🧊', cost: 30, description: 'Protects your streak if you miss a day.' },
  { id: 'immunity', name: 'Immunity', emoji: '🛡️', cost: 25, description: 'Cancels the penalty of your next wrong answer.' },
  { id: 'doubleXp', name: 'Double XP', emoji: '⚡', cost: 40, description: 'Doubles XP earned for your next 10 words.' },
  { id: 'skip', name: 'Skip', emoji: '⏭️', cost: 15, description: 'Skip a word with no penalty to your accuracy.' },
];

export { WORD_PACKS };

export function applyThemeToDocument(themeId: string): void {
  const theme = THEMES.find(t => t.id === themeId) ?? THEMES[0];
  const root = document.documentElement.style;
  root.setProperty('--color-accent', theme.colors.accent);
  root.setProperty('--color-accent-hover', theme.colors.accentDark);
  root.setProperty('--color-accent-dim', `color-mix(in srgb, ${theme.colors.accent} 15%, transparent)`);
  root.setProperty('--color-accent-muted', `color-mix(in srgb, ${theme.colors.accent} 6%, transparent)`);
  // A gradient (not just a flat swap) so each theme reads as a distinct
  // identity on primary buttons and glows, not just a different accent dot.
  root.setProperty('--color-accent-gradient', `linear-gradient(135deg, ${theme.colors.accent}, ${theme.colors.accentDark})`);
  document.documentElement.setAttribute('data-theme', theme.id);
}

export async function purchaseTheme(profile: UserProfile, themeId: ThemeId): Promise<Partial<UserProfile>> {
  const theme = THEMES.find(t => t.id === themeId);
  if (!theme) throw new Error('Unknown theme');
  if (profile.unlockedThemes.includes(themeId)) throw new Error('Theme already unlocked');
  if (profile.coins < theme.cost) throw new Error('Not enough coins');

  const updates: Partial<UserProfile> = {
    coins: profile.coins - theme.cost,
    unlockedThemes: [...profile.unlockedThemes, themeId],
  };
  await updateDoc(doc(db, 'users', profile.uid), updates);
  return updates;
}

export async function setActiveTheme(profile: UserProfile, themeId: ThemeId): Promise<Partial<UserProfile>> {
  if (!profile.unlockedThemes.includes(themeId)) throw new Error('Theme not unlocked');
  const updates: Partial<UserProfile> = { activeTheme: themeId };
  await updateDoc(doc(db, 'users', profile.uid), updates);
  applyThemeToDocument(themeId);
  return updates;
}

export async function purchasePowerup(profile: UserProfile, powerupId: PowerupId): Promise<Partial<UserProfile>> {
  const def = POWERUPS.find(p => p.id === powerupId);
  if (!def) throw new Error('Unknown powerup');
  if (profile.coins < def.cost) throw new Error('Not enough coins');

  const updates: Partial<UserProfile> = {
    coins: profile.coins - def.cost,
    powerups: { ...profile.powerups, [powerupId]: profile.powerups[powerupId] + 1 },
  };
  await updateDoc(doc(db, 'users', profile.uid), updates);
  return updates;
}

// Consume one immunity charge — used by LearnScreen to cancel a wrong-answer penalty.
export async function consumeImmunity(profile: UserProfile): Promise<Partial<UserProfile>> {
  const updates: Partial<UserProfile> = {
    powerups: { ...profile.powerups, immunity: Math.max(0, profile.powerups.immunity - 1) },
  };
  await updateDoc(doc(db, 'users', profile.uid), updates);
  return updates;
}

// Consume one double-XP charge — used by LearnScreen after a correct
// answer while the powerup is active.
export async function consumeDoubleXp(profile: UserProfile): Promise<Partial<UserProfile>> {
  const updates: Partial<UserProfile> = {
    powerups: { ...profile.powerups, doubleXp: Math.max(0, profile.powerups.doubleXp - 1) },
  };
  await updateDoc(doc(db, 'users', profile.uid), updates);
  return updates;
}

// Consume one skip charge — used by LearnScreen to move to the next word
// with no accuracy penalty.
export async function consumeSkip(profile: UserProfile): Promise<Partial<UserProfile>> {
  const updates: Partial<UserProfile> = {
    powerups: { ...profile.powerups, skip: Math.max(0, profile.powerups.skip - 1) },
  };
  await updateDoc(doc(db, 'users', profile.uid), updates);
  return updates;
}

// Vocabulary packs — real content, not cosmetics. Buying one permanently
// unlocks a curated word list the user can practice like a custom list.
export async function purchasePack(profile: UserProfile, packId: string): Promise<Partial<UserProfile>> {
  const pack = WORD_PACKS.find(p => p.id === packId);
  if (!pack) throw new Error('Unknown pack');
  if (profile.unlockedPacks.includes(packId)) throw new Error('Pack already unlocked');
  if (profile.coins < pack.cost) throw new Error('Not enough coins');

  const updates: Partial<UserProfile> = {
    coins: profile.coins - pack.cost,
    unlockedPacks: [...profile.unlockedPacks, packId],
  };
  await updateDoc(doc(db, 'users', profile.uid), updates);
  return updates;
}
