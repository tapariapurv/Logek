// ============================================================
// LOGEK — Waitlist Page
// Design matched to Logek (offline).html reference.
// Fully Firebase-backed. Deployable immediately.
// ============================================================

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { joinWaitlist } from '../../services/waitlist';
import { Button } from '../ui/Button';

const CYCLING_WORDS = [
  'Loquacious', 'Ephemeral', 'Perspicacious',
  'Sanguine', 'Ebullient', 'Obdurate', 'Mellifluous',
  'Recalcitrant', 'Sesquipedalian', 'Verisimilitude',
];

export function WaitlistPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'duplicate'>('idle');
  const [message, setMessage] = useState('');
  const [wordIndex, setWordIndex] = useState(0);

  // Cycle through words every 2.5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setWordIndex(i => (i + 1) % CYCLING_WORDS.length);
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || status === 'loading') return;
    setStatus('loading');
    const result = await joinWaitlist(email.trim(), 'landing');
    setStatus(result.success ? (result.isDuplicate ? 'duplicate' : 'success') : 'error');
    setMessage(result.message);
  };

  return (
    <div
      className="min-h-screen flex flex-col overflow-auto"
      style={{ background: 'var(--bg)', color: 'var(--ink)', fontFamily: 'var(--font-sans)' }}
    >
      {/* Ambient glow — matches reference radial gradient */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(120% 90% at 70% 25%, rgba(185,242,74,0.12), transparent 70%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 py-20 text-center">

        {/* Logo mark — diamond + wordmark */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center gap-3 mb-14"
        >
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            <rect x="4" y="4" width="14" height="14" transform="rotate(45 11 11)" fill="#b9f24a"/>
          </svg>
          <span
            className="text-[22px] tracking-[-0.01em]"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--ink)' }}
          >
            Logek
          </span>
        </motion.div>

        {/* Cycling word display */}
        <div className="mb-10 flex flex-col items-center gap-3">
          {/* Large animated word */}
          <div className="relative h-16 flex items-center justify-center" style={{ minWidth: '280px' }}>
            <AnimatePresence mode="wait">
              <motion.span
                key={CYCLING_WORDS[wordIndex]}
                initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -18, filter: 'blur(6px)' }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(28px, 6vw, 42px)',
                  letterSpacing: '-0.01em',
                  color: '#b9f24a',
                  display: 'block',
                  position: 'absolute',
                  whiteSpace: 'nowrap',
                }}
              >
                {CYCLING_WORDS[wordIndex]}
              </motion.span>
            </AnimatePresence>
          </div>

          {/* Word counter dots */}
          <div className="flex gap-1.5">
            {CYCLING_WORDS.map((_, i) => (
              <motion.span
                key={i}
                animate={{
                  background: i === wordIndex ? '#b9f24a' : 'rgba(244,245,247,0.15)',
                  width: i === wordIndex ? '20px' : '6px',
                }}
                transition={{ duration: 0.3 }}
                style={{ height: '6px', borderRadius: '100px', display: 'block' }}
              />
            ))}
          </div>
        </div>

        {/* Headline — Instrument Serif for display, matches reference */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="max-w-[520px] mb-5"
        >
          <h1
            className="leading-[1] mb-5"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(44px,9vw,68px)',
              letterSpacing: '-0.015em',
              color: 'var(--ink)',
            }}
          >
            Words worth
            {' '}<span style={{ color: '#b9f24a' }}>keeping.</span>
          </h1>
          <p className="text-base leading-relaxed" style={{ color: 'var(--muted)', maxWidth: '38ch', margin: '0 auto' }}>
            Logek learns your vocabulary level and adapts — serving words that challenge, not overwhelm. Spaced repetition, smart challenges, and a score that grows as you do.
          </p>
        </motion.div>

        {/* Feature pills */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="flex items-center justify-center gap-3 mb-10 flex-wrap"
        >
          {['Adaptive difficulty', 'Spaced repetition', 'Gamified XP'].map(label => (
            <span
              key={label}
              className="text-xs px-3 py-1.5 rounded-[100px]"
              style={{ background: 'var(--line-soft)', color: 'var(--muted)', border: '1px solid var(--line)' }}
            >
              {label}
            </span>
          ))}
        </motion.div>

        {/* Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.18 }}
          className="w-full max-w-[400px]"
        >
          <AnimatePresence mode="wait">
            {(status === 'success' || status === 'duplicate') ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                className="card text-center"
                style={{ padding: '32px 28px' }}
              >
                {/* Pulse dot */}
                <div className="flex justify-center mb-5">
                  <span
                    className="w-3 h-3 rounded-full pulse-dot"
                    style={{ background: '#b9f24a', display: 'block' }}
                  />
                </div>
                <p
                  className="font-semibold text-lg mb-2"
                  style={{ color: 'var(--ink)', fontFamily: 'var(--font-display)' }}
                >
                  {status === 'success' ? "You're on the list" : "Already registered"}
                </p>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{message}</p>
                <div className="flex gap-2 justify-center flex-wrap mt-6 text-xs" style={{ color: 'var(--faint)' }}>
                  {['Early access', 'Priority onboarding', 'Launch discount'].map(t => (
                    <span key={t} className="px-3 py-1 rounded-[100px]" style={{ background: 'var(--line-soft)', border: '1px solid var(--line)' }}>{t}</span>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                onSubmit={handleSubmit}
                className="flex flex-col gap-3"
                exit={{ opacity: 0 }}
              >
                <input
                  type="email"
                  value={email}
                  onChange={e => { setEmail(e.target.value); if (status === 'error') setStatus('idle'); }}
                  placeholder="your@email.com"
                  className="input"
                  autoFocus
                  autoComplete="email"
                  required
                />

                {status === 'error' && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm text-left px-1"
                    style={{ color: 'var(--error)' }}
                  >
                    {message}
                  </motion.p>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={status === 'loading'}
                >
                  {status === 'loading' ? 'Joining…' : 'Join the waitlist →'}
                </Button>

                <p className="text-xs" style={{ color: 'var(--faint)' }}>
                  No spam. Unsubscribe anytime.
                </p>
              </motion.form>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Feature cards — 3-up grid */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.35 }}
          className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-[600px] w-full text-left"
        >
          {[
            { icon: '🎴', title: 'Swipe to learn', desc: 'One word at a time. Know it or don\'t — the card stack adapts.' },
            { icon: '📈', title: 'Adapts to you', desc: 'Vocabulary score recalibrates with every answer. No more easy or impossible words.' },
            { icon: '🔁', title: 'Never forget', desc: 'SM-2 spaced repetition ensures you review at exactly the right moment.' },
          ].map(({ icon, title, desc }) => (
            <div key={title} className="card" style={{ padding: '18px 20px' }}>
              <div className="text-xl mb-3">{icon}</div>
              <p className="font-semibold text-sm mb-1.5" style={{ color: 'var(--ink)' }}>{title}</p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>{desc}</p>
            </div>
          ))}
        </motion.div>

        {/* Footer */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-16 text-xs"
          style={{ color: 'var(--faint)' }}
        >
          © 2026 Logek. All rights reserved.
        </motion.p>
      </div>
    </div>
  );
}
