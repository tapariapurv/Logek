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

const WORDS_COLLECTION = 'words';
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const DICT_API = 'https://api.dictionaryapi.dev/api/v2/entries/en';

// ---- Curated word lists by difficulty ----
// These are fallback pools used when the difficulty API isn't configured
const WORD_POOLS: Record<DifficultyCategory, string[]> = {
  beginner: [
    'happy', 'sad', 'fast', 'slow', 'big', 'small', 'good', 'bad', 'easy', 'hard',
    'warm', 'cold', 'bright', 'dark', 'clean', 'dirty', 'new', 'old', 'full', 'empty',
    'loud', 'quiet', 'rich', 'poor', 'safe', 'dangerous', 'kind', 'cruel', 'brave', 'afraid',
  ],
  elementary: [
    'anxious', 'curious', 'grateful', 'humble', 'patient', 'stubborn', 'vivid', 'crucial',
    'fragile', 'genuine', 'hostile', 'modest', 'precise', 'subtle', 'versatile', 'ambiguous',
    'benign', 'concise', 'diligent', 'earnest', 'fluent', 'gloomy', 'hasty', 'immense',
    'jovial', 'keen', 'lucid', 'mellow', 'naive', 'obscure', 'prompt', 'quaint', 'robust',
  ],
  intermediate: [
    'aberrant', 'acrimony', 'ameliorate', 'anomalous', 'apocryphal', 'arduous', 'ascetic',
    'benevolent', 'cacophony', 'candid', 'caustic', 'circumspect', 'clandestine', 'cogent',
    'complacent', 'complicit', 'concede', 'contentious', 'contrite', 'culpable', 'dearth',
    'debilitate', 'decorous', 'deleterious', 'denounce', 'desolate', 'didactic', 'diffident',
    'discern', 'disdain', 'disparate', 'dissemble', 'ebullient', 'egregious', 'elusive',
    'eminent', 'empirical', 'enigmatic', 'ephemeral', 'equivocal', 'exacerbate', 'exculpate',
  ],
  advanced: [
    'abstruse', 'acquiesce', 'adumbrate', 'alacrity', 'anachronism', 'anathema', 'antithesis',
    'apropos', 'arcane', 'ardor', 'assiduous', 'astute', 'atavistic', 'attenuate', 'august',
    'auspicious', 'avarice', 'Byzantine', 'capricious', 'capitulate', 'castigate', 'chicanery',
    'cognizant', 'conflagration', 'conundrum', 'covet', 'cupidity', 'decadent', 'deft',
    'demagogue', 'derisive', 'desultory', 'diaphanous', 'diffidence', 'dilettante', 'disabuse',
    'discursive', 'dissonance', 'dogmatic', 'ebullience', 'effrontery', 'egregious', 'eleemosynary',
    'enervate', 'ennui', 'equanimity', 'ersatz', 'esoteric', 'eulogy', 'evanescent', 'exigent',
    'expedient', 'expunge', 'extemporaneous', 'fatuous', 'felicitous', 'fervid', 'flagrant',
  ],
  expert: [
    'abeyance', 'abnegate', 'abscission', 'abstemious', 'accretion', 'acerbic', 'acumen',
    'adventitious', 'aegis', 'aeonian', 'afflatus', 'agglomerate', 'allay', 'allegory',
    'alluvial', 'ameliorate', 'amorphous', 'anachronistic', 'anfractuous', 'anodyne',
    'antinomy', 'apocryphal', 'apothegm', 'apposite', 'apprise', 'arcadian', 'arrogate',
    'asceticism', 'asperity', 'asseverate', 'attrition', 'augury', 'austerity', 'autodidact',
    'baleful', 'bathos', 'beatitude', 'bifurcate', 'blandishment', 'bouleversement',
    'bowdlerize', 'calumny', 'canard', 'captious', 'celerity', 'chimera', 'circumlocution',
    'clamorous', 'clerisy', 'cogitation', 'colloquy', 'comity', 'concupiscent', 'confabulate',
    'contumacious', 'contumely', 'convivial', 'crepuscular', 'culpatory', 'delectation',
    'deliquesce', 'denouement', 'deracinate', 'desideratum', 'deus ex machina', 'dilatory',
    'discombobulate', 'discomfit', 'dissipation', 'divagation', 'doyen', 'draconian',
    'duress', 'élan', 'emolument', 'encomium', 'endemic', 'enervation', 'engross',
    'equivocate', 'erudition', 'eschew', 'etiolated', 'excoriate', 'execrate', 'exiguous',
    'expatiate', 'expostulate', 'expurgate', 'extirpate', 'fecund', 'febrile', 'filibuster',
    'flummery', 'foment', 'fortuitous', 'fractious', 'fulminate', 'galvanize', 'garrulous',
    'gauche', 'gestation', 'grandiloquent', 'gregarious', 'guileless', 'gustatory',
    'halcyon', 'harangue', 'harridan', 'hegemony', 'heresy', 'histrionic', 'hubris',
    'hypocrisy', 'iconoclast', 'ignominious', 'immutable', 'impecunious', 'impugn',
    'inarticulate', 'inchoate', 'incipient', 'inimical', 'iniquitous', 'insipid',
    'intransigent', 'inveterate', 'iridescent', 'jeremiad', 'lachrymose', 'laconic',
    'languid', 'lassitude', 'latent', 'loquacious', 'lucid', 'lugubrious', 'luminous',
    'machiavellian', 'magnanimous', 'malevolent', 'malfeasance', 'malleable', 'mendacious',
    'meretricious', 'mercurial', 'metamorphosis', 'misanthrope', 'mitigate', 'modicum',
    'moribund', 'munificent', 'myopic', 'nebulous', 'nefarious', 'neologism', 'nihilism',
    'nocturnal', 'obdurate', 'obfuscate', 'obsequious', 'obstreperous', 'officious',
    'oleaginous', 'ominous', 'onerous', 'opaque', 'opprobrious', 'oscillate', 'ostensible',
    'ostentatious', 'paean', 'palliate', 'panacea', 'panegyric', 'paradigm', 'paradox',
    'pariah', 'parsimony', 'partisan', 'pastoral', 'pathological', 'paucity', 'peccadillo',
    'pedantic', 'pejorative', 'penitent', 'perfidious', 'perfunctory', 'perspicacious',
    'pertinacious', 'petulant', 'philistine', 'phlegmatic', 'picaresque', 'piquant',
    'pithy', 'placate', 'platitude', 'plethora', 'poignant', 'polemic', 'pompous',
    'ponderous', 'portentous', 'pragmatic', 'precipitous', 'precocious', 'preponderate',
    'presuppose', 'prevaricate', 'pristine', 'probity', 'proclivity', 'profligate',
    'propitious', 'prosaic', 'proscribe', 'punctilious', 'quagmire', 'querulous',
    'quixotic', 'quotidian', 'rancorous', 'rapacious', 'ratiocinate', 'recalcitrant',
    'rectitude', 'redolent', 'refractory', 'remonstrate', 'renounce', 'reprobate',
    'reproach', 'repudiate', 'resentment', 'resilient', 'restive', 'reticent',
    'reverent', 'rhetoric', 'risible', 'sacrosanct', 'sagacious', 'salient',
    'sanctimonious', 'sanguine', 'sardonic', 'saturnine', 'scrupulous', 'sedulous',
    'serendipity', 'sycophantic', 'tendentious', 'tergiversate', 'timorous',
    'torpid', 'tortuous', 'truculent', 'turbid', 'turgid', 'ubiquitous',
    'umbrage', 'unctuous', 'usurp', 'variegated', 'venal', 'veneration',
    'veracious', 'verbose', 'vicarious', 'vicissitudes', 'vigilant', 'virulent',
    'vitriolic', 'vituperate', 'vociferous', 'voluble', 'wanton', 'whimsical',
    'zealotry', 'zenith', 'zephyr',
  ],
};

// ---- Difficulty scoring (fallback when no API) ----
function estimateDifficulty(word: string): { score: number; category: DifficultyCategory } {
  const len = word.length;
  // Simple heuristic: length + syllable count approximation
  const syllables = word
    .toLowerCase()
    .replace(/[aeiou]{2,}/g, 'a') // coalesce vowel clusters
    .split('')
    .filter(c => 'aeiou'.includes(c)).length || 1;

  const raw = (len * 0.3 + syllables * 0.7);
  const score = Math.min(10, Math.max(0, (raw - 2) * 1.2));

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

async function fetchFromAPI(word: string): Promise<Word | null> {
  try {
    const res = await fetchWithRetry(`${DICT_API}/${encodeURIComponent(word)}`);
    if (!res.ok) return null;

    const data: DictionaryAPIResponse[] = await res.json();
    if (!data || data.length === 0) return null;

    const entry = data[0];
    const meanings = entry.meanings ?? [];

    const definitions = meanings.flatMap(m =>
      m.definitions.map(d => ({
        partOfSpeech: m.partOfSpeech,
        definition: d.definition,
        example: d.example,
        synonyms: d.synonyms,
        antonyms: d.antonyms,
      }))
    );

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

    const phonetic =
      entry.phonetic ??
      entry.phonetics?.find(p => p.text)?.text ??
      undefined;

    const difficulty = estimateDifficulty(entry.word);

    const wordData: Word = {
      id: entry.word.toLowerCase(),
      word: entry.word,
      phonetic,
      partOfSpeech: meanings[0]?.partOfSpeech ?? 'unknown',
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

// ---- Get word (cache-first) ----
export async function getWord(wordStr: string): Promise<Word | null> {
  const id = wordStr.toLowerCase().trim();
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

  // Shuffle and return
  const shuffled = shuffleArray(unseenWords.length > 0 ? unseenWords : pool);
  return shuffled.slice(0, count);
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
