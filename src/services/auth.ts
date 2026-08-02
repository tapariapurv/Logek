// ============================================================
// LOGEK — Authentication Service
// Handles Google Sign-In, profile management, session persistence
// ============================================================

import {
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  deleteUser,
  reauthenticateWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile as updateAuthProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';
import type { UserProfile, VocabularyLevel } from '../types';
import { logEvent } from './analytics';

// ---- Vocabulary level thresholds ----
const VOCAB_LEVEL_MAP: { min: number; level: VocabularyLevel; title: string }[] = [
  { min: 0,   level: 'beginner',          title: 'Beginner' },
  { min: 1.5, level: 'elementary',        title: 'Elementary' },
  { min: 3,   level: 'intermediate',      title: 'Intermediate' },
  { min: 4.5, level: 'upper-intermediate',title: 'Upper Intermediate' },
  { min: 6,   level: 'advanced',          title: 'Advanced' },
  { min: 8,   level: 'expert',            title: 'Expert' },
  { min: 9.5, level: 'master',            title: 'Master' },
];

export function getVocabLevel(score: number): { level: VocabularyLevel; title: string } {
  for (let i = VOCAB_LEVEL_MAP.length - 1; i >= 0; i--) {
    if (score >= VOCAB_LEVEL_MAP[i].min) {
      return { level: VOCAB_LEVEL_MAP[i].level, title: VOCAB_LEVEL_MAP[i].title };
    }
  }
  return { level: 'beginner', title: 'Beginner' };
}

// ---- Create or update user profile ----
export async function upsertUserProfile(user: User): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    const existing = snap.data() as UserProfile;
    // Backfill fields added after this profile was created.
    const backfill: Partial<UserProfile> = {};
    if (existing.coins === undefined) backfill.coins = 20;
    if (!existing.powerups) backfill.powerups = { streakFreeze: 1, immunity: 1, doubleXp: 0, skip: 0 };
    else if (existing.powerups.doubleXp === undefined || existing.powerups.skip === undefined) {
      backfill.powerups = {
        streakFreeze: existing.powerups.streakFreeze,
        immunity: existing.powerups.immunity,
        doubleXp: existing.powerups.doubleXp ?? 0,
        skip: existing.powerups.skip ?? 0,
      };
    }
    if (!existing.unlockedThemes) backfill.unlockedThemes = ['midnight'];
    if (!existing.activeTheme) backfill.activeTheme = 'midnight';
    if (!existing.unlockedPacks) backfill.unlockedPacks = [];

    const updates = {
      lastActiveAt: Date.now(),
      displayName: user.displayName ?? existing.displayName,
      photoURL: user.photoURL ?? existing.photoURL,
      ...backfill,
    };
    await updateDoc(userRef, updates);
    return { ...existing, ...updates };
  }

  // First-time sign-in — create profile
  const now = Date.now();
  const todayStr = new Date().toISOString().split('T')[0];
  const profile: UserProfile = {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? 'Learner',
    photoURL: user.photoURL ?? null,
    createdAt: now,
    lastActiveAt: now,
    xp: 0,
    level: 1,
    levelTitle: 'Novice',
    vocabularyScore: 3.0, // start at "intermediate" lower bound
    vocabularyLevel: 'elementary',
    totalWordsSeen: 0,
    totalWordsMastered: 0,
    totalWordsKnown: 0,
    totalWordsUnknown: 0,
    totalWordsWeak: 0,
    accuracyRate: 0,
    dailyStreak: 0,
    weeklyStreak: 0,
    longestDailyStreak: 0,
    lastStudyDate: todayStr,
    dailyGoal: 10,
    notifications: true,
    coins: 20, // small welcome bonus
    powerups: { streakFreeze: 1, immunity: 1, doubleXp: 0, skip: 0 }, // one of each to start
    unlockedThemes: ['midnight'],
    activeTheme: 'midnight',
    unlockedPacks: [],
  };

  await setDoc(userRef, { ...profile, _createdAt: serverTimestamp() });
  logEvent('sign_up', { method: 'google' });
  return profile;
}

// ---- Fetch user profile ----
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

// ---- Update a subset of user fields ----
export async function updateUserProfile(uid: string, data: Partial<UserProfile>): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { ...data, updatedAt: Date.now() });
}

// ---- Sign in with Google ----
// `prompt: 'select_account'` (set on googleProvider) means this always lets
// the user pick between multiple Google accounts — i.e. supports switching
// accounts, not just signing back into the last one.
export async function signInWithGoogle(): Promise<UserProfile> {
  const result = await signInWithPopup(auth, googleProvider);
  return upsertUserProfile(result.user);
}

// ---- Email/password sign-up ----
export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string,
  photoURL?: string
): Promise<UserProfile> {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName || photoURL) {
    await updateAuthProfile(result.user, { displayName, photoURL: photoURL ?? null });
  }
  await sendEmailVerification(result.user);
  return upsertUserProfile({
    ...result.user,
    displayName: displayName || result.user.displayName,
    photoURL: photoURL ?? result.user.photoURL,
  } as User);
}

// ---- Email/password sign-in ----
export async function signInWithEmail(email: string, password: string): Promise<UserProfile> {
  const result = await signInWithEmailAndPassword(auth, email, password);
  return upsertUserProfile(result.user);
}

// ---- Password reset ----
export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

// ---- Resend verification email ----
export async function resendVerificationEmail(): Promise<void> {
  if (auth.currentUser) await sendEmailVerification(auth.currentUser);
}

// ---- Sign out ----
export async function signOut(): Promise<void> {
  logEvent('sign_out');
  await firebaseSignOut(auth);
}

// ---- Delete account ----
// Deletes the Firebase Auth user first; the `onUserDeleted` Cloud Function
// trigger handles all Firestore cleanup (profile, achievements, word
// progress) server-side. Deleting Firestore data client-side first would
// risk losing the profile while leaving the Auth account alive if
// `deleteUser` then fails (e.g. requires-recent-login).
export async function deleteAccount(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('No authenticated user');

  try {
    await deleteUser(user);
  } catch (e) {
    if ((e as { code?: string })?.code === 'auth/requires-recent-login') {
      await reauthenticateWithPopup(user, googleProvider);
      await deleteUser(user);
    } else {
      throw e;
    }
  }
  logEvent('account_deleted');
}

// ---- Auth state listener ----
export function onAuthChange(callback: (user: User | null) => void) {
  if (!auth) {
    // Firebase not configured — immediately signal signed-out state
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

// ---- Streak management ----
export async function updateStreak(uid: string, currentProfile: UserProfile): Promise<UserProfile> {
  const todayStr = new Date().toISOString().split('T')[0];
  const lastDate = currentProfile.lastStudyDate;

  if (lastDate === todayStr) {
    // Already studied today, no change needed
    return currentProfile;
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  let dailyStreak = currentProfile.dailyStreak;
  let weeklyStreak = currentProfile.weeklyStreak;
  let longestDailyStreak = currentProfile.longestDailyStreak;
  let streakFreezeUsed = false;

  if (lastDate === yesterdayStr) {
    // Consecutive day
    dailyStreak += 1;
    longestDailyStreak = Math.max(longestDailyStreak, dailyStreak);
  } else if ((currentProfile.powerups?.streakFreeze ?? 0) > 0 && dailyStreak > 0) {
    // Missed a day, but a streak freeze protects it — consume one charge
    // and keep the streak alive instead of resetting to 1.
    streakFreezeUsed = true;
    longestDailyStreak = Math.max(longestDailyStreak, dailyStreak);
  } else {
    // Streak broken
    dailyStreak = 1;
  }

  // Weekly streak: increments if studying at least once per week
  const lastDateObj = new Date(lastDate);
  const diffMs = Date.now() - lastDateObj.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  if (diffDays <= 7) {
    weeklyStreak += 1;
  } else {
    weeklyStreak = 1;
  }

  const updates: Partial<UserProfile> = {
    dailyStreak,
    weeklyStreak,
    longestDailyStreak,
    lastStudyDate: todayStr,
    lastActiveAt: Date.now(),
  };

  if (streakFreezeUsed) {
    updates.powerups = {
      ...currentProfile.powerups,
      streakFreeze: currentProfile.powerups.streakFreeze - 1,
    };
  }

  await updateDoc(doc(db, 'users', uid), updates);
  return { ...currentProfile, ...updates };
}
