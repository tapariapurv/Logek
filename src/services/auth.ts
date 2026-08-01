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
    // Update last active
    await updateDoc(userRef, {
      lastActiveAt: Date.now(),
      displayName: user.displayName ?? snap.data().displayName,
      photoURL: user.photoURL ?? snap.data().photoURL,
    });
    return snap.data() as UserProfile;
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
export async function signInWithGoogle(): Promise<UserProfile> {
  const result = await signInWithPopup(auth, googleProvider);
  return upsertUserProfile(result.user);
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

  if (lastDate === yesterdayStr) {
    // Consecutive day
    dailyStreak += 1;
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

  await updateDoc(doc(db, 'users', uid), updates);
  return { ...currentProfile, ...updates };
}
