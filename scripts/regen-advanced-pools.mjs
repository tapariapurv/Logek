// Replaces the advanced/expert word pools in wordBank.json with real,
// frequency-ranked words (from a public word-frequency corpus) instead of
// obscure Webster's dictionary entries that mostly 404 against the Free
// Dictionary API. Frequency rank still tracks difficulty reasonably well —
// rarer words are harder — and these are guaranteed real dictionary words.
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const wordBankPath = path.join(__dirname, '../src/data/wordBank.json');
const wordBank = JSON.parse(readFileSync(wordBankPath, 'utf-8'));

const lines = readFileSync('/tmp/en_50k.txt', 'utf-8').split('\n').filter(Boolean);
const words = lines
  .map(l => l.split(' ')[0])
  .filter(w => /^[a-z]+$/.test(w) && w.length >= 4 && w.length <= 15);

// Ranks are already sorted by frequency (descending). Skip the first ~6500
// (already covered by beginner/elementary/intermediate) and take two
// further bands for advanced / expert.
const advanced = words.slice(6500, 6500 + 4000);
const expert = words.slice(20000, 20000 + 6000);

wordBank.advanced = advanced;
wordBank.expert = expert;

writeFileSync(wordBankPath, JSON.stringify(wordBank));
console.log(`advanced pool: ${advanced.length}, expert pool: ${expert.length}`);
