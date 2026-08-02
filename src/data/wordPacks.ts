// ============================================================
// LOGEK — Vocabulary Packs
// Curated word lists purchasable with coins in the shop. Real learning
// content (not cosmetics) — buying one permanently unlocks it to practice
// like a custom list. Words resolve through the normal getWord() pipeline
// (local bank → Firestore cache → live API) same as everything else.
// ============================================================

import type { WordPackDef } from '../types';

export const WORD_PACKS: WordPackDef[] = [
  {
    id: 'gre-power',
    name: 'GRE Power Words',
    emoji: '🎓',
    cost: 80,
    description: 'Classic graduate-exam vocabulary — the words that show up again and again.',
    words: [
      'aberrant', 'cogent', 'ephemeral', 'laconic', 'obdurate', 'perfunctory',
      'quixotic', 'sanguine', 'taciturn', 'ubiquitous', 'vociferous', 'zealot',
      'abstruse', 'capricious', 'deleterious', 'effusive', 'fastidious',
      'garrulous', 'hackneyed', 'impetuous', 'juxtapose', 'mercurial',
      'obfuscate', 'placate', 'recalcitrant', 'sycophant', 'truculent',
      'verisimilitude', 'winsome', 'zenith',
    ],
  },
  {
    id: 'business-english',
    name: 'Business English',
    emoji: '💼',
    cost: 70,
    description: 'The vocabulary of meetings, strategy, and the workplace.',
    words: [
      'leverage', 'synergy', 'stakeholder', 'benchmark', 'negotiate', 'revenue',
      'deficit', 'acquisition', 'forecast', 'liability', 'portfolio', 'arbitrage',
      'consensus', 'delegate', 'entrepreneur', 'franchise', 'incentive',
      'logistics', 'merger', 'outsource', 'procurement', 'quota', 'rebrand',
      'subsidiary', 'turnover', 'overhead', 'equity', 'compliance',
    ],
  },
  {
    id: 'sat-vocabulary',
    name: 'SAT Vocabulary',
    emoji: '📝',
    cost: 70,
    description: 'High-frequency words from standardized reading and writing sections.',
    words: [
      'abate', 'benevolent', 'candor', 'deference', 'egregious', 'flagrant',
      'gregarious', 'hypothesis', 'incessant', 'jubilant', 'lucid', 'meticulous',
      'nostalgic', 'obsolete', 'pragmatic', 'quell', 'resilient', 'scrutinize',
      'tenacious', 'unprecedented', 'vindicate', 'whimsical', 'zealous',
      'ambiguous', 'conundrum', 'digress', 'empirical',
    ],
  },
  {
    id: 'emotions-feelings',
    name: 'Emotions & Feelings',
    emoji: '💭',
    cost: 50,
    description: 'Precise words for feelings that "happy" and "sad" can\'t capture.',
    words: [
      'elated', 'forlorn', 'apprehensive', 'euphoric', 'melancholy', 'indignant',
      'wistful', 'exuberant', 'dejected', 'serene', 'restless', 'contentment',
      'trepidation', 'exasperated', 'poignant', 'bittersweet', 'yearning',
      'jaded', 'ecstatic', 'despondent', 'complacent', 'nostalgic',
    ],
  },
];
