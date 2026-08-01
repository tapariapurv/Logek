// ============================================================
// LOGEK — Auth Zustand Store
// ============================================================

import { create } from 'zustand';
import type { UserProfile } from '../types';
import {
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
  signOut as authSignOut,
  deleteAccount as authDeleteAccount,
  onAuthChange,
  upsertUserProfile,
} from '../services/auth';
import { saveLastAccount, clearLastAccount } from '../utils/cookies';

interface AuthStore {
  user: UserProfile | null;
  loading: boolean;
  initialized: boolean;
  emailVerified: boolean;
  signIn: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string, displayName: string, photoURL?: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateUser: (updates: Partial<UserProfile>) => void;
  initialize: () => () => void;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  loading: false,
  initialized: false,
  emailVerified: true,

  initialize: () => {
    // If Firebase isn't configured, immediately mark as initialized
    // so the app doesn't hang on the loading spinner
    try {
      const unsubscribe = onAuthChange(async (firebaseUser) => {
        if (firebaseUser) {
          try {
            // Always upsert (not a plain read) — this both self-heals a
            // missing profile doc (e.g. after a stale/orphaned session) and
            // backfills fields added to UserProfile after this account was
            // created (e.g. coins/powerups), instead of returning a partial
            // profile that crashes screens expecting those fields.
            const profile = await upsertUserProfile(firebaseUser);
            // Google accounts are always "verified"; email/password accounts
            // must confirm their address.
            const isPasswordAccount = firebaseUser.providerData.some(p => p.providerId === 'password');
            set({
              user: profile,
              initialized: true,
              emailVerified: !isPasswordAccount || firebaseUser.emailVerified,
            });
            saveLastAccount({
              name: profile.displayName,
              email: profile.email,
              photoURL: profile.photoURL,
              method: isPasswordAccount ? 'password' : 'google',
            });
          } catch {
            set({ user: null, initialized: true });
          }
        } else {
          set({ user: null, initialized: true });
        }
      });
      return unsubscribe;
    } catch {
      set({ user: null, initialized: true });
      return () => {};
    }
  },

  signIn: async () => {
    set({ loading: true });
    try {
      const profile = await signInWithGoogle();
      set({ user: profile, loading: false });
    } catch (e) {
      set({ loading: false });
      throw e;
    }
  },

  signInEmail: async (email, password) => {
    set({ loading: true });
    try {
      const profile = await signInWithEmail(email, password);
      set({ user: profile, loading: false });
    } catch (e) {
      set({ loading: false });
      throw e;
    }
  },

  signUpEmail: async (email, password, displayName, photoURL) => {
    set({ loading: true });
    try {
      const profile = await signUpWithEmail(email, password, displayName, photoURL);
      set({ user: profile, loading: false });
    } catch (e) {
      set({ loading: false });
      throw e;
    }
  },

  signOut: async () => {
    set({ loading: true });
    try {
      await authSignOut();
      // Deliberately keep the "last used account" cookie after sign-out —
      // it powers the "Continue as X" banner for next time.
      set({ user: null, loading: false });
    } catch (e) {
      set({ loading: false });
      throw e;
    }
  },

  deleteAccount: async () => {
    set({ loading: true });
    try {
      await authDeleteAccount();
      clearLastAccount();
      set({ user: null, loading: false });
    } catch (e) {
      set({ loading: false });
      throw e;
    }
  },

  updateUser: (updates) => {
    const { user } = get();
    if (user) set({ user: { ...user, ...updates } });
  },
}));
