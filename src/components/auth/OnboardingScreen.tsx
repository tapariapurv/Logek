// ============================================================
// LOGEK — Onboarding / Sign-In Screen
// ============================================================

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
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

export function OnboardingScreen() {
  const { signIn, loading } = useAuthStore();
  const [slide, setSlide] = useState(0);

  const handleSignIn = async () => {
    try {
      await signIn();
    } catch {
      toast.error('Sign-in failed. Please try again.');
    }
  };

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden" style={{ background: 'var(--bg)', fontFamily: 'var(--font-sans)' }}>
      {/* Ambient glow */}
      <div className="absolute top-0 inset-x-0 h-72 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(185,242,74,0.12), transparent 70%)' }} />

      <div className="relative z-10 flex flex-col flex-1 px-6 pt-safe">
        {/* Logo */}
        <div className="flex justify-center pt-12 mb-12">
          <div className="flex items-center gap-2.5">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <rect x="3" y="3" width="12" height="12" transform="rotate(45 9 9)" fill="#b9f24a"/>
            </svg>
            <span className="text-[22px]" style={{ fontFamily: 'var(--font-display)', color: 'var(--ink)', letterSpacing: '-0.01em' }}>Logek</span>
          </div>
        </div>

        {/* Slides */}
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
              <h2
                className="text-2xl mb-4 leading-tight"
                style={{ fontFamily: 'var(--font-display)', color: 'var(--ink)', letterSpacing: '-0.015em' }}
              >
                {SLIDES[slide].title}
              </h2>
              <p className="leading-relaxed" style={{ color: 'var(--muted)' }}>
                {SLIDES[slide].desc}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Dots */}
          <div className="flex justify-center gap-2 mt-10">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                onClick={() => setSlide(i)}
                className={`rounded-full transition-all duration-300 ${
                  i === slide ? 'w-6 h-2 bg-accent' : 'w-2 h-2 bg-white/20'
                }`}
              />
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="flex flex-col gap-4 pb-12 pb-safe">
          {slide < SLIDES.length - 1 ? (
            <div className="flex gap-3">
              <Button
                variant="ghost"
                size="lg"
                className="flex-1"
                onClick={() => setSlide(SLIDES.length - 1)}
              >
                Skip
              </Button>
              <Button
                variant="primary"
                size="lg"
                className="flex-1"
                onClick={() => setSlide(s => s + 1)}
              >
                Next
              </Button>
            </div>
          ) : (
            <>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
                onClick={handleSignIn}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
              </Button>
              <p className="text-center text-text-muted text-xs">
                By continuing, you agree to our Terms & Privacy Policy
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
