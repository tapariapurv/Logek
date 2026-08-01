// ============================================================
// LOGEK — Onboarding / Sign-In Screen
// ============================================================

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import { resetPassword } from '../../services/auth';
import { getLastAccount } from '../../utils/cookies';
import { Button } from '../ui/Button';
import toast from 'react-hot-toast';

const SLIDES = [
  {
    emoji: '🧠',
    title: 'Learn smarter, not harder',
    desc: 'Logek adapts to your exact vocabulary level — serving you words that challenge without overwhelming.',
  },
  {
    emoji: '⚡',
    title: 'Spaced repetition built in',
    desc: 'Words you struggle with come back. Words you master fade away. Science-backed forgetting curves.',
  },
  {
    emoji: '🏆',
    title: 'Track your progress',
    desc: 'XP, streaks, achievements, and a vocabulary score that grows as you do.',
  },
];

type AuthMode = 'signin' | 'signup' | 'forgot';

export function OnboardingScreen() {
  const { signIn, signInEmail, signUpEmail, loading } = useAuthStore();
  const [slide, setSlide] = useState(0);
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const lastAccount = getLastAccount();

  const handleGoogleSignIn = async () => {
    try {
      await signIn();
    } catch {
      toast.error('Sign-in failed. Please try again.');
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (mode === 'signup') {
        if (!displayName.trim()) return toast.error('Please enter your name.');
        await signUpEmail(email.trim(), password, displayName.trim(), photoURL.trim() || undefined);
        toast.success('Account created! Check your email to verify it.');
      } else {
        await signInEmail(email.trim(), password);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      const message =
        code === 'auth/invalid-credential' || code === 'auth/wrong-password' ? 'Incorrect email or password.' :
        code === 'auth/email-already-in-use' ? 'An account already exists with this email.' :
        code === 'auth/weak-password' ? 'Password should be at least 6 characters.' :
        'Something went wrong. Please try again.';
      toast.error(message);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await resetPassword(email.trim());
      setResetSent(true);
    } catch {
      toast.error('Could not send reset email. Check the address and try again.');
    }
  };

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden" style={{ background: 'var(--bg)', fontFamily: 'var(--font-sans)' }}>
      {/* Ambient glow */}
      <div className="absolute top-0 inset-x-0 h-72 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(185,242,74,0.12), transparent 70%)' }} />

      <div className="relative z-10 flex flex-col flex-1 px-6 pt-safe overflow-y-auto no-scrollbar">
        {/* Logo */}
        <div className="flex justify-center pt-12 mb-8">
          <div className="flex items-center gap-2.5">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <rect x="3" y="3" width="12" height="12" transform="rotate(45 9 9)" fill="#b9f24a"/>
            </svg>
            <span className="text-[22px]" style={{ fontFamily: 'var(--font-display)', color: 'var(--ink)', letterSpacing: '-0.01em' }}>Logek</span>
          </div>
        </div>

        {/* Slides — hidden once the auth form is in use to save space */}
        {slide < SLIDES.length - 1 && (
          <div className="flex-1 flex flex-col justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={slide}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="text-center px-4"
              >
                <div className="text-7xl mb-8">{SLIDES[slide].emoji}</div>
                <h2 className="text-2xl mb-4 leading-tight" style={{ fontFamily: 'var(--font-display)', color: 'var(--ink)', letterSpacing: '-0.015em' }}>
                  {SLIDES[slide].title}
                </h2>
                <p className="leading-relaxed" style={{ color: 'var(--muted)' }}>{SLIDES[slide].desc}</p>
              </motion.div>
            </AnimatePresence>

            <div className="flex justify-center gap-2 mt-10">
              {SLIDES.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setSlide(i)}
                  className={`rounded-full transition-all duration-300 ${i === slide ? 'w-6 h-2 bg-accent' : 'w-2 h-2 bg-white/20'}`}
                />
              ))}
            </div>

            <div className="flex gap-3 mt-10">
              <Button variant="ghost" size="lg" className="flex-1" onClick={() => setSlide(SLIDES.length - 1)}>Skip</Button>
              <Button variant="primary" size="lg" className="flex-1" onClick={() => setSlide(s => s + 1)}>Next</Button>
            </div>
          </div>
        )}

        {/* Auth CTA */}
        {slide === SLIDES.length - 1 && (
          <div className="flex-1 flex flex-col justify-center gap-5 pb-12 pb-safe">
            {lastAccount && mode === 'signin' && (
              <button
                onClick={handleGoogleSignIn}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 text-left active:opacity-70"
              >
                {lastAccount.photoURL ? (
                  <img src={lastAccount.photoURL} alt="" className="w-9 h-9 rounded-full" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-accent/20 flex items-center justify-center text-accent font-bold">
                    {lastAccount.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-text-primary truncate">Continue as {lastAccount.name}</p>
                  <p className="text-xs text-text-muted truncate">{lastAccount.email}</p>
                </div>
              </button>
            )}

            <Button variant="primary" size="lg" fullWidth loading={loading} onClick={handleGoogleSignIn}>
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </Button>

            <div className="flex items-center gap-3 text-xs text-text-muted">
              <div className="flex-1 h-px bg-white/10" />
              or
              <div className="flex-1 h-px bg-white/10" />
            </div>

            {mode === 'forgot' ? (
              resetSent ? (
                <p className="text-center text-sm text-text-secondary">
                  Check <span className="text-text-primary font-medium">{email}</span> for a password reset link.
                </p>
              ) : (
                <form onSubmit={handleForgotSubmit} className="flex flex-col gap-3">
                  <input
                    type="email" required placeholder="Email" value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/50"
                  />
                  <Button type="submit" variant="secondary" size="lg" fullWidth loading={loading}>Send reset link</Button>
                </form>
              )
            ) : (
              <form onSubmit={handleEmailSubmit} className="flex flex-col gap-3">
                {mode === 'signup' && (
                  <>
                    <input
                      required placeholder="Name" value={displayName}
                      onChange={e => setDisplayName(e.target.value)}
                      className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/50"
                    />
                    <input
                      type="url" placeholder="Profile photo URL (optional)" value={photoURL}
                      onChange={e => setPhotoURL(e.target.value)}
                      className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/50"
                    />
                  </>
                )}
                <input
                  type="email" required placeholder="Email" value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/50"
                />
                <input
                  type="password" required minLength={6} placeholder="Password" value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/50"
                />
                <Button type="submit" variant="secondary" size="lg" fullWidth loading={loading}>
                  {mode === 'signup' ? 'Create account' : 'Sign in'}
                </Button>
              </form>
            )}

            <div className="flex items-center justify-between text-xs">
              {mode !== 'forgot' ? (
                <button
                  onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
                  className="text-text-secondary"
                >
                  {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
                  <span className="text-accent font-medium">{mode === 'signin' ? 'Sign up' : 'Sign in'}</span>
                </button>
              ) : (
                <button onClick={() => { setMode('signin'); setResetSent(false); }} className="text-accent font-medium">
                  ← Back to sign in
                </button>
              )}
              {mode === 'signin' && (
                <button onClick={() => setMode('forgot')} className="text-text-muted">Forgot password?</button>
              )}
            </div>

            <p className="text-center text-text-muted text-xs">
              By continuing, you agree to our Terms & Privacy Policy
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
