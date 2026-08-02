// ============================================================
// LOGEK — Word Service
// Fetches word data from Free Dictionary API.
// Caches results in Firestore to avoid repeated calls.
// ============================================================

import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  where,
  getDocs,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from './firebase';
import type { Word, DictionaryAPIResponse, DifficultyCategory } from '../types';
import wordBankData from '../data/wordBank.json';

const WORDS_COLLECTION = 'words';
// Dictionary definitions don't change — cache is effectively permanent
// (1 year) rather than re-fetching. This collection is shared across every
// user, so it doubles as a growing, always-warming word database: the more
// the app is used, the more words load instantly from Firestore instead of
// hitting the external API at all.
const CACHE_TTL_MS = 365 * 24 * 60 * 60 * 1000;
// api.dictionaryapi.dev is the hosted instance of the open-source
// meetDeveloper/freeDictionaryAPI project — same data source either way.
const DICT_API = 'https://api.dictionaryapi.dev/api/v2/entries/en';

// ---- Word pool ----
// Generated from macOS's bundled Webster's dictionary (/usr/share/dict/words,
// public domain), bucketed by the same difficulty heuristic used below.
// ~1200 words per tier instead of a small hand-picked list.
const WORD_POOLS: Record<DifficultyCategory, string[]> = wordBankData as Record<DifficultyCategory, string[]>;


// ---- Difficulty lookup ----
// beginner/elementary/intermediate are bucketed by real word-frequency rank
// (common words are easy); advanced/expert by length+syllable complexity
// (genuinely rare vocabulary isn't in a top-10k frequency list anyway).
// A reverse lookup from the generated word bank is authoritative — the old
// length/syllable-only heuristic mis-scored plenty of short-but-obscure
// words (e.g. "abfarad") as easy just because they were short.
const CATEGORY_SCORE: Record<DifficultyCategory, number> = {
  beginner: 1, elementary: 3, intermediate: 5, advanced: 7, expert: 9,
};
const WORD_CATEGORY_LOOKUP = new Map<string, DifficultyCategory>();
for (const cat of Object.keys(WORD_POOLS) as DifficultyCategory[]) {
  for (const w of WORD_POOLS[cat]) WORD_CATEGORY_LOOKUP.set(w, cat);
}

function estimateDifficultyHeuristic(word: string): number {
  const len = word.length;
  const syllables = word
    .toLowerCase()
    .replace(/[aeiou]{2,}/g, 'a')
    .split('')
    .filter(c => 'aeiou'.includes(c)).length || 1;
  const raw = (len * 0.3 + syllables * 0.7);
  return Math.min(10, Math.max(0, (raw - 2) * 1.2));
}

function estimateDifficulty(word: string): { score: number; category: DifficultyCategory } {
  const known = WORD_CATEGORY_LOOKUP.get(word.toLowerCase());
  if (known) return { score: CATEGORY_SCORE[known], category: known };

  // Not in our bank (e.g. a word typed into a custom list) — fall back to
  // the heuristic so it still gets a reasonable difficulty estimate.
  const score = estimateDifficultyHeuristic(word);
  let category: DifficultyCategory;
  if (score < 2) category = 'beginner';
  else if (score < 4) category = 'elementary';
  else if (score < 6) category = 'intermediate';
  else if (score < 8) category = 'advanced';
  else category = 'expert';
  return { score, category };
}

// ---- Fetch word from Free Dictionary API ----
// The free API rejects bursts of concurrent requests (connection resets /
// transient 500s), so a failed request gets one retry after a short delay.
async function fetchWithRetry(url: string, retries = 3, delayMs = 400): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url);
  } catch (e) {
    if (retries <= 0) throw e;
    await new Promise(r => setTimeout(r, delayMs));
    return fetchWithRetry(url, retries - 1, delayMs * 2);
  }
  // 429/5xx are transient under load — a 404 (word not found) is not.
  if ((res.status === 429 || res.status >= 500) && retries > 0) {
    await new Promise(r => setTimeout(r, delayMs));
    return fetchWithRetry(url, retries - 1, delayMs * 2);
  }
  return res;
}

// Wiktionary (the source behind api.dictionaryapi.dev) often returns a word
// as several homograph *entries* — e.g. "sent" comes back as the Estonian
// currency subdivision AND separately as a "scent" variant, with neither
// entry containing the actual "past tense of send" sense. Whichever entry
// happens to be first is often the more obscure one. Boilerplate phrasings
// like these mark a definition as a poor pick for the "primary" sense shown
// in quizzes, even though they're valid dictionary content.
const OBSCURE_DEFINITION_PATTERN =
  /subdivision of currency|monetary unit|unit of currency|former currency|coin (used|equal)|cent(im)?o\b|\bkopek\b|obsolete (form|spelling)|archaic (form|spelling)|alternative (form|spelling) of|dialectal form of|used chiefly in|\ba surname\b|\ba genus of|\ba village in|\ba town in|\ba district in|\ba municipality in|\bplural of\b|\binitialism of\b|\babbreviation of\b|\bacronym of\b|\bslang\b|\bvulgar\b|\bderogatory\b|\bnonstandard\b|\bobsolete\b|\barchaic\b|\bdated\b|\bdialect(al)?\b|\bcounterfeit\b|\(definite, with/i;

async function fetchFromAPI(word: string): Promise<Word | null> {
  try {
    const res = await fetchWithRetry(`${DICT_API}/${encodeURIComponent(word)}`);
    if (!res.ok) return null;

    const data: DictionaryAPIResponse[] = await res.json();
    if (!data || data.length === 0) return null;

    // Merge meanings across every homograph entry instead of only data[0] —
    // otherwise a better/more common sense living in a later entry gets
    // silently discarded.
    const meanings = data.flatMap(entry => entry.meanings ?? []);
    const primaryEntry = data[0];

    let definitions = meanings.flatMap(m =>
      m.definitions.map(d => ({
        partOfSpeech: m.partOfSpeech,
        definition: d.definition,
        example: d.example,
        synonyms: d.synonyms,
        antonyms: d.antonyms,
      }))
    );
    // Push obscure/archaic/slang senses to the back — the quiz uses
    // definitions[0] as the "primary" definition to test on.
    definitions = [
      ...definitions.filter(d => !OBSCURE_DEFINITION_PATTERN.test(d.definition)),
      ...definitions.filter(d => OBSCURE_DEFINITION_PATTERN.test(d.definition)),
    ];

    const allSynonyms = [
      ...new Set([
        ...meanings.flatMap(m => m.synonyms ?? []),
        ...meanings.flatMap(m => m.definitions.flatMap(d => d.synonyms ?? [])),
      ])
    ].slice(0, 10);

    const allAntonyms = [
      ...new Set([
        ...meanings.flatMap(m => m.antonyms ?? []),
        ...meanings.flatMap(m => m.definitions.flatMap(d => d.antonyms ?? [])),
      ])
    ].slice(0, 10);

    const examples = meanings
      .flatMap(m => m.definitions.map(d => d.example ?? ''))
      .filter(Boolean)
      .slice(0, 5);

    // Firestore rejects `undefined` field values — use null instead, or the
    // cache write silently fails and this word never gets cached.
    const phonetic =
      data.map(e => e.phonetic).find(Boolean) ??
      data.flatMap(e => e.phonetics ?? []).find(p => p.text)?.text ??
      null;

    const difficulty = estimateDifficulty(primaryEntry.word);

    const wordData: Word = {
      id: primaryEntry.word.toLowerCase(),
      word: primaryEntry.word,
      phonetic,
      partOfSpeech: definitions[0]?.partOfSpeech ?? meanings[0]?.partOfSpeech ?? 'unknown',
      definitions,
      synonyms: allSynonyms,
      antonyms: allAntonyms,
      examples,
      difficulty: {
        score: difficulty.score,
        category: difficulty.category,
        gradeLevel: Math.ceil(difficulty.score * 1.6 + 1),
        evaluatedAt: Date.now(),
      },
      apiSource: 'dictionary-api',
      fetchedAt: Date.now(),
    };

    return wordData;
  } catch (e) {
    console.warn('[Words] API fetch failed for:', word, e);
    return null;
  }
}

// ---- Static pre-seeded metadata (public/data/words-<category>.json) ----
// Bundled as plain static assets (not part of the JS bundle) rather than
// Firestore documents, so the first 750+ words per tier resolve with a
// single cached HTTP fetch and zero network round-trip to Firestore/the
// dictionary API on every fresh device.
const localCategoryCache = new Map<DifficultyCategory, Promise<Record<string, Word>>>();

function loadLocalCategory(category: DifficultyCategory): Promise<Record<string, Word>> {
  let promise = localCategoryCache.get(category);
  if (!promise) {
    const base = import.meta.env.BASE_URL ?? '/';
    promise = fetch(`${base}data/words-${category}.json`)
      .then(res => (res.ok ? res.json() : {}))
      .catch(() => ({}));
    localCategoryCache.set(category, promise);
  }
  return promise;
}

async function getFromLocalBank(id: string): Promise<Word | null> {
  const category = WORD_CATEGORY_LOOKUP.get(id);
  if (!category) return null;
  const data = await loadLocalCategory(category);
  return data[id] ?? null;
}

// ---- Get word (local bank → Firestore cache → live API) ----
export async function getWord(wordStr: string): Promise<Word | null> {
  const id = wordStr.toLowerCase().trim();

  const local = await getFromLocalBank(id);
  if (local) return local;

  const ref = doc(db, WORDS_COLLECTION, id);

  // Check cache — best-effort; a Firestore hiccup shouldn't block fetching
  // the word from the dictionary API.
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const cached = snap.data() as Word;
      const age = Date.now() - (cached.fetchedAt ?? 0);
      if (age < CACHE_TTL_MS) return cached;
    }
  } catch (e) {
    console.warn('[Words] Cache read failed for:', id, e);
  }

  // Fetch fresh
  const wordData = await fetchFromAPI(id);
  if (!wordData) return null;

  // Cache in Firestore — best-effort, never blocks returning the word.
  try {
    await setDoc(ref, wordData);
  } catch (e) {
    console.warn('[Words] Cache write failed for:', id, e);
  }
  return wordData;
}

// ---- Batched cache lookup ----
// Firestore reads are fast and handle concurrency fine (unlike the external
// dictionary API) — check every candidate word's cache in parallel instead
// of one at a time, so previously-seen words (by anyone, since this cache
// is shared) appear near-instantly.
export async function getCachedWords(wordStrs: string[]): Promise<Map<string, Word>> {
  const ids = wordStrs.map(w => w.toLowerCase().trim());
  const map = new Map<string, Word>();

  // Local static bank first — no network round-trip beyond a cached
  // per-category JSON fetch, and covers the large majority of words.
  const remaining: string[] = [];
  const localResults = await Promise.all(ids.map(id => getFromLocalBank(id)));
  localResults.forEach((word, i) => {
    if (word) map.set(ids[i], word);
    else remaining.push(ids[i]);
  });
  if (remaining.length === 0) return map;

  const results = await Promise.all(
    remaining.map(id =>
      getDoc(doc(db, WORDS_COLLECTION, id))
        .then(snap => (snap.exists() ? (snap.data() as Word) : null))
        .catch(() => null)
    )
  );
  results.forEach((word, i) => {
    if (word && Date.now() - (word.fetchedAt ?? 0) < CACHE_TTL_MS) {
      map.set(remaining[i], word);
    }
  });
  return map;
}

// ---- Get words by difficulty for adaptive learning ----
export async function getWordsForLevel(
  userId: string,
  difficultyMin: number,
  difficultyMax: number,
  count: number = 10
): Promise<string[]> {
  // Determine categories to pull from
  const targetCategories = getCategories(difficultyMin, difficultyMax);

  // Get words user hasn't seen recently from Firestore cache
  const seenWordIds = await getRecentlySeenWords(userId, 200);

  // Build pool from curated lists
  const pool: string[] = [];
  for (const cat of targetCategories) {
    pool.push(...WORD_POOLS[cat]);
  }

  // Filter out seen words
  const unseenWords = pool.filter(w => !seenWordIds.has(w));
  const candidates = unseenWords.length > 0 ? unseenWords : pool;

  // Data-driven targeting: the 5 difficulty buckets are coarse, but the
  // user's skill estimate (from the Elo-style update in learning.ts) is a
  // precise 0–10 score. Rank candidates by closeness to the midpoint of the
  // current window and shortlist the closest ones before shuffling, so
  // selection tracks the user's actual measured ability more tightly than
  // uniform random sampling across a whole bucket would.
  const center = (difficultyMin + difficultyMax) / 2;
  const ranked = candidates
    .map(w => ({ w, dist: Math.abs(estimateDifficulty(w).score - center) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, Math.max(count * 4, 40))
    .map(r => r.w);

  return shuffleArray(ranked).slice(0, count);
}

function getCategories(min: number, max: number): DifficultyCategory[] {
  const categories: DifficultyCategory[] = [];
  if (max >= 0 && min <= 2) categories.push('beginner');
  if (max >= 2 && min <= 4) categories.push('elementary');
  if (max >= 4 && min <= 6) categories.push('intermediate');
  if (max >= 6 && min <= 8) categories.push('advanced');
  if (max >= 8) categories.push('expert');
  return categories.length > 0 ? categories : ['intermediate'];
}

async function getRecentlySeenWords(userId: string, maxWords: number): Promise<Set<string>> {
  try {
    const q = query(
      collection(db, `userWordProgress/${userId}/words`),
      orderBy('updatedAt', 'desc'),
      limit(maxWords)
    );
    const snap = await getDocs(q);
    return new Set(snap.docs.map(d => d.id));
  } catch {
    return new Set();
  }
}

function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export { WORD_POOLS, shuffleArray };
