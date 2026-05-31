# Logek — Session Memory

## Project: Adaptive Vocabulary Learning App
**Started**: 2026-05-31
**Last Updated**: 2026-05-31

## What This App Is
A mobile-first PWA that teaches vocabulary through adaptive difficulty, spaced repetition, and gamification. Users swipe through word cards, get challenged with MCQs, and the system continuously calibrates to their vocabulary level.

## Architecture Decisions (Recorded)
1. React 18 + Vite + TypeScript + TailwindCSS + Framer Motion
2. Firebase: Auth (Google), Firestore, Analytics, Cloud Functions
3. SM-2 algorithm for SRS (proven, well-documented, battle-tested)
4. Bayesian Elo-style skill estimation for adaptive difficulty
5. PWA (not native) for fastest deploy path
6. Zustand for state (lightweight, no boilerplate)

## Firestore Collections
- `users/{uid}` — profile, xp, level, streaks, vocabularyScore
- `words/{wordId}` — word metadata, difficulty, API data
- `userWordProgress/{uid}/words/{wordId}` — per-user word state
- `reviews/{uid}/queue/{wordId}` — SRS review queue
- `waitlist/{docId}` — email, timestamp, source, status
- `achievements/{uid}/earned/{achievementId}` — earned achievements

## Design System (FROM Logek (offline).html reference — FINAL)
- BG: #0c0e13  (oklch 0.158 0.012 264)
- Surface: #191b22  (oklch 0.205 0.014 264)
- Elevated: #20232e
- Ink: #f4f5f7  (oklch 0.96 0.004 264)
- Muted: #a8aab8  (oklch 0.72 0.012 264)
- Faint: #6b6d7e  (oklch 0.56 0.012 264)
- ACCENT: #b9f24a  (oklch 0.88 0.17 132) ← LIME GREEN (not purple)
- Line: rgba(244,245,247,0.13)
- Line-soft: rgba(244,245,247,0.07)
- Display font: Instrument Serif (serif) — used for logo + big headings
- Body font: Space Grotesk — used for all UI text
- Mono font: JetBrains Mono
- Border radii: 6/8/13/18/30px + pill (100px)
- Logo: rotated square diamond in #b9f24a + "Logek" in Instrument Serif
- Tagline: "Words worth keeping"
- Card shadow: 0 40px 80px -40px rgba(0,0,0,.7), inset 0 1px 0 var(--line-soft)
- Buttons: pill-shaped (border-radius: 100px), primary = lime fill dark text

## Info Needed from User (Saved for Later)
1. Firebase config (API key, auth domain, project ID, etc.)
2. Google OAuth Client ID + Secret
3. Vocabulary API documentation + key
4. Word Difficulty API documentation + key  
5. HTML UI reference file (will update design system when received)

## Build Progress — COMPLETE ✅
- [x] CLAUDE.md + MEMORY.md
- [x] package.json (React 18, Firebase 10, Framer Motion, Zustand, Tailwind)
- [x] Vite + TypeScript + Tailwind + PostCSS config
- [x] PWA manifest + service worker
- [x] Design system tokens (index.css with CSS vars + Tailwind config)
- [x] src/types/index.ts — all core types
- [x] src/services/firebase.ts — Firebase init
- [x] src/services/auth.ts — Google sign-in, profile management, streaks
- [x] src/services/analytics.ts — Firebase Analytics wrapper
- [x] src/services/waitlist.ts — Firestore waitlist (PRIORITY, COMPLETE)
- [x] src/services/words.ts — Dictionary API + curated word pools
- [x] src/services/srs.ts — SM-2 spaced repetition
- [x] src/services/learning.ts — Adaptive difficulty engine
- [x] src/services/challenges.ts — MCQ generator (definition/synonym/antonym)
- [x] src/services/achievements.ts — Achievement system
- [x] src/store/authStore.ts — Zustand auth state
- [x] src/store/learnStore.ts — Zustand learn state machine
- [x] src/utils/cn.ts, haptics.ts, format.ts
- [x] src/components/ui/ — Button, Badge, ProgressBar, Skeleton, XPPopup, BottomNav
- [x] src/components/auth/OnboardingScreen.tsx
- [x] src/components/waitlist/WaitlistPage.tsx
- [x] src/screens/LearnScreen.tsx
- [x] src/screens/ProgressScreen.tsx
- [x] src/screens/ReviewScreen.tsx
- [x] src/screens/ProfileScreen.tsx
- [x] src/App.tsx — root app with auth gate + waitlist mode
- [x] firebase.json — hosting + functions + firestore config
- [x] firestore.rules — secure per-user access
- [x] firestore.indexes.json — optimized queries
- [x] functions/src/index.ts — Cloud Functions (user deletion, difficulty, review scheduling)
- [x] .gitignore, .env.example, .env.local template
- [x] Production build: ✅ PASSING

## API Integration Plan
- **Dictionary API**: Free Dictionary API (api.dictionaryapi.dev) — no key required
- **Difficulty API**: TBD from user — will process in background via Cloud Functions
- **Caching**: Cache word data in Firestore to avoid repeated API calls

## Adaptive Engine Summary
- User starts at skill level 5.0 (0–10 scale)
- Each correct answer: `skill += learning_rate * (1 - confidence)`
- Each wrong answer: `skill -= learning_rate * confidence`
- Word difficulty matched to `[skill - 1.5, skill + 1.5]` window
- Confidence decays over time (forgetting curve)
