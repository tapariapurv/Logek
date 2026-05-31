// ============================================================
// LOGEK — Firebase Cloud Functions
// Handles: user deletion cleanup, difficulty processing,
//          review scheduling, analytics aggregation.
// ============================================================

import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

admin.initializeApp();
const db = admin.firestore();

// ============================================================
// 1. User Account Deletion — Clean up all user data
// Fires when a user is deleted from Firebase Auth
// ============================================================
export const onUserDeleted = functions.auth.user().onDelete(async (user) => {
  const uid = user.uid;
  const batch = db.batch();

  functions.logger.info(`Cleaning up data for deleted user: ${uid}`);

  try {
    // Delete user profile
    batch.delete(db.doc(`users/${uid}`));

    // Delete achievements
    const achievementsSnap = await db
      .collection(`achievements/${uid}/earned`)
      .get();
    achievementsSnap.docs.forEach(d => batch.delete(d.ref));

    await batch.commit();

    // Delete userWordProgress subcollection in batches (can be large)
    await deleteCollection(`userWordProgress/${uid}/words`);

    functions.logger.info(`Cleanup complete for user: ${uid}`);
  } catch (err) {
    functions.logger.error(`Cleanup failed for user: ${uid}`, err);
  }
});

// Helper to delete a collection in batches
async function deleteCollection(collectionPath: string, batchSize = 500) {
  const collRef = db.collection(collectionPath);
  const query = collRef.limit(batchSize);

  return new Promise<void>((resolve, reject) => {
    deleteQueryBatch(query, resolve, reject);
  });
}

async function deleteQueryBatch(
  query: admin.firestore.Query,
  resolve: () => void,
  reject: (err: Error) => void
) {
  try {
    const snapshot = await query.get();
    if (snapshot.size === 0) {
      resolve();
      return;
    }
    const batch = db.batch();
    snapshot.docs.forEach(d => batch.delete(d.ref));
    await batch.commit();

    process.nextTick(() => {
      deleteQueryBatch(query, resolve, reject);
    });
  } catch (err) {
    reject(err as Error);
  }
}

// ============================================================
// 2. Word Difficulty Processing
// Called by client to process a word's difficulty score
// using the external difficulty API (key in env)
// ============================================================
export const processWordDifficulty = functions.https.onCall(async (data, context) => {
  // Must be authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be signed in.');
  }

  const { wordId, word } = data as { wordId: string; word: string };
  if (!wordId || !word) {
    throw new functions.https.HttpsError('invalid-argument', 'wordId and word required.');
  }

  const difficultyApiUrl = process.env.DIFFICULTY_API_URL;
  const difficultyApiKey = process.env.DIFFICULTY_API_KEY;

  if (!difficultyApiUrl || !difficultyApiKey) {
    // Fall back to heuristic scoring if API not configured
    const score = estimateDifficulty(word);
    await db.doc(`words/${wordId}`).update({
      'difficulty.score': score,
      'difficulty.category': scoreToCategory(score),
      'difficulty.gradeLevel': Math.ceil(score * 1.6 + 1),
      'difficulty.evaluatedAt': Date.now(),
    });
    return { score, category: scoreToCategory(score), source: 'heuristic' };
  }

  try {
    const response = await fetch(`${difficultyApiUrl}/score`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${difficultyApiKey}`,
      },
      body: JSON.stringify({ word }),
    });

    if (!response.ok) throw new Error(`API error: ${response.status}`);
    const result = await response.json() as { score: number; gradeLevel?: number };

    const { score, gradeLevel } = result;
    const category = scoreToCategory(score);

    await db.doc(`words/${wordId}`).update({
      'difficulty.score': score,
      'difficulty.category': category,
      'difficulty.gradeLevel': gradeLevel ?? Math.ceil(score * 1.6 + 1),
      'difficulty.evaluatedAt': Date.now(),
    });

    return { score, category, gradeLevel, source: 'api' };
  } catch (err) {
    functions.logger.error('Difficulty API error:', err);
    throw new functions.https.HttpsError('internal', 'Failed to process difficulty.');
  }
});

// ============================================================
// 3. Scheduled Review Queue Update
// Runs daily to mark words as due for review
// ============================================================
export const updateReviewQueue = functions.pubsub
  .schedule('every 24 hours')
  .onRun(async () => {
    functions.logger.info('Running daily review queue update');
    const now = Date.now();

    // Find all userWordProgress documents where nextReviewAt <= now
    // and dueForReview is still false
    const query = db
      .collectionGroup('words')
      .where('nextReviewAt', '<=', now)
      .where('dueForReview', '==', false)
      .limit(1000);

    const snap = await query.get();
    if (snap.empty) {
      functions.logger.info('No words to mark as due');
      return;
    }

    const batch = db.batch();
    snap.docs.forEach(d => batch.update(d.ref, { dueForReview: true }));
    await batch.commit();

    functions.logger.info(`Marked ${snap.size} words as due for review`);
  });

// ============================================================
// 4. Aggregate User Stats (callable)
// Recalculates totals from subcollections (repair tool)
// ============================================================
export const recalculateUserStats = functions.https.onCall(async (_, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be signed in.');
  }

  const uid = context.auth.uid;

  const snap = await db.collection(`userWordProgress/${uid}/words`).get();
  let mastered = 0, known = 0, weak = 0, unknown = 0;

  snap.docs.forEach(d => {
    const status = d.data().status as string;
    if (status === 'mastered') mastered++;
    else if (status === 'known') known++;
    else if (status === 'weak') weak++;
    else unknown++;
  });

  const total = snap.size;
  const totalAttempts = known + weak;
  const accuracy = totalAttempts > 0 ? Math.round((known / totalAttempts) * 100) : 0;

  await db.doc(`users/${uid}`).update({
    totalWordsSeen: total,
    totalWordsMastered: mastered,
    totalWordsKnown: known,
    totalWordsWeak: weak,
    totalWordsUnknown: unknown,
    accuracyRate: accuracy,
    statsRecalculatedAt: Date.now(),
  });

  return { mastered, known, weak, unknown, total, accuracy };
});

// ---- Helpers ----
function estimateDifficulty(word: string): number {
  const len = word.length;
  const syllables = word
    .toLowerCase()
    .replace(/[aeiou]{2,}/g, 'a')
    .split('')
    .filter(c => 'aeiou'.includes(c)).length || 1;
  const raw = len * 0.3 + syllables * 0.7;
  return Math.min(10, Math.max(0, (raw - 2) * 1.2));
}

function scoreToCategory(score: number): string {
  if (score < 2) return 'beginner';
  if (score < 4) return 'elementary';
  if (score < 6) return 'intermediate';
  if (score < 8) return 'advanced';
  return 'expert';
}
