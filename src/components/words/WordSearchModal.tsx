// ============================================================
// LOGEK — Word Search
// Look up any word's full definition on demand (cache-first, same
// pipeline as the Learn queue — local bank → Firestore → live API).
// ============================================================

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getWord } from '../../services/words';
import { WordDetailCard } from './WordDetailCard';
import type { Word } from '../../types';

export function WordSearchModal({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Word | null>(null);
  const [notFound, setNotFound] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const term = query.trim();
    if (!term) return;
    setLoading(true);
    setNotFound(false);
    setResult(null);
    const word = await getWord(term);
    setLoading(false);
    if (word) setResult(word);
    else setNotFound(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[10vh]"
      style={{ background: 'rgba(0,0,0,0.5)' }}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: -16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -16, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        className="w-full max-w-md max-h-[76vh] overflow-y-auto no-scrollbar"
        onClick={e => e.stopPropagation()}
      >
        <form onSubmit={handleSearch} className="card mb-2 flex items-center gap-2">
          <span className="text-text-muted">🔍</span>
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search any word…"
            className="flex-1 bg-transparent outline-none text-text-primary text-base"
          />
          <button type="button" onClick={onClose} className="text-text-muted text-sm px-2">
            Close
          </button>
        </form>

        <AnimatePresence mode="wait">
          {loading && (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="card flex items-center justify-center py-10">
              <motion.span
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.1, repeat: Infinity }}
                className="text-text-muted text-sm"
              >
                Looking it up…
              </motion.span>
            </motion.div>
          )}
          {!loading && notFound && (
            <motion.div key="notfound" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="card text-center py-8">
              <span className="text-2xl">🤔</span>
              <p className="text-text-secondary text-sm mt-2">No dictionary entry found for "{query.trim()}".</p>
            </motion.div>
          )}
          {!loading && result && (
            <motion.div key="result" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <WordDetailCard word={result} showDifficulty />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
