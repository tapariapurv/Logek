// ============================================================
// LOGEK — Review Screen
// SRS queue, unknown words, weak words.
// ============================================================

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../store/authStore';
import { getDueReviewWords, getUnknownWords, getWeakWords, recordWordResult } from '../services/srs';
import { getWord } from '../services/words';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import toast from 'react-hot-toast';
import { Skeleton } from '../components/ui/Skeleton';
import { capitalize, formatRelativeTime } from '../utils/format';
import type { UserWordProgress, Word } from '../types';

type FilterTab = 'due' | 'unknown' | 'weak';

interface ReviewWordWithData {
  progress: UserWordProgress;
  wordData: Word | null;
}

export function ReviewScreen() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState<FilterTab>('due');
  const [items, setItems] = useState<ReviewWordWithData[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    setExpanded(null);
    loadWords();
  }, [user?.uid, tab]);

  const loadWords = async () => {
    if (!user) return;
    try {
      let progresses: UserWordProgress[] = [];
      if (tab === 'due') progresses = await getDueReviewWords(user.uid, 30);
      else if (tab === 'unknown') progresses = await getUnknownWords(user.uid);
      else progresses = await getWeakWords(user.uid);

      // Fetch word data in parallel (batches of 5)
      const withData: ReviewWordWithData[] = await Promise.all(
        progresses.map(async p => {
          const wordData = await getWord(p.wordId).catch(() => null);
          return { progress: p, wordData };
        })
      );
      setItems(withData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleGrade = async (wordId: string, word: string, result: 'correct' | 'incorrect') => {
    if (!user) return;
    try {
      await recordWordResult(user.uid, wordId, word, result);
      setItems(prev => prev.filter(it => it.progress.wordId !== wordId));
      toast.success(result === 'correct' ? 'Nice — marked as known!' : "Got it — we'll review this again soon.");
    } catch {
      toast.error('Could not save. Please try again.');
    }
  };

  const TABS: { id: FilterTab; label: string; emoji: string }[] = [
    { id: 'due', label: 'Due', emoji: '🔁' },
    { id: 'unknown', label: 'Unknown', emoji: '❓' },
    { id: 'weak', label: 'Weak', emoji: '⚠️' },
  ];

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col">
      {/* Header */}
      <div className="px-4 pt-6 pb-2">
        <h1 className="text-2xl font-black text-text-primary">Review</h1>
        <p className="text-text-secondary text-sm mt-0.5">Reinforce what you've learned</p>
      </div>

      {/* Tab selector */}
      <div className="flex gap-2 px-4 py-3">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
              tab === t.id
                ? 'bg-accent text-white'
                : 'bg-bg-elevated text-text-secondary border border-white/8 hover:border-accent/30'
            }`}
          >
            {t.emoji} {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 px-4 pb-6">
        {loading ? (
          <div className="space-y-3 mt-2">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
          </div>
        ) : items.length === 0 ? (
          <EmptyState tab={tab} />
        ) : (
          <div className="space-y-2 mt-2">
            {items.map(({ progress, wordData }, i) => (
              <motion.div
                key={progress.wordId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <ReviewCard
                  progress={progress}
                  wordData={wordData}
                  isExpanded={expanded === progress.wordId}
                  onToggle={() => setExpanded(e => e === progress.wordId ? null : progress.wordId)}
                  onGrade={result => handleGrade(progress.wordId, progress.word, result)}
                />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---- Review Card ----
function ReviewCard({
  progress, wordData, isExpanded, onToggle, onGrade
}: {
  progress: UserWordProgress;
  wordData: Word | null;
  isExpanded: boolean;
  onToggle: () => void;
  onGrade: (result: 'correct' | 'incorrect') => void;
}) {
  const statusColors: Record<string, 'default' | 'error' | 'warning' | 'teal'> = {
    unknown: 'error',
    weak: 'warning',
    known: 'teal',
    mastered: 'teal',
  };

  return (
    <div
      className="card cursor-pointer active:scale-98 transition-transform duration-100"
      onClick={onToggle}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-text-primary font-bold">{progress.word}</h3>
            <Badge variant={statusColors[progress.status] ?? 'default'}>
              {capitalize(progress.status)}
            </Badge>
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
            <span>✓ {progress.correctCount} correct</span>
            <span>✗ {progress.incorrectCount} incorrect</span>
            {progress.nextReviewAt && (
              <span>📅 {formatRelativeTime(progress.nextReviewAt)}</span>
            )}
          </div>
        </div>
        <motion.div
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-text-muted ml-2 flex-shrink-0"
        >
          ▾
        </motion.div>
      </div>

      <AnimatePresence>
        {isExpanded && wordData && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="pt-4 mt-4 border-t border-white/5 space-y-3">
              {wordData.definitions[0] && (
                <div>
                  <p className="text-xs text-text-muted uppercase tracking-wider mb-1">Definition</p>
                  <p className="text-text-secondary text-sm leading-relaxed">
                    {wordData.definitions[0].definition}
                  </p>
                </div>
              )}
              {wordData.examples[0] && (
                <p className="text-text-muted text-sm italic">"{wordData.examples[0]}"</p>
              )}
              {wordData.synonyms.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {wordData.synonyms.slice(0, 4).map(s => (
                    <Badge key={s} variant="teal">{s}</Badge>
                  ))}
                </div>
              )}
              {/* Mastery bar */}
              <div>
                <div className="flex justify-between text-xs text-text-muted mb-1">
                  <span>Mastery</span>
                  <span>{Math.round(progress.masteryScore)}%</span>
                </div>
                <div className="h-1 bg-white/8 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-success rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress.masteryScore}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
              </div>

              {/* Quick regrade actions */}
              <div className="flex gap-2 pt-1" onClick={e => e.stopPropagation()}>
                <Button variant="secondary" size="sm" fullWidth onClick={() => onGrade('incorrect')}>
                  Still learning
                </Button>
                <Button variant="primary" size="sm" fullWidth onClick={() => onGrade('correct')}>
                  I know it ✓
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---- Empty State ----
function EmptyState({ tab }: { tab: FilterTab }) {
  const messages = {
    due: { emoji: '🎉', title: 'All caught up!', desc: 'No words due for review. Keep learning new ones!' },
    unknown: { emoji: '🌱', title: 'No unknown words', desc: "Words you don't know will appear here." },
    weak: { emoji: '💪', title: 'No weak words', desc: "Words you've struggled with will appear here." },
  };
  const m = messages[tab];
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
      <span className="text-5xl">{m.emoji}</span>
      <p className="text-text-primary font-semibold">{m.title}</p>
      <p className="text-text-secondary text-sm max-w-xs">{m.desc}</p>
    </div>
  );
}
