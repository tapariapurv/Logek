# Logek — Asset Generation Prompts

Detailed prompts for every image/audio/video asset the app currently needs.
Generate with whatever tool you like, then drop files at the **destination path**
listed under each item — those paths already match what the code expects (or
are noted where a code change is needed to wire them in).

## Brand reference (include this context with every image prompt)

- **Name**: Logek — an adaptive vocabulary-learning app
- **Mood**: premium, minimal, focused, "quiet confidence" — not playful/cartoonish
- **Background**: near-black `#0c0e13` (primary), `#191b22` (surface), `#20232e` (elevated)
- **Accent**: vivid lime-green `#b9f24a` (glows, highlights, primary actions) — this
  is the ONLY saturated color; everything else is near-black/white/gray
- **Text**: off-white `#f4f5f7`
- **Mark**: a single diamond/rhombus (a square rotated 45°) in lime-green — this is
  the existing icon motif, reuse it rather than inventing a new symbol
- **Typography feel**: display text uses a refined serif (Instrument Serif) —
  literary, editorial, NOT techy/geometric-sans. Body/UI text is a modern
  geometric sans (Space Grotesk).
- **Style keywords**: dark mode, glassmorphism accents, soft glow (not neon/garish),
  generous negative space, high contrast, editorial/literary premium feel —
  think a cross between a language-learning app and a design-forward reading app.
  Avoid: cartoon mascots, bright multi-color palettes, cluttered illustrations,
  stock-photo people.

---

## Images

### 1. App icon (PWA / favicon)

**Prompt**:
> Minimalist app icon for a premium vocabulary-learning app called "Logek". A
> single flat geometric diamond (a square rotated 45°) rendered in vivid
> lime-green (#b9f24a) with a soft outer glow, centered on a solid near-black
> background (#0c0e13). No text, no gradient fill inside the diamond (flat
> color only), no drop shadow besides the glow, no additional shapes. Crisp
> vector-flat aesthetic, perfectly centered, generous padding around the mark
> (mark should occupy about 55% of the canvas). Square 1:1 composition.

**Sizes/destination** (export the same design at each size):
| Size | Path |
|---|---|
| 512×512 PNG | `public/icons/icon-512.png` |
| 192×192 PNG | `public/icons/icon-192.png` |
| 180×180 PNG (Apple touch icon) | `public/icons/apple-touch-icon.png` |
| 32×32 PNG (favicon fallback) | `public/favicon-32.png` |
| SVG (vector master) | `public/favicon.svg` — replace the existing placeholder file |

*Note: `public/favicon.svg` and `public/icons.svg` currently contain unrelated
leftover template art (a purple flash icon, a bluesky icon) — replace them.*

### 2. Wordmark lockup (icon + "Logek" text)

**Prompt**:
> A horizontal logo lockup: the same lime-green (#b9f24a) diamond mark from the
> app icon, followed by the wordmark "Logek" set in an elegant, refined serif
> typeface (editorial/literary feel, similar in spirit to Instrument Serif or
> Tiempos) in off-white (#f4f5f7), lowercase "ogek" with capital "L". Transparent
> background. The diamond should sit slightly above the text baseline, sized to
> roughly match the cap-height of the wordmark, with a small consistent gap
> between mark and text. No tagline, no additional decoration. Clean vector
> style, exportable at large size without quality loss.

**Destination**: `public/logo-lockup.png` (transparent PNG, ~2400×600, for use
in READMEs, social previews, and marketing contexts — not currently referenced
in app code, so this is for external use e.g. GitHub README header).

### 3. Social share / Open Graph image

**Prompt**:
> A 1200×630px social-media preview card for "Logek — Words worth keeping."
> Near-black background (#0c0e13) with a very subtle radial lime-green glow
> emanating from the upper-left, fading to black. Centered-left composition:
> the lime-green diamond mark + "Logek" serif wordmark lockup near the top,
> and below it in smaller off-white sans-serif text: "Adaptive vocabulary
> learning — powered by spaced repetition." On the right third of the image,
> a subtle, softly-glowing large single word rendered in an elegant serif,
> like "ephemeral" or "perspicacious", faded to ~15% opacity as a background
> texture element — not competing with the main text. Premium editorial
> aesthetic, lots of negative space, no clutter, no photos of people, no
> generic laptop/phone mockups.

**Destination**: `public/og-image.png` (1200×630 PNG). *Requires a follow-up
code change*: add `<meta property="og:image" content="/og-image.png">` and
`<meta name="twitter:card" content="summary_large_image">` to `index.html`.

### 4. Onboarding slide illustrations (3 needed)

Currently the onboarding screen (`src/components/auth/OnboardingScreen.tsx`)
uses plain emoji (🧠 ⚡ 🏆) as slide art. These prompts replace them with
custom illustrations matching the brand instead.

**4a — "Learn smarter, not harder" (adaptive difficulty)**
> A minimal abstract illustration representing "adaptive difficulty" for a
> dark-mode app. On a near-black (#0c0e13) background, show a simple line
> graph / ascending staircase-like curve rendered in thin lime-green
> (#b9f24a) strokes, with 3-4 small diamond nodes (matching the brand mark)
> placed along the curve at increasing heights, each glowing softly. Extremely
> minimal, more "data visualization as art" than illustration — no brain
> imagery, no characters, no gradients besides soft glow. Square composition,
> plenty of negative space, mark occupies the center ~50% of the frame.

**4b — "Spaced repetition built in" (review cycle)**
> A minimal abstract illustration representing a repeating review cycle for a
> dark-mode app. On a near-black (#0c0e13) background, show a thin circular
> arrow/orbit path in lime-green (#b9f24a), with 3 small diamond marks
       orbiting along it at different points, one glowing brighter than the
> others (representing "due for review"). Extremely minimal line-art style,
> no clock imagery, no characters. Square composition, generous padding.

**4c — "Track your progress" (growth)**
> A minimal abstract illustration representing progress/achievement for a
> dark-mode app. On a near-black (#0c0e13) background, show 4-5 thin
> lime-green (#b9f24a) vertical bars of increasing height (like a minimal bar
> chart), each topped with a small glowing diamond mark, the tallest bar's
> diamond glowing brightest. No numbers, no text, no trophy/medal imagery.
> Square composition, generous padding, minimal line-art style matching 4a/4b.

**Sizes/destination**: 800×800 PNG (or SVG if your tool supports it), transparent
or near-black background:
- `src/assets/onboarding-adaptive.png`
- `src/assets/onboarding-repetition.png`
- `src/assets/onboarding-progress.png`

*Requires a follow-up code change* to swap the `emoji` field in the `SLIDES`
array in `OnboardingScreen.tsx` for `<img>` tags pointing at these files.

### 5. Empty-state illustrations (Review screen, 3 needed)

`src/screens/ReviewScreen.tsx`'s `EmptyState` component currently uses emoji
(🎉 🌱 💪). Same treatment as onboarding — minimal line-art diamonds, not
cartoon mascots.

**5a — "All caught up!" (due-for-review empty state)**
> A single lime-green (#b9f24a) diamond mark on a near-black (#0c0e13)
> background, with a small thin checkmark made of two short glowing
> lime-green strokes overlapping the bottom-right of the diamond. Extremely
> minimal, flat, no other elements. Square composition, generous padding.

**5b — "No unknown words" (empty)**
> A single lime-green (#b9f24a) diamond mark outline (stroke only, not
> filled) on a near-black (#0c0e13) background, rendered very faintly/thin as
> if just sprouting — evoking new growth without literal plant imagery.
> Extremely minimal, flat. Square composition, generous padding.

**5c — "No weak words" (empty)**
> A single lime-green (#b9f24a) diamond mark on a near-black (#0c0e13)
> background, rendered solid and bold with a subtle outward glow suggesting
> strength/solidity. Extremely minimal, flat. Square composition, generous
> padding. Should read as visually "stronger/bolder" than 5b.

**Sizes/destination**: 400×400 PNG, transparent or near-black:
- `src/assets/empty-due.png`
- `src/assets/empty-unknown.png`
- `src/assets/empty-weak.png`

*Requires a follow-up code change* to swap the `emoji` field in the
`messages` object in `ReviewScreen.tsx` for `<img>` tags.

### 6. Achievement badge icon set

Referenced conceptually by `src/services/achievements.ts` (streaks, mastery
milestones, accuracy, level milestones) but currently rendered as plain emoji
in-app. A polished badge set would need one prompt per tier — if you want
these, tell me the exact achievement list from `achievements.ts` first so the
prompts can match the real milestones instead of guessing; skipping detailed
prompts here to avoid generating assets for achievements that don't exist.

---

## Audio

All SFX should be **short** (under 1.5s except the fanfare), **clean/crisp**,
no music-bed, mono or stereo OK, delivered as `.mp3` (best web compatibility)
at 44.1kHz. Sound character should match the brand: understated, premium,
"quiet confidence" — think a high-end app's haptic-adjacent sound design
(e.g. Things 3, Arc browser), NOT game-show/cartoon SFX.

### 1. Correct answer chime
**Prompt**: A short, clean, satisfying two-note ascending chime (like a soft
marimba or glass-like tone), bright but not harsh, conveying quiet
positive confirmation rather than excitement. Duration ~0.4s. No reverb tail
longer than the note itself. Should feel premium and understated, like a
notification sound on a high-end device, not a game "ding".

### 2. Incorrect answer tone
**Prompt**: A short, soft, low-pitched single tone or muted double-tap sound
conveying "not quite" without being harsh, negative, or buzzer-like. Duration
~0.3s. Should feel neutral/informative rather than punishing — no comedic
"wah-wah" trombone, no harsh buzzer.

### 3. Level-up fanfare
**Prompt**: A short celebratory musical flourish, 1.5–2 seconds, built from
3–5 ascending bright chime notes (same tonal family as the correct-answer
chime, but longer and layered), ending on a warm sustained final note.
Premium and satisfying, like unlocking an achievement in a well-designed app
— not a game-show trumpet fanfare, no vocal "tada", no crowd cheering.

### 4. Coin/reward pickup
**Prompt**: A very short, light, high-pitched "pip" or soft metallic tick
sound, ~0.15–0.2s, conveying a small reward being added. Subtle enough to
play multiple times in a row (e.g. earning several coins) without becoming
annoying or repetitive-sounding.

### 5. Streak milestone
**Prompt**: A short warm "whoosh into a soft chime" sound, ~0.6s, evoking
momentum/fire building — but using only clean tonal/synth elements, no
literal fire crackle sample, no cartoon whoosh. Should feel distinct from
the level-up fanfare (warmer/lower register) so users can tell the two
celebrations apart by ear.

### 6. UI tap / button press
**Prompt**: An extremely short, soft, low-volume "click" or "tap" sound,
~0.05–0.1s, for general button-press feedback. Should be nearly subliminal —
felt more than heard — with no pitch/tonal quality, just a clean transient.

### 7. Session complete
**Prompt**: A short, warm, resolved musical phrase, ~1.5s, conveying
completion/satisfaction — like closing a chapter. Should use the same tonal
palette as the other chimes (so the whole sound set feels like one cohesive
instrument) but end on a full, settled final chord rather than an ascending
run. Distinct from the level-up fanfare (more "settled", less "exciting").

**Destination for all 7 files**: `src/assets/sfx/` (new directory) as
`correct.mp3`, `incorrect.mp3`, `level-up.mp3`, `coin.mp3`, `streak.mp3`,
`tap.mp3`, `session-complete.mp3`. *Requires a follow-up code change* — there
is currently no audio-playback code in the app (only `src/utils/haptics.ts`
for vibration); a small `src/utils/sfx.ts` helper would need to be added to
wire these in at the same trigger points haptics already fire from.

---

## Video

### 1. Waitlist hero background loop (optional, nice-to-have)

**Prompt**: A subtle, seamless-looping ambient background video, 6–10
seconds, near-black (#0c0e13) background with a very slow, soft lime-green
(#b9f24a) radial glow that gently pulses/drifts (like slow breathing light),
plus 3–5 faint thin diamond outline shapes slowly drifting upward and fading,
like embers rising very slowly. Extremely subtle and slow-moving — must not
distract from foreground text readability when placed behind the waitlist
landing page copy. No hard cuts, must loop seamlessly (first and last frame
match). 1920×1080, mp4 (H.264) and a webm fallback.

**Destination**: `public/hero-loop.mp4` + `public/hero-loop.webm`. *Requires
a follow-up code change* to add a `<video autoplay muted loop playsinline>`
element behind the hero content in `src/components/waitlist/WaitlistPage.tsx`.
Keep the file size small (under ~2MB) since it autoplays on page load — ask
your generation tool to compress/optimize for web if possible.

### 2. Product demo clip (optional, for landing page or App Store-style listing)

**Prompt**: N/A — this should be a real screen recording of the actual app
(word card → know-check → MCQ → correct answer → XP popup → level-up), not
an AI-generated video, since it needs to accurately represent the real UI.
Use a screen recorder against `npm run dev` or the deployed site instead of
a generation prompt.

---

## Priority order (if generating everything isn't feasible right now)

1. App icon (#1) — needed for PWA install / browser tab, currently shows
   unrelated placeholder art
2. Social share image (#3) — first impression when the link is shared anywhere
3. SFX set (#1–3 audio: correct/incorrect/level-up) — biggest "feel" upgrade
   for the core learning loop
4. Everything else is polish, in any order you like
