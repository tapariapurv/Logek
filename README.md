<div align="center">

# ◆ Logek

### *Words worth keeping.*

**Adaptive vocabulary learning — powered by spaced repetition and intelligent difficulty calibration.**

[![Deploy](https://github.com/tapariapurv/Logek/actions/workflows/deploy.yml/badge.svg)](https://github.com/tapariapurv/Logek/actions/workflows/deploy.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white&labelColor=20232a)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white&labelColor=20232a)
![Firebase](https://img.shields.io/badge/Firebase-10-FFCA28?logo=firebase&logoColor=black&labelColor=20232a)

</div>

---

## What is Logek?

Logek learns your vocabulary level and adapts — showing you words that challenge without overwhelming. Get through a stack of word cards, prove you know them with definition, synonym, or antonym challenges, and watch your vocabulary score grow in real time.

- **Adaptive difficulty** — Bayesian skill estimation adjusts word difficulty after every answer
- **Spaced repetition** — SM-2 algorithm schedules reviews at exactly the right moment
- **Gamified progress** — XP, levels, streaks, and achievements keep you coming back
- **Swipe-based UX** — one word at a time, know it or learn it, no friction

---

## Features

| | |
|---|---|
| 🎴 **Word Cards** | Swipeable cards with pronunciation, part of speech, and usage |
| 🧠 **MCQ Challenges** | Definition, synonym, and antonym multiple choice — Vocabulary.com quality |
| 📈 **Vocabulary Score** | 0–10 skill estimate that converges on your true level over time |
| 🔁 **Review Queue** | Unknown and weak words resurface on a spaced repetition schedule |
| 🏆 **Achievements** | Milestones for streaks, mastery count, accuracy, and level |
| 🔥 **Streaks** | Daily and weekly streaks with XP multipliers |
| 🔐 **Auth** | Google Sign-In + email/password (verification, password reset), persistent sessions, account deletion |
| 🪙 **Coins & Powerups** | Earn coins per correct answer; spend on Streak Freeze and Immunity powerups |
| 🎨 **Unlockable Themes** | Accent-color themes purchased with coins, applied instantly via CSS variables |

---

## Stack

- **Frontend** — React 19 + TypeScript + Vite
- **Styling** — Tailwind CSS + Framer Motion
- **State** — Zustand
- **Backend** — Firebase (Auth · Firestore · Analytics · Cloud Functions)
- **Dictionary** — [Free Dictionary API](https://dictionaryapi.dev) (live definitions,
  no key) — word *selection* draws from a ~6,000-word bank generated from macOS's
  bundled Webster's dictionary, bucketed by difficulty (`src/data/wordBank.json`)
- **Waitlist** — Google Apps Script + Sheets (see `docs/APPS_SCRIPT_SETUP.md`)
- **PWA** — Installable, offline-capable via service worker

---

## Getting Started

```bash
# Install dependencies
npm install

# Add your Firebase config (copy from .env.example)
cp .env.example .env.local
# → fill in your VITE_FIREBASE_* values

# Start dev server
npm run dev
```

### Deploy

```bash
# Firebase Hosting
npm run deploy

# GitHub Pages (auto-deploys on push to main via GitHub Actions)
git push origin main
```

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in:

```
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
VITE_FIREBASE_MEASUREMENT_ID
```

Set `VITE_SHOW_WAITLIST=true` to deploy the waitlist landing page before the full app goes live.

---

<div align="center">

Made with ◆ by [tapariapurv](https://github.com/tapariapurv)

</div>
