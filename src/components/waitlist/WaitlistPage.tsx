// ============================================================
// LOGEK — Waitlist Page
// Rebuilt to match Logek (offline).html reference exactly.
// ============================================================

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { joinWaitlist } from '../../services/waitlist';

// ---- Specimen word data (10 showcase words) ----
const SPECIMENS = [
  {
    word: 'ephemeral',
    phonetic: '/ɪˈfem(ə)rəl/',
    pos: 'adj.',
    definition: 'Lasting for a markedly brief time; fleeting and short-lived.',
    quote: '"Fame can be ephemeral, but a good vocabulary endures."',
  },
  {
    word: 'loquacious',
    phonetic: '/ləˈkweɪʃəs/',
    pos: 'adj.',
    definition: 'Tending to talk a great deal; characterised by excessive talk.',
    quote: '"A loquacious mind is rarely at a loss for words."',
  },
  {
    word: 'perspicacious',
    phonetic: '/ˌpɜːspɪˈkeɪʃəs/',
    pos: 'adj.',
    definition: 'Having a ready insight into things; shrewd and discerning.',
    quote: '"The perspicacious reader catches what others let slip by."',
  },
  {
    word: 'sanguine',
    phonetic: '/ˈsæŋɡwɪn/',
    pos: 'adj.',
    definition: 'Optimistic or positive, especially in a difficult situation.',
    quote: '"Remain sanguine — a rich vocabulary is within reach."',
  },
  {
    word: 'mellifluous',
    phonetic: '/mɪˈlɪfluəs/',
    pos: 'adj.',
    definition: 'Sweet or musical; pleasant to hear. Flowing like honey.',
    quote: '"Her mellifluous prose made every sentence a small pleasure."',
  },
  {
    word: 'obdurate',
    phonetic: '/ˈɒbdjʊrɪt/',
    pos: 'adj.',
    definition: 'Stubbornly refusing to change one\'s opinion or course of action.',
    quote: '"Even the most obdurate student yields to the right word."',
  },
  {
    word: 'ebullient',
    phonetic: '/ɪˈbʊliənt/',
    pos: 'adj.',
    definition: 'Cheerful and full of energy; exuberantly enthusiastic.',
    quote: '"His ebullient spirit turned every lesson into a discovery."',
  },
  {
    word: 'recondite',
    phonetic: '/ˈrekəndʌɪt/',
    pos: 'adj.',
    definition: 'Not known by many people; abstruse. Hidden from general view.',
    quote: '"The most recondite words hold the most precise meanings."',
  },
  {
    word: 'verisimilitude',
    phonetic: '/ˌverɪsɪˈmɪlɪtjuːd/',
    pos: 'n.',
    definition: 'The appearance of being true or real; believable authenticity.',
    quote: '"Great fiction lives or dies by its verisimilitude."',
  },
  {
    word: 'sycophantic',
    phonetic: '/ˌsɪkəˈfæntɪk/',
    pos: 'adj.',
    definition: 'Behaving or acting in an obsequious way; excessively flattering.',
    quote: '"Sycophantic praise teaches nothing; honest words do."',
  },
];

export function WaitlistPage() {
  const [email, setEmail]   = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'duplicate'>('idle');
  const [message, setMessage] = useState('');
  const [idx, setIdx] = useState(0);

  // Cycle specimen every 3.5 s
  useEffect(() => {
    const t = setInterval(() => setIdx(i => (i + 1) % SPECIMENS.length), 3500);
    return () => clearInterval(t);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || status === 'loading') return;
    setStatus('loading');
    const r = await joinWaitlist(email.trim(), 'landing');
    setStatus(r.success ? (r.isDuplicate ? 'duplicate' : 'success') : 'error');
    setMessage(r.message);
  };

  const specimen = SPECIMENS[idx];

  return (
    <div style={{
      background: 'var(--bg)',
      color: 'var(--ink)',
      fontFamily: 'var(--font-sans)',
      minHeight: '100vh',
      position: 'relative',
      overflowX: 'hidden',
    }}>

      {/* Ambient glow — top-right, matches reference */}
      <div style={{
        position: 'fixed', zIndex: 0, pointerEvents: 'none',
        width: '60vw', height: '60vw', right: '-12vw', top: '-14vw',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(185,242,74,0.22), transparent 62%)',
        filter: 'blur(28px)', opacity: .45,
      }} />

      {/* Page container */}
      <div style={{
        position: 'relative', zIndex: 1,
        minHeight: '100vh', display: 'flex', flexDirection: 'column',
        padding: 'clamp(20px,3.2vw,42px) clamp(20px,4.5vw,72px)',
        maxWidth: '1320px', margin: '0 auto',
      }}>

        {/* ── Nav ── */}
        <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
            <div style={{
              width: '13px', height: '13px',
              background: '#b9f24a',
              transform: 'rotate(45deg)',
              boxShadow: '0 0 16px rgba(185,242,74,0.6)',
              flexShrink: 0,
            }} />
            <span style={{
              fontFamily: 'var(--font-display)',
              fontSize: '27px', lineHeight: 1, letterSpacing: '.01em',
            }}>Logek</span>
          </div>

          {/* Status badge */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            fontFamily: 'var(--font-mono)', fontSize: '11px',
            letterSpacing: '.14em', textTransform: 'uppercase',
            color: 'var(--muted)',
            border: '1px solid var(--line)', borderRadius: '100px',
            padding: '7px 14px',
          }}>
            <span className="pulse-dot" style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: '#b9f24a', display: 'block', flexShrink: 0,
            }} />
            Waitlist Open
          </div>
        </nav>

        {/* ── Hero ── */}
        <div style={{
          flex: 1, display: 'flex', flexDirection: 'column',
          alignItems: 'center', textAlign: 'center',
          justifyContent: 'center',
          gap: 'clamp(16px,2.4vh,28px)',
          padding: 'clamp(14px,3vh,32px) 0',
        }}>

          {/* Eyebrow */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '9px',
            fontFamily: 'var(--font-mono)', fontSize: '11.5px',
            letterSpacing: '.2em', textTransform: 'uppercase',
            color: 'var(--muted)',
          }}>
            <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#b9f24a', display: 'inline-block' }} />
            Logek — Private Beta
          </div>

          {/* Headline */}
          <h1 style={{
            fontFamily: 'var(--font-display)', fontWeight: 400,
            fontSize: 'clamp(44px,5.8vw,80px)',
            lineHeight: 0.98, letterSpacing: '-0.015em',
            maxWidth: '14ch', margin: 0,
          }}>
            Words worth keeping.
          </h1>

          {/* Subtitle */}
          <p style={{
            margin: '0 auto',
            fontSize: 'clamp(15px,1.2vw,18px)', lineHeight: 1.6,
            color: 'var(--muted)', maxWidth: '52ch',
          }}>
            Logek turns idle minutes into a richer vocabulary — beautifully chosen words that actually stick. Reserve your spot before we open.
          </p>

          {/* ── Specimen card ── */}
          <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: '440px' }}>

              {/* Glow behind card */}
              <div style={{
                position: 'absolute', inset: '-8% -6% -10% -6%', borderRadius: '30px',
                background: 'radial-gradient(120% 90% at 70% 25%, rgba(185,242,74,0.18), transparent 70%)',
                filter: 'blur(20px)', opacity: .7, pointerEvents: 'none',
              }} />

              {/* Card shell */}
              <div style={{
                position: 'relative', textAlign: 'left',
                background: 'linear-gradient(180deg, rgba(32,35,46,0.92) 0%, #191b22 100%)',
                border: '1px solid var(--line)', borderRadius: '18px',
                padding: '24px 30px 22px', minHeight: '336px',
                display: 'flex', flexDirection: 'column',
                boxShadow: '0 40px 80px -40px rgba(0,0,0,.7), inset 0 1px 0 rgba(244,245,247,0.07)',
                overflow: 'hidden',
              }}>
                {/* Corner ticks */}
                {[
                  { top: '13px', left: '13px', borderTop: '1.5px solid', borderLeft: '1.5px solid' },
                  { top: '13px', right: '13px', borderTop: '1.5px solid', borderRight: '1.5px solid' },
                  { bottom: '13px', left: '13px', borderBottom: '1.5px solid', borderLeft: '1.5px solid' },
                  { bottom: '13px', right: '13px', borderBottom: '1.5px solid', borderRight: '1.5px solid' },
                ].map((s, i) => (
                  <div key={i} style={{
                    position: 'absolute', width: '11px', height: '11px',
                    borderColor: 'rgba(185,242,74,0.5)', ...s,
                  }} />
                ))}

                {/* Card header row */}
                <div style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  fontFamily: 'var(--font-mono)', fontSize: '10.5px',
                  letterSpacing: '.18em', textTransform: 'uppercase',
                  color: 'var(--faint)', marginBottom: '18px',
                }}>
                  <span>Specimen</span>
                  <span>N° {String(idx + 1).padStart(2, '0')} / {SPECIMENS.length}</span>
                </div>

                {/* Animated card content */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}
                  >
                    {/* Word */}
                    <div style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 'clamp(40px,9vw,60px)',
                      lineHeight: 1, letterSpacing: '-0.01em',
                      color: 'var(--ink)',
                    }}>
                      {specimen.word}
                    </div>

                    {/* Phonetic + POS */}
                    <div style={{
                      fontFamily: 'var(--font-mono)', fontSize: '13px',
                      color: '#b9f24a', display: 'flex', gap: '10px',
                      alignItems: 'baseline',
                    }}>
                      <span>{specimen.phonetic}</span>
                      <span style={{ color: 'var(--faint)' }}>{specimen.pos}</span>
                    </div>

                    {/* Definition */}
                    <p style={{
                      fontSize: '15px', lineHeight: 1.55,
                      color: 'var(--ink)', margin: '4px 0 0',
                    }}>
                      {specimen.definition}
                    </p>

                    {/* Quote */}
                    <p style={{
                      fontSize: '13.5px', lineHeight: 1.5,
                      color: 'var(--muted)', fontStyle: 'italic',
                      marginTop: 'auto', paddingTop: '12px',
                    }}>
                      {specimen.quote}
                    </p>
                  </motion.div>
                </AnimatePresence>

                {/* Progress bar */}
                <div style={{
                  marginTop: '18px', height: '3px',
                  background: 'var(--line)', borderRadius: '100px', overflow: 'hidden',
                }}>
                  <motion.div
                    key={idx}
                    initial={{ width: '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 3.5, ease: 'linear' }}
                    style={{ height: '100%', background: '#b9f24a', borderRadius: '100px' }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ── Email form ── */}
          <div style={{ margin: '0 auto', width: '100%', maxWidth: '480px' }}>
            <AnimatePresence mode="wait">
              {(status === 'success' || status === 'duplicate') ? (
                <motion.div
                  key="done"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '15px',
                    background: 'var(--surface)',
                    border: '1px solid rgba(185,242,74,0.35)',
                    borderRadius: '13px', padding: '18px 22px',
                    width: '100%', textAlign: 'left',
                  }}
                >
                  {/* Check circle */}
                  <div style={{
                    flexShrink: 0, width: '38px', height: '38px', borderRadius: '50%',
                    background: '#b9f24a', display: 'grid', placeItems: 'center',
                    color: '#0b0c10',
                  }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '21px', lineHeight: 1.1, color: 'var(--ink)' }}>
                      {status === 'success' ? "You're on the list" : "Already registered"}
                    </div>
                    <div style={{ fontSize: '13.5px', color: 'var(--muted)', marginTop: '3px' }}>
                      {message}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.form key="form" onSubmit={handleSubmit} exit={{ opacity: 0 }}>
                  {/* Inline field — input + button in one container */}
                  <div style={{
                    display: 'flex', alignItems: 'stretch', gap: '8px',
                    background: 'var(--surface)',
                    border: `1px solid ${status === 'error' ? 'rgba(248,113,113,0.6)' : 'var(--line)'}`,
                    borderRadius: '13px', padding: '7px',
                    transition: 'border-color .25s ease, box-shadow .25s ease',
                  }}
                    onFocus={e => {
                      (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(185,242,74,0.55)';
                      (e.currentTarget as HTMLDivElement).style.boxShadow = '0 0 0 4px rgba(185,242,74,0.12)';
                    }}
                    onBlur={e => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                        (e.currentTarget as HTMLDivElement).style.borderColor = status === 'error' ? 'rgba(248,113,113,0.6)' : 'var(--line)';
                        (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
                      }
                    }}
                  >
                    <input
                      type="email"
                      value={email}
                      onChange={e => { setEmail(e.target.value); if (status === 'error') setStatus('idle'); }}
                      placeholder="you@example.com"
                      required
                      autoComplete="email"
                      style={{
                        flex: 1, minWidth: 0,
                        background: 'transparent', border: 'none', outline: 'none',
                        color: 'var(--ink)', fontFamily: 'var(--font-sans)',
                        fontSize: '16px', padding: '0 12px',
                      }}
                    />
                    <button
                      type="submit"
                      disabled={status === 'loading'}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '8px',
                        whiteSpace: 'nowrap',
                        background: status === 'loading' ? 'rgba(185,242,74,0.7)' : '#b9f24a',
                        color: '#0b0c10', border: 'none', cursor: status === 'loading' ? 'wait' : 'pointer',
                        fontFamily: 'var(--font-sans)', fontWeight: 600,
                        fontSize: '15px', letterSpacing: '.005em',
                        padding: '13px 20px', borderRadius: '8px',
                        transition: 'transform .18s ease, filter .2s ease',
                        opacity: status === 'loading' ? 0.7 : 1,
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.02)'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)'; }}
                    >
                      {status === 'loading' ? 'Joining…' : <>Join the waitlist <span>→</span></>}
                    </button>
                  </div>

                  {/* Note */}
                  <p style={{
                    marginTop: '13px', fontSize: '13.5px', textAlign: 'center',
                    color: status === 'error' ? 'rgba(248,113,113,0.9)' : 'var(--faint)',
                  }}>
                    {status === 'error' ? message : 'No spam — just your early-access invite when Logek opens.'}
                  </p>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* ── Footer ── */}
        <footer style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          fontFamily: 'var(--font-mono)', fontSize: '11px',
          letterSpacing: '.1em', textTransform: 'uppercase',
          color: 'var(--faint)', paddingTop: '24px',
          flexWrap: 'wrap', gap: '8px',
        }}>
          <span>© 2026 Logek</span>
          <span>A vocabulary worth keeping.</span>
        </footer>
      </div>
    </div>
  );
}
