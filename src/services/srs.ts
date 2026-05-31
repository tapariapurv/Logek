// ============================================================
// LOGEK — Spaced Repetition System (SM-2 Algorithm)
// Based on the SM-2 algorithm by Piotr Wozniak.
// ============================================================

import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from './firebase';
import type { UserWordProgress, WordStatus, ReviewItem } from '../types';

// ---- SM-2 Constants ----
const DEFAULT_EASE_FACTOR = 2.5;
const MIN_EASE_FACTOR = 1.3;
const INITIAL_INTERVALS = [1, 6]; // days for first two reps

// SM-2 performance grades (0–5)
// 5 - perfect response
// 4 - correct response after a hesitation
// 3 - correct response with serious difficulty
// 2 - incorrect response, correct seemed easy to recall
// 1 - incorrect response, correct seemed difficult
// 0 - blackout

export type SM2Grade = 0 | 1 | 2 | 3 | 4 | 5;

function gradeFromResult(result: 'correct' | 'incorrect' | 'unknown'): SM2Grade {
  switch (result) {
    case 'correct':   return 4;
    case 'incorrect': return 2;
    case 'unknown':   return 1;
  }
}

// ---- SM-2 Core Algorithm ----
function applyS2(
  repetitions: number,
  easeFactor: number,
  interval: number,
  grade: SM2Grade
): { repetitions: number; easeFactor: number; interval: number } {
  let newEaseFactor = easeFactor + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02));
  newEaseFactor = Math.max(MIN_EASE_FACTOR, newEaseFactor);

  let newRepetitions = repetitions;
  let newInterval = interval;

  if (grade < 3) {
    // Failed — reset
    newRepetitions = 0;
    newInterval = 1;
  } else {
    newRepetitions = repetitions + 1;
    if (repetitions === 0) {
      newInterval = INITIAL_INTERVALS[0];
    } else if (repetitions === 1) {
      newInterval = INITIAL_INTERVALS[1];
    } else {
      newInterval = Math.round(interval * newEaseFactor);
    }
  }

  return {
    repetitions: newRepetitions,
    easeFactor: newEaseFactor,
    interval: newInterval,
  };
}

// ---- Get or create user word progress ----
export async function getUserWordProgress(
  userId: string,
  wordId: string
): Promise<UserWordProgress | null> {
  const ref = doc(db, `userWordProgress/${userId}/words`, wordId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return snap.data() as UserWordProgress;
}

// ---- Create initial word progress record ----
export async function initWordProgress(
  userId: string,
  wordId: string,
  word: string,
  initialStatus: WordStatus = 'unknown'
): Promise<UserWordProgress> {
  const now = Date.now();
  const progress: UserWordProgress = {
    wordId,
    word,
    status: initialStatus,
    easeFactor: DEFAULT_EASE_FACTOR,
    interval: 1,
    repetitions: 0,
    lastReviewedAt: null,
    nextReviewAt: null,
    dueForReview: false,
    masteryScore: 0,
    correctCount: 0,
    incorrectCount: 0,
    seenCount: 1,
    lastResult: null,
    addedAt: now,
    updatedAt: now,
  };

  await setDoc(
    doc(db, `userWordProgress/${userId}/words`, wordId),
    progress
  );
  return progress;
}

// ---- Record a learning result (yes/no/challenge) ----
export async function recordWordResult(
  userId: string,
  wordId: string,
  word: string,
  result: 'correct' | 'incorrect' | 'unknown'
): Promise<UserWordProgress> {
  const existing = await getUserWordProgress(userId, wordId);
  const now = Date.now();

  const grade = gradeFromResult(result);
  let progress: UserWordProgress;

  if (!existing) {
    // First encounter
    progress = await initWordProgress(userId, wordId, word);
  } else {
    progress = existing;
  }

  // Apply SM-2
  const sm2 = applyS2(
    progress.repetitions,
    progress.easeFactor,
    progress.interval,
    grade
  );

  // Calculate next review date
  const nextReviewAt = now + sm2.interval * 24 * 60 * 60 * 1000;

  // Update mastery score (0–100)
  let masteryScore = progress.masteryScore;
  if (result === 'correct') {
    masteryScore = Math.min(100, masteryScore + (100 / (sm2.interval + 5)));
  } else if (result === 'incorrect') {
    masteryScore = Math.max(0, masteryScore - 15);
  }

  // Determine word status
  let status: WordStatus;
  if (result === 'unknown') {
    status = 'unknown';
  } else if (result === 'incorrect' || masteryScore < 30) {
    status = 'weak';
  } else if (masteryScore >= 80 && sm2.repetitions >= 5) {
    status = 'mastered';
  } else {
    status = 'known';
  }

  const updated: UserWordProgress = {
    ...progress,
    status,
    easeFactor: sm2.easeFactor,
    interval: sm2.interval,
    repetitions: sm2.repetitions,
    lastReviewedAt: now,
    nextReviewAt,
    dueForReview: false,
    masteryScore,
    correctCount: progress.correctCount + (result === 'correct' ? 1 : 0),
    incorrectCount: progress.incorrectCount + (result === 'incorrect' ? 1 : 0),
    seenCount: progress.seenCount + 1,
    lastResult: result,
    updatedAt: now,
  };

  await updateDoc(
    doc(db, `userWordProgress/${userId}/words`, wordId),
    updated as unknown as Record<string, unknown>
  );

  return updated;
}

// ---- Get words due for review ----
export async function getDueReviewWords(userId: string, maxWords: number = 20): Promise<UserWordProgress[]> {
  const now = Date.now();
  const q = query(
    collection(db, `userWordProgress/${userId}/words`),
    where('nextReviewAt', '<=', now),
    where('status', 'in', ['unknown', 'weak', 'known']),
    orderBy('nextReviewAt', 'asc'),
    limit(maxWords)
  );

  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as UserWordProgress);
}

// ---- Get unknown words ----
export async function getUnknownWords(userId: string): Promise<UserWordProgress[]> {
  const q = query(
    collection(db, `userWordProgress/${userId}/words`),
    where('status', '==', 'unknown'),
    orderBy('updatedAt', 'desc'),
    limit(50)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as UserWordProgress);
}

// ---- Get weak words ----
export async function getWeakWords(userId: string): Promise<UserWordProgress[]> {
  const q = query(
    collection(db, `userWordProgress/${userId}/words`),
    where('status', '==', 'weak'),
    orderBy('masteryScore', 'asc'),
    limit(50)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as UserWordProgress);
}

// ---- Get mastered words count ----
export async function getMasteredCount(userId: string): Promise<number> {
  const q = query(
    collection(db, `userWordProgress/${userId}/words`),
    where('status', '==', 'mastered')
  );
  const snap = await getDocs(q);
  return snap.size;
}

export { applyS2, gradeFromResult };
