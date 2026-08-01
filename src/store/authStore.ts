// ============================================================
// LOGEK — Auth Zustand Store
// ============================================================

import { create } from 'zustand';
import type { UserProfile } from '../types';
import {
  signInWithGoogle,
  signOut as authSignOut,
  deleteAccount as authDeleteAccount,
  onAuthChange,
  getUserProfile,
  upsertUserProfile,
} from '../services/auth';

interface AuthStore {
  user: UserProfile | null;
  loading: boolean;
  initialized: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateUser: (updates: Partial<UserProfile>) => void;
  initialize: () => () => void;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  loading: false,
  initialized: false,

  initialize: () => {
    // If Firebase isn't configured, immediately mark as initialized
    // so the app doesn't hang on the loading spinner
    try {
      const unsubscribe = onAuthChange(async (firebaseUser) => {
        if (firebaseUser) {
          try {
            let profile = await getUserProfile(firebaseUser.uid);
            if (!profile) {
              // Signed in but no profile doc (e.g. a stale/orphaned
              // session) — self-heal instead of masking this as signed-out.
              profile = await upsertUserProfile(firebaseUser);
            }
            set({ user: profile, initialized: true });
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

  signOut: async () => {
    set({ loading: true });
    try {
      await authSignOut();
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
