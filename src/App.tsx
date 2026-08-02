// ============================================================
// LOGEK — Root App
// Handles: auth gate → waitlist OR onboarding → main app shell
// ============================================================

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/authStore';
import { OnboardingScreen } from './components/auth/OnboardingScreen';
import { WaitlistPage } from './components/waitlist/WaitlistPage';
import { BottomNav, type NavTab } from './components/ui/BottomNav';
import { LearnScreen } from './screens/LearnScreen';
import { ProgressScreen } from './screens/ProgressScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { firebaseConfigured } from './services/firebase';
import { applyThemeToDocument } from './services/rewards';
import { resendVerificationEmail } from './services/auth';
import { initColorMode } from './utils/appearance';
import { WordSearchModal } from './components/words/WordSearchModal';
import toast from 'react-hot-toast';

// ---- Feature flags ----
// Set VITE_SHOW_WAITLIST=true to show waitlist instead of auth
const SHOW_WAITLIST = import.meta.env.VITE_SHOW_WAITLIST === 'true';

function App() {
  const { user, initialized, loading, initialize, emailVerified } = useAuthStore();
  const [activeTab, setActiveTab] = useState<NavTab>('learn');
  const [showSearch, setShowSearch] = useState(false);

  // Initialize Firebase auth listener + saved light/dark preference
  useEffect(() => {
    initColorMode();
    const unsubscribe = initialize();
    return unsubscribe;
  }, []);

  // Apply the user's unlocked theme (accent color) to the document
  useEffect(() => {
    if (user?.activeTheme) applyThemeToDocument(user.activeTheme);
  }, [user?.activeTheme]);

  // Firebase not configured (secrets missing in CI) — show waitlist UI which
  // requires no backend to render, so the page is never blank
  if (!firebaseConfigured) {
    return (
      <>
        <WaitlistPage />
        <Toaster position="top-center" toastOptions={{ style: { background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--line)' } }} />
      </>
    );
  }

  // Show waitlist mode (pre-launch feature flag)
  if (SHOW_WAITLIST) {
    return (
      <>
        <WaitlistPage />
        <Toaster position="top-center" toastOptions={{ style: { background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--line)' } }} />
      </>
    );
  }

  // Loading auth state
  if (!initialized || loading) {
    return (
      <div className="app-shell-wrap flex-1 flex overflow-hidden">
        <div className="app-shell flex-1 flex items-center justify-center bg-bg-base">
          <motion.div
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="text-3xl font-black text-gradient"
          >
            Logek
          </motion.div>
        </div>
      </div>
    );
  }

  // Not authenticated → show onboarding
  if (!user) {
    return (
      <>
        <div className="app-shell-wrap flex-1 flex overflow-hidden">
          <div className="app-shell flex-1 flex flex-col overflow-hidden">
            <OnboardingScreen />
          </div>
        </div>
        <Toaster position="top-center" toastOptions={{ style: { background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--line)' } }} />
      </>
    );
  }

  // Authenticated → main app
  return (
    <>
      <div className="app-shell-wrap flex-1 flex overflow-hidden">
      <div className="app-shell flex flex-col lg:flex-row flex-1 overflow-hidden" style={{ background: 'var(--bg)' }}>
        {/* Navigation — bottom bar on mobile/tablet, left sidebar on desktop */}
        <BottomNav active={activeTab} onChange={setActiveTab} className="order-last lg:order-first" />

        <div className="flex flex-col flex-1 overflow-hidden min-h-0 lg:min-w-0">
        {/* Content column — the sidebar/shell spans the full window, but text
            content itself stays at a comfortable reading width instead of
            stretching edge-to-edge on wide screens. */}
        <div className="flex flex-col flex-1 overflow-hidden min-h-0 w-full max-w-3xl mx-auto">
        {/* Screen header */}
        <div className="pt-safe flex-shrink-0">
          <div className="flex items-center justify-between px-4 h-14">
            {/* Logo: diamond + wordmark (matches reference thumbnail) */}
            <div className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="3" y="3" width="10" height="10" transform="rotate(45 8 8)" fill="#b9f24a"/>
              </svg>
              <span
                className="text-[18px] tracking-[-0.01em]"
                style={{ fontFamily: 'var(--font-display)', color: 'var(--ink)' }}
              >
                Logek
              </span>
            </div>
            {/* Search + XP + streak pills */}
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--muted)' }}>
              <button
                onClick={() => setShowSearch(true)}
                className="flex items-center justify-center w-8 h-8 rounded-full hover:bg-line-soft transition-colors"
                aria-label="Search a word"
              >
                🔍
              </button>
              <span
                className="flex items-center gap-1 px-2.5 py-1 rounded-[100px]"
                style={{ background: 'var(--accent-dim)', color: 'var(--accent)' }}
              >
                <span>⚡</span>
                <span className="font-semibold">{user.xp}</span>
              </span>
              {user.dailyStreak > 0 && (
                <span
                  className="flex items-center gap-1 px-2.5 py-1 rounded-[100px]"
                  style={{ background: 'rgba(251,146,60,0.1)', color: '#fb923c' }}
                >
                  <span>🔥</span>
                  <span className="font-semibold">{user.dailyStreak}d</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {!emailVerified && (
          <div className="flex-shrink-0 mx-4 mb-2 px-3 py-2 rounded-xl bg-warning/10 border border-warning/20 flex items-center justify-between gap-2">
            <span className="text-xs text-warning">📧 Please verify your email address.</span>
            <button
              className="text-xs font-semibold text-warning underline flex-shrink-0"
              onClick={() => resendVerificationEmail().then(() => toast.success('Verification email sent.')).catch(() => toast.error('Could not send email.'))}
            >
              Resend
            </button>
          </div>
        )}

        {/* Main content */}
        <div className="flex-1 overflow-hidden flex flex-col min-h-0">
          <AnimatePresence mode="wait">
            {activeTab === 'learn' && (
              <motion.div key="learn" className="flex-1 flex flex-col overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <LearnScreen />
              </motion.div>
            )}
            {activeTab === 'progress' && (
              <motion.div key="progress" className="flex-1 flex flex-col overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <ProgressScreen />
              </motion.div>
            )}
            {activeTab === 'review' && (
              <motion.div key="review" className="flex-1 flex flex-col overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <ReviewScreen />
              </motion.div>
            )}
            {activeTab === 'profile' && (
              <motion.div key="profile" className="flex-1 flex flex-col overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <ProfileScreen onPracticeList={() => setActiveTab('learn')} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        </div>
        </div>
      </div>
      </div>

      <AnimatePresence>
        {showSearch && <WordSearchModal onClose={() => setShowSearch(false)} />}
      </AnimatePresence>

      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#191b22',
            color: '#f4f5f7',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '16px',
            padding: '12px 16px',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#2ECC71', secondary: '#0A0B0F' } },
          error: { iconTheme: { primary: '#E74C3C', secondary: '#0A0B0F' } },
        }}
      />
    </>
  );
}

export default App;
