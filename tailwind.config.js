/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ---- Core palette (from Logek reference) ----
        bg: {
          base:    '#0c0e13',   // oklch(0.158 0.012 264)
          surface: '#191b22',   // oklch(0.205 0.014 264)
          elevated:'#20232e',   // slightly above surface
        },
        // Accent: lime green  oklch(0.88 0.17 132) = #b9f24a
        // Overridable at runtime via CSS custom properties for theme switching
        // (see src/services/rewards.ts#applyThemeToDocument).
        accent: {
          DEFAULT: 'var(--color-accent, #b9f24a)',
          hover:   'var(--color-accent-hover, #c8f75e)',
          dim:     'var(--color-accent-dim, #b9f24a26)',
          muted:   'var(--color-accent-muted, #b9f24a0f)',
        },
        // Text hierarchy
        ink: '#f4f5f7',          // oklch(0.96 0.004 264)
        muted: '#a8aab8',        // oklch(0.72 0.012 264)
        faint: '#6b6d7e',        // oklch(0.56 0.012 264)
        // Semantic
        success: '#4ade80',
        error:   '#f87171',
        warning: '#fbbf24',
        // Gamification
        xp:      '#b9f24a',      // same as accent — reward is brand colour
        streak:  '#fb923c',
        mastered:'#4ade80',
        weak:    '#f87171',
        // Aliases for backwards compat in existing components
        text: {
          primary:   '#f4f5f7',
          secondary: '#a8aab8',
          muted:     '#6b6d7e',
          inverse:   '#0c0e13',
        },
        'bg-base':     '#0c0e13',
        'bg-surface':  '#191b22',
        'bg-elevated': '#20232e',
        'text-primary':   '#f4f5f7',
        'text-secondary': '#a8aab8',
        'text-muted':     '#6b6d7e',
      },
      fontFamily: {
        // Reference fonts
        display: ["'Instrument Serif'", 'Georgia', 'serif'],
        sans:    ["'Space Grotesk'", 'system-ui', 'sans-serif'],
        mono:    ["'JetBrains Mono'", 'ui-monospace', 'monospace'],
      },
      fontSize: {
        '2xs':    ['0.625rem',  { lineHeight: '0.875rem' }],
        xs:       ['0.75rem',   { lineHeight: '1rem' }],
        sm:       ['0.875rem',  { lineHeight: '1.25rem' }],
        base:     ['1rem',      { lineHeight: '1.5rem' }],
        lg:       ['1.125rem',  { lineHeight: '1.75rem' }],
        xl:       ['1.25rem',   { lineHeight: '1.75rem' }],
        '2xl':    ['1.5rem',    { lineHeight: '2rem' }],
        '3xl':    ['1.875rem',  { lineHeight: '2.25rem', letterSpacing: '-0.01em' }],
        '4xl':    ['2.25rem',   { lineHeight: '2.5rem',  letterSpacing: '-0.015em' }],
        '5xl':    ['3rem',      { lineHeight: '1',       letterSpacing: '-0.015em' }],
        'display':['clamp(2.75rem,9vw,3.75rem)', { lineHeight: '1', letterSpacing: '-0.015em' }],
      },
      borderRadius: {
        sm:   '6px',
        DEFAULT:'8px',
        md:   '13px',
        lg:   '18px',
        xl:   '30px',
        pill: '100px',
        '2xl':'18px',
        '3xl':'30px',
        '4xl':'2rem',
      },
      spacing: {
        safe:    'env(safe-area-inset-bottom)',
        'safe-top': 'env(safe-area-inset-top)',
      },
      animation: {
        'drift':     'drift 18s ease-in-out infinite alternate',
        'flip':      'flip 0.25s ease both',
        'rise':      'rise 0.3s ease both',
        'pulse-dot': 'pulseDot 2.4s ease-out infinite',
        'fade-in':   'fadeIn 0.25s ease',
        'slide-up':  'slideUp 0.3s ease both',
      },
      keyframes: {
        drift: {
          from: { transform: 'translate(0,0) scale(1)' },
          to:   { transform: 'translate(12px,-18px) scale(1.05)' },
        },
        flip: {
          from: { transform: 'translateY(8px)', opacity: '0' },
          to:   { transform: 'translateY(0)',   opacity: '1' },
        },
        rise: {
          from: { transform: 'translateY(16px)', opacity: '0' },
          to:   { transform: 'translateY(0)',    opacity: '1' },
        },
        pulseDot: {
          '0%':   { boxShadow: '0 0 0 0 rgba(185,242,74,0.55)' },
          '70%':  { boxShadow: '0 0 0 9px transparent' },
          '100%': { boxShadow: '0 0 0 0 transparent' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        slideUp: {
          from: { transform: 'translateY(20px)', opacity: '0' },
          to:   { transform: 'translateY(0)',    opacity: '1' },
        },
      },
      boxShadow: {
        'card':      '0 40px 80px -40px rgba(0,0,0,.7), inset 0 1px 0 rgba(255,255,255,0.05)',
        'card-sm':   '0 4px 24px rgba(0,0,0,.4)',
        'accent':    '0 0 16px rgba(185,242,74,0.35)',
        'accent-lg': '0 0 32px rgba(185,242,74,0.5)',
        'btn':       '0 2px 12px rgba(185,242,74,0.25)',
      },
      backgroundImage: {
        'accent-radial': 'radial-gradient(circle, rgba(185,242,74,0.22), transparent 62%)',
        'hero-radial':   'radial-gradient(120% 90% at 70% 25%, rgba(185,242,74,0.18), transparent 70%)',
        'surface-grad':  'linear-gradient(180deg, rgba(32,35,46,0.92) 0%, #191b22 100%)',
      },
    },
  },
  plugins: [],
}
