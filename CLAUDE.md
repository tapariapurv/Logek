# Logek — Adaptive Vocabulary Learning App

## Project Overview
Logek is a production-grade adaptive vocabulary learning platform. It uses spaced repetition, intelligent difficulty calibration, and gamification to help users systematically expand their vocabulary.

## Tech Stack
- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: TailwindCSS + custom design tokens
- **Animations**: Framer Motion
- **State**: Zustand
- **Backend**: Firebase (Auth, Firestore, Analytics, Cloud Functions)
- **APIs**: Free Dictionary API + Word Difficulty API (keys TBD)
- **Routing**: React Router v6

## Directory Structure
```
Logek/
├── src/
│   ├── components/
│   │   ├── ui/           # Design system primitives (Button, Card, Badge, etc.)
│   │   ├── auth/         # Google Sign-In, onboarding
│   │   ├── learn/        # Word cards, MCQ, swipe interaction
│   │   ├── progress/     # Stats, streaks, XP, charts
│   │   ├── review/       # SRS queue, weak words
│   │   └── profile/      # Settings, account, logout
│   ├── screens/          # Full-page screen components
│   ├── services/
│   │   ├── firebase.ts   # Firebase init (config TBD)
│   │   ├── auth.ts       # Auth service
│   │   ├── words.ts      # Dictionary API integration
│   │   ├── difficulty.ts # Word difficulty API
│   │   ├── learning.ts   # Adaptive difficulty engine
│   │   └── srs.ts        # SM-2 spaced repetition
│   ├── store/            # Zustand global stores
│   ├── hooks/            # Custom React hooks
│   ├── types/            # TypeScript interfaces
│   └── utils/            # Helpers, constants
├── functions/            # Firebase Cloud Functions
├── firebase.json
├── firestore.rules
└── firestore.indexes.json
```

## Key Design Decisions
1. **PWA-first** (not React Native) — fastest path to deploy + test; easy to convert later
2. **Firebase modular SDK v10** — tree-shaking, smaller bundles
3. **SM-2 SRS** implemented client-side with Firestore sync — offline-capable
4. **Adaptive engine** uses Bayesian estimation of user skill level (0–10 scale)
5. **Waitlist** is a standalone deployable module — no auth required

## Environment Variables Needed (from user)
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
VITE_GOOGLE_CLIENT_ID=
VITE_VOCABULARY_API_KEY=
VITE_DIFFICULTY_API_KEY=
VITE_DIFFICULTY_API_URL=
```

## Build Commands
```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run preview      # Preview production build
npm run deploy       # Deploy to Firebase Hosting
npm run functions    # Deploy Cloud Functions
```

## Current Status
- [x] Scaffold + config (Vite + React 18 + TypeScript + Tailwind + Framer Motion)
- [x] Design system (dark premium theme, design tokens, utility classes)
- [x] Waitlist — FULLY FUNCTIONAL (Firebase Firestore, duplicate check, validation, analytics)
- [x] Authentication (Google Sign-In, persistent sessions, logout, account deletion)
- [x] Learn tab (word cards, know-check flow, MCQ challenges, XP/SRS recording)
- [x] Progress tab (level, XP, vocab score, streaks, achievements, breakdown)
- [x] Review tab (SRS queue, unknown/weak word lists, expandable cards)
- [x] Profile tab (user info, stats, settings, delete account with confirmation)
- [x] Adaptive engine (Bayesian Elo skill estimation, XP system, level progression)
- [x] SRS system (SM-2 algorithm, ease factor, interval scheduling)
- [x] Cloud Functions (user cleanup, difficulty processing, review scheduling, stat repair)
- [x] Firestore rules (secure per-user access, waitlist write-only from client)
- [x] Firestore indexes (optimized queries for all use cases)
- [x] PWA manifest + service worker (offline caching, installable)
- [x] .gitignore, .env.example, .env.local template
- [x] Production build: ✅ PASSING

## Next Steps (need user input)
1. Add Firebase config to `.env.local` → app becomes fully functional
2. Deploy waitlist: `VITE_SHOW_WAITLIST=true npm run deploy`
3. Deploy full app: `VITE_SHOW_WAITLIST=false npm run deploy`
4. Provide HTML UI reference → update design system to match
5. Provide vocabulary API docs + key → wire up `services/words.ts`
6. Provide difficulty API docs + key → wire up Cloud Function

## Awaiting from User
- [ ] Firebase project config (to fill `.env.local`)
- [ ] Google OAuth client ID + secret
- [ ] Vocabulary API docs + key
- [ ] Word difficulty API docs + key
- [ ] HTML UI reference file (design system will be updated to match)
