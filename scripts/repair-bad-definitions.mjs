// One-off repair: re-fetch a small set of words whose cached "primary"
// definition was an obscure/archaic/slang sense (see OBSCURE_DEFINITION_PATTERN
// in build-word-metadata.mjs) using the fixed multi-entry-merging parser.
import { readFileSync, writeFileSync } from 'fs';

const DICT_API = 'https://api.dictionaryapi.dev/api/v2/entries/en';
const OBSCURE_DEFINITION_PATTERN =
  /subdivision of currency|monetary unit|unit of currency|former currency|coin (used|equal)|cent(im)?o\b|\bkopek\b|obsolete (form|spelling)|archaic (form|spelling)|alternative (form|spelling) of|dialectal form of|used chiefly in|\ba surname\b|\ba genus of|\ba village in|\ba town in|\ba district in|\ba municipality in|\bplural of\b|\binitialism of\b|\babbreviation of\b|\bacronym of\b|\bslang\b|\bvulgar\b|\bderogatory\b|\bnonstandard\b|\bobsolete\b|\barchaic\b|\bdated\b|\bdialect(al)?\b|\bcounterfeit\b|\(definite, with/i;

function parseEntry(data, category, categoryScore) {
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
      score: categoryScore,
      category,
      gradeLevel: Math.ceil(categoryScore * 1.6 + 1),
      evaluatedAt: Date.now(),
    },
    apiSource: 'dictionary-api',
    fetchedAt: Date.now(),
  };
}

const CATEGORY_SCORE = { beginner: 1, elementary: 3, intermediate: 5, advanced: 7, expert: 9 };
const flagged = JSON.parse(readFileSync('/tmp/flagged.json', 'utf-8'));

const byCategory = {};
for (const { cat, w } of flagged) (byCategory[cat] ??= []).push(w);

for (const [cat, words] of Object.entries(byCategory)) {
  const path = `public/data/words-${cat}.json`;
  const bank = JSON.parse(readFileSync(path, 'utf-8'));
  for (const w of words) {
    const res = await fetch(`${DICT_API}/${encodeURIComponent(w)}`);
    if (!res.ok) { console.log('skip (no entry)', cat, w); continue; }
    const data = await res.json();
    const before = bank[w]?.definitions[0]?.definition;
    bank[w] = parseEntry(data, cat, CATEGORY_SCORE[cat]);
    const after = bank[w].definitions[0]?.definition;
    console.log(cat, w, '\n  before:', before, '\n  after: ', after);
  }
  writeFileSync(path, JSON.stringify(bank));
}
console.log('repair done');
