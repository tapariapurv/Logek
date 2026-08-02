// ============================================================
// LOGEK — Learn Screen
// Heart of the app. Word cards → know check → MCQ challenge → result.
// ============================================================

import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLearnStore } from '../store/learnStore';
import { useAuthStore } from '../store/authStore';
import { recordWordResult } from '../services/srs';
import { applyResultToProfile } from '../services/learning';
import { calculateXP } from '../services/learning';
import { checkAchievements } from '../services/achievements';
import { updateStreak } from '../services/auth';
import { consumeImmunity } from '../services/rewards';
import { LevelUpBurst } from '../components/ui/LevelUpBurst';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { XPPopup } from '../components/ui/XPPopup';
import { WordCardSkeleton } from '../components/ui/Skeleton';
import { haptics } from '../utils/haptics';
import { capitalize } from '../utils/format';
import { events } from '../services/analytics';
import toast from 'react-hot-toast';

export function LearnScreen() {
  const { user, updateUser } = useAuthStore();
  const {
    words, currentIndex, loading, error, waitingForMore,
    phase, challenge, lastResult,
    sessionStats,
    loadWords, nextWord, startChallenge, submitAnswer, showDefinition, addXP,
  } = useLearnStore();

  const [showXP, setShowXP] = useState(false);
  const [xpAmount, setXpAmount] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showLevelUp, setShowLevelUp] = useState<number | null>(null);

  // Apply a profile update, celebrating if it crossed a level threshold.
  const applyProfileUpdate = (updates: Partial<typeof user>) => {
    if (!user) return;
    if (updates?.level && updates.level > user.level) {
      setShowLevelUp(updates.level);
      setTimeout(() => setShowLevelUp(null), 2200);
    }
    updateUser({ ...user, ...updates });
  };

  const currentWord = words[currentIndex];

  // Load words on mount
  useEffect(() => {
    if (user) {
      loadWords(user.uid, user.vocabularyScore);
      updateStreak(user.uid, user).then(updated => updateUser(updated));
    }
  }, [user?.uid]);

  // Flash XP popup
  const flashXP = useCallback((xp: number) => {
    setXpAmount(xp);
    setShowXP(true);
    setTimeout(() => setShowXP(false), 1200);
  }, []);

  const handleKnowCheck = async (knows: boolean) => {
    if (!user || !currentWord) return;
    haptics.light();

    if (knows) {
      events.wordKnown(currentWord.id);
      startChallenge();
    } else {
      events.wordUnknown(currentWord.id);
      showDefinition();
      // Record as unknown in SRS
      await recordWordResult(user.uid, currentWord.id, currentWord.word, 'unknown');
      const updates = await applyResultToProfile(user, 'unknown', currentWord.difficulty.score);
      applyProfileUpdate(updates);
      // Check achievements
      const newAchievements = await checkAchievements(user.uid, { ...user, ...updates });
      newAchievements.forEach(a => toast(a.icon + ' ' + a.title, { duration: 3000 }));
    }
  };

  const handleAnswerSelect = async (option: string) => {
    if (!user || !currentWord || selectedOption) return;

    haptics.medium();
    setSelectedOption(option);
    const isCorrect = submitAnswer(option);

    if (isCorrect) {
      haptics.success();
      const xp = calculateXP('correct', currentWord.difficulty.score, user.vocabularyScore, user.dailyStreak);
      addXP(xp);
      flashXP(xp);
      events.challengeCorrect(currentWord.id, xp);
    } else {
      haptics.error();
      events.challengeIncorrect(currentWord.id);
    }

    // Persist result (SRS always records the true outcome for spaced repetition)
    const result = isCorrect ? 'correct' : 'incorrect';
    await recordWordResult(user.uid, currentWord.id, currentWord.word, result);

    // Immunity powerup cancels the profile-level penalty of a wrong answer
    if (!isCorrect && user.powerups.immunity > 0) {
      const immunityUpdate = await consumeImmunity(user);
      updateUser({ ...user, ...immunityUpdate });
      toast('🛡️ Immunity used — no penalty!', { icon: '🛡️' });
      return;
    }

    const updates = await applyResultToProfile(user, result, currentWord.difficulty.score);
    applyProfileUpdate(updates);

    const newAchievements = await checkAchievements(user.uid, { ...user, ...updates });
    newAchievements.forEach(a => toast(a.icon + ' ' + a.title, { duration: 3000 }));
  };

  const handleNext = () => {
    haptics.light();
    setSelectedOption(null);
    nextWord();
  };

  if (loading) return (
    <div className="flex-1 overflow-y-auto p-4">
      <WordCardSkeleton />
    </div>
  );

  if (error) return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4">
      <span className="text-4xl">😕</span>
      <p className="text-text-secondary">{error}</p>
      <Button onClick={() => user && loadWords(user.uid, user.vocabularyScore)}>Try Again</Button>
    </div>
  );

  if (waitingForMore) return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4">
      <motion.div
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 1.2, repeat: Infinity }}
        className="text-3xl"
      >
        ⚡
      </motion.div>
      <p className="text-text-secondary">Fetching your next word…</p>
    </div>
  );

  if (!currentWord) return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4">
      <span className="text-4xl">✨</span>
      <h3 className="text-xl font-bold text-text-primary">Session Complete!</h3>
      <div className="card w-full max-w-sm">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div><p className="text-2xl font-bold text-success">{sessionStats.correct}</p><p className="text-xs text-text-secondary">Correct</p></div>
          <div><p className="text-2xl font-bold text-error">{sessionStats.incorrect}</p><p className="text-xs text-text-secondary">Incorrect</p></div>
          <div><p className="text-2xl font-bold text-xp">{sessionStats.xpEarned}</p><p className="text-xs text-text-secondary">XP</p></div>
        </div>
      </div>
      <Button onClick={() => user && loadWords(user.uid, user.vocabularyScore)}>New Session</Button>
    </div>
  );

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar relative">
      <LevelUpBurst level={showLevelUp} />
      {/* Session progress bar */}
      <div className="px-4 pt-4 pb-2">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-text-muted font-medium">
            {currentIndex + 1} / {words.length}
          </span>
          <div className="flex items-center gap-1.5 text-xs text-xp font-semibold">
            <span>⚡</span>
            <span>{sessionStats.xpEarned} XP</span>
          </div>
        </div>
        <div className="h-1 bg-white/8 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-accent rounded-full"
            animate={{ width: `${((currentIndex + 1) / words.length) * 100}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
      </div>

      <div className="px-4 pb-6 relative">
        <AnimatePresence mode="popLayout">
          {/* PHASE: Know Check */}
          {phase === 'know_check' && (
            <motion.div
              key={`know-${currentIndex}`}
              initial={{ opacity: 0, x: 40, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -40, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.7 }}
            >
              <WordCard word={currentWord} />
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => handleKnowCheck(false)}
                  className="flex-1 py-4 rounded-2xl bg-bg-elevated border border-white/8 text-text-secondary font-semibold text-sm hover:border-error/40 hover:text-error active:scale-95 transition-all duration-200"
                >
                  Don't Know
                </button>
                <button
                  onClick={() => handleKnowCheck(true)}
                  className="flex-1 py-4 rounded-2xl bg-accent/10 border border-accent/20 text-accent font-semibold text-sm hover:bg-accent/20 active:scale-95 transition-all duration-200"
                >
                  I Know It ✓
                </button>
              </div>
            </motion.div>
          )}

          {/* PHASE: Challenge */}
          {phase === 'challenge' && challenge && (
            <motion.div
              key="challenge"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.7 }}
              className="relative"
            >
              <XPPopup xp={xpAmount} visible={showXP} />
              <div className="card mt-2 mb-4">
                <p className="text-xs text-text-muted uppercase tracking-wider mb-1">
                  {challenge.type === 'definition' ? 'Definition MCQ' : challenge.type === 'synonym' ? 'Synonym MCQ' : 'Antonym MCQ'}
                </p>
                <p className="text-text-primary font-semibold text-base leading-snug">
                  {challenge.question}
                </p>
              </div>
              <div className="flex flex-col gap-2.5">
                {challenge.options.map((option, i) => {
                  const isSelected = selectedOption === option;
                  const isCorrect = option === challenge.correctAnswer;
                  const showFeedback = selectedOption !== null;

                  let optionStyle = 'border-white/8 text-text-primary bg-bg-elevated hover:border-accent/40 hover:bg-accent/5';
                  if (showFeedback) {
                    if (isCorrect) optionStyle = 'border-success/40 bg-success/10 text-success';
                    else if (isSelected && !isCorrect) optionStyle = 'border-error/40 bg-error/10 text-error';
                    else optionStyle = 'border-white/5 text-text-muted bg-bg-surface';
                  }

                  return (
                    <motion.button
                      key={option}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.06 }}
                      onClick={() => !selectedOption && handleAnswerSelect(option)}
                      disabled={!!selectedOption}
                      className={`w-full text-left p-4 rounded-2xl border font-medium text-sm leading-snug transition-all duration-200 active:scale-98 ${optionStyle}`}
                    >
                      <span className="text-xs font-bold mr-2 opacity-60">
                        {['A', 'B', 'C', 'D'][i]}
                      </span>
                      {option}
                    </motion.button>
                  );
                })}
              </div>

              {selectedOption && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4"
                >
                  <div className={`card mb-3 border ${lastResult === 'correct' ? 'border-success/20 bg-success/5' : 'border-error/20 bg-error/5'}`}>
                    <p className={`font-semibold text-sm mb-1 ${lastResult === 'correct' ? 'text-success' : 'text-error'}`}>
                      {lastResult === 'correct' ? '✓ Correct!' : '✗ Incorrect'}
                    </p>
                    <p className="text-text-secondary text-xs">
                      {challenge.word.definitions[0]?.definition}
                    </p>
                  </div>
                  <Button variant="primary" fullWidth onClick={handleNext}>
                    Next Word →
                  </Button>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* PHASE: Definition (word unknown) */}
          {phase === 'definition' && (
            <motion.div
              key="definition"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.7 }}
            >
              <WordDefinitionCard word={currentWord} />
              <Button variant="primary" fullWidth onClick={handleNext} className="mt-4">
                Got it → Next Word
              </Button>
            </motion.div>
          )}

          {/* PHASE: Result */}
          {phase === 'result' && (
            <motion.div
              key="result"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {/* Handled inline in challenge phase */}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ---- Word Card Component ----
function WordCard({ word }: { word: import('../types').Word }) {
  return (
    <div className="card min-h-[280px] sm:min-h-[320px] flex flex-col justify-between mt-2">
      <div className="flex items-center justify-between">
        <Badge variant="default">{capitalize(word.partOfSpeech)}</Badge>
        <Badge
          variant={
            word.difficulty.category === 'expert' ? 'error' :
            word.difficulty.category === 'advanced' ? 'warning' :
            word.difficulty.category === 'intermediate' ? 'accent' : 'teal'
          }
        >
          {capitalize(word.difficulty.category)}
        </Badge>
      </div>

      <div className="py-6">
        <h2 className="text-4xl font-black text-text-primary tracking-tight mb-2">
          {word.word}
        </h2>
        {word.phonetic && (
          <p className="text-text-muted text-base font-mono">{word.phonetic}</p>
        )}
      </div>

      <p className="text-text-muted text-sm">
        Do you know this word?
      </p>
    </div>
  );
}

// ---- Word Definition Card ----
function WordDefinitionCard({ word }: { word: import('../types').Word }) {
  const def = word.definitions[0];

  return (
    <div className="card mt-2">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-3xl font-black text-text-primary tracking-tight">{word.word}</h2>
          {word.phonetic && <p className="text-text-muted text-sm font-mono mt-0.5">{word.phonetic}</p>}
        </div>
        <Badge variant="default">{capitalize(word.partOfSpeech)}</Badge>
      </div>

      {def && (
        <div className="space-y-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-text-muted mb-1">Definition</p>
            <p className="text-text-primary leading-relaxed">{def.definition}</p>
          </div>

          {(def.example || word.examples[0]) && (
            <div>
              <p className="text-xs uppercase tracking-wider text-text-muted mb-1">Example</p>
              <p className="text-text-secondary text-sm italic leading-relaxed">
                "{def.example || word.examples[0]}"
              </p>
            </div>
          )}

          {word.synonyms.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider text-text-muted mb-2">Synonyms</p>
              <div className="flex flex-wrap gap-1.5">
                {word.synonyms.slice(0, 5).map(s => (
                  <Badge key={s} variant="teal">{s}</Badge>
                ))}
              </div>
            </div>
          )}

          {word.antonyms.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider text-text-muted mb-2">Antonyms</p>
              <div className="flex flex-wrap gap-1.5">
                {word.antonyms.slice(0, 5).map(a => (
                  <Badge key={a} variant="error">{a}</Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex items-center gap-2 text-xs text-text-muted bg-bg-elevated rounded-xl p-3">
        <span>📌</span>
        <span>Added to your review queue</span>
      </div>
    </div>
  );
}
