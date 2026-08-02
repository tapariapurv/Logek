// Fetches full dictionary metadata (definitions, phonetic, synonyms, antonyms,
// examples) for 750+ words per difficulty tier from the Free Dictionary API and
// writes one static JSON file per tier into public/data/. The app fetches these
// as plain static assets at runtime (not bundled into the JS), so most words
// resolve instantly with zero API/Firestore round-trip.
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const wordBank = JSON.parse(readFileSync(path.join(__dirname, '../src/data/wordBank.json'), 'utf-8'));
const OUT_DIR = path.join(__dirname, '../public/data');
mkdirSync(OUT_DIR, { recursive: true });

const CATEGORY_SCORE = { beginner: 1, elementary: 3, intermediate: 5, advanced: 7, expert: 9 };
const PER_CATEGORY = 750;
const DICT_API = 'https://api.dictionaryapi.dev/api/v2/entries/en';
const CONCURRENCY = 4;
const BATCH_DELAY_MS = 250;

function estimateDifficulty(word, category) {
  return { score: CATEGORY_SCORE[category], category };
}

// Same obscure-sense heuristic as src/services/words.ts#OBSCURE_DEFINITION_PATTERN
// — keep these two in sync.
const OBSCURE_DEFINITION_PATTERN =
  /subdivision of currency|monetary unit|unit of currency|former currency|coin (used|equal)|cent(im)?o\b|\bkopek\b|obsolete (form|spelling)|archaic (form|spelling)|alternative (form|spelling) of|dialectal form of|used chiefly in|\ba surname\b|\ba genus of|\ba village in|\ba town in|\ba district in|\ba municipality in|\bplural of\b|\binitialism of\b|\babbreviation of\b|\bacronym of\b|\bslang\b|\bvulgar\b|\bderogatory\b|\bnonstandard\b|\bobsolete\b|\barchaic\b|\bdated\b|\bdialect(al)?\b|\bcounterfeit\b|\(definite, with/i;

function parseEntry(word, category, data) {
  // Merge meanings across every homograph entry — data[0] alone can discard
  // a better/more common sense that Wiktionary filed under a later entry.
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
  definitions = [
    ...definitions.filter(d => !OBSCURE_DEFINITION_PATTERN.test(d.definition)),
    ...definitions.filter(d => OBSCURE_DEFINITION_PATTERN.test(d.definition)),
  ];
  const allSynonyms = [...new Set([
    ...meanings.flatMap(m => m.synonyms ?? []),
    ...meanings.flatMap(m => m.definitions.flatMap(d => d.synonyms ?? [])),
  ])].slice(0, 10);
  const allAntonyms = [...new Set([
    ...meanings.flatMap(m => m.antonyms ?? []),
    ...meanings.flatMap(m => m.definitions.flatMap(d => d.antonyms ?? [])),
  ])].slice(0, 10);
  const examples = meanings
    .flatMap(m => m.definitions.map(d => d.example ?? ''))
    .filter(Boolean)
    .slice(0, 5);
  const phonetic =
    data.map(e => e.phonetic).find(Boolean) ??
    data.flatMap(e => e.phonetics ?? []).find(p => p.text)?.text ??
    null;
  const difficulty = estimateDifficulty(primaryEntry.word, category);

  return {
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
}

async function fetchWithRetry(url, retries = 3, delayMs = 400) {
  let res;
  try {
    res = await fetch(url);
  } catch (e) {
    if (retries <= 0) throw e;
    await new Promise(r => setTimeout(r, delayMs));
    return fetchWithRetry(url, retries - 1, delayMs * 2);
  }
  if ((res.status === 429 || res.status >= 500) && retries > 0) {
    await new Promise(r => setTimeout(r, delayMs));
    return fetchWithRetry(url, retries - 1, delayMs * 2);
  }
  return res;
}

async function fetchWord(word, category) {
  try {
    const res = await fetchWithRetry(`${DICT_API}/${encodeURIComponent(word)}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || data.length === 0) return null;
    return parseEntry(word, category, data);
  } catch {
    return null;
  }
}

async function buildCategory(category) {
  const outPath = path.join(OUT_DIR, `words-${category}.json`);
  const existing = existsSync(outPath) ? JSON.parse(readFileSync(outPath, 'utf-8')) : {};

  // Low-frequency tiers (advanced/expert) draw from an obscure word list with
  // a low hit-rate against the API (lots of 404s for archaic/technical
  // entries) — keep pulling further into the pool until target is reached
  // or the whole pool is exhausted, instead of giving up after one slice.
  const tried = new Set(Object.keys(existing));
  const pool = wordBank[category];
  let poolIdx = 0;
  let attempted = 0;

  console.log(`[${category}] have ${tried.size}, target ${PER_CATEGORY}...`);

  while (Object.keys(existing).length < PER_CATEGORY && poolIdx < pool.length) {
    const batch = [];
    while (batch.length < CONCURRENCY && poolIdx < pool.length) {
      const w = pool[poolIdx++];
      if (!tried.has(w.toLowerCase())) batch.push(w);
    }
    if (batch.length === 0) break;
    batch.forEach(w => tried.add(w.toLowerCase()));

    const results = await Promise.all(batch.map(w => fetchWord(w, category)));
    results.forEach((w, idx) => {
      if (w) existing[batch[idx].toLowerCase()] = w;
    });
    attempted += batch.length;
    await new Promise(r => setTimeout(r, BATCH_DELAY_MS));
    if (attempted % 80 === 0) {
      console.log(`[${category}] attempted ${attempted}/${pool.length} (have ${Object.keys(existing).length}/${PER_CATEGORY})`);
      writeFileSync(outPath, JSON.stringify(existing));
    }
  }
  writeFileSync(outPath, JSON.stringify(existing));
  console.log(`[${category}] done: ${Object.keys(existing).length} words saved to ${outPath}`);
}

const categories = process.argv[2] ? [process.argv[2]] : Object.keys(wordBank);
for (const cat of categories) {
  await buildCategory(cat);
}
