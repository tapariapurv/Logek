// ============================================================
// LOGEK — Custom Word Lists
// Users can build their own word lists and practice from them
// instead of the adaptive/random queue.
// ============================================================

import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import type { WordList } from '../types';

function listsRef(uid: string) {
  return collection(db, `users/${uid}/wordLists`);
}

export async function getWordLists(uid: string): Promise<WordList[]> {
  const q = query(listsRef(uid), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as WordList);
}

export async function createWordList(uid: string, name: string, words: string[]): Promise<WordList> {
  const id = doc(listsRef(uid)).id;
  const cleanWords = [...new Set(words.map(w => w.trim().toLowerCase()).filter(Boolean))];
  const list: WordList = { id, uid, name: name.trim(), words: cleanWords, createdAt: Date.now() };
  await setDoc(doc(listsRef(uid), id), { ...list, _createdAt: serverTimestamp() });
  return list;
}

export async function deleteWordList(uid: string, listId: string): Promise<void> {
  await deleteDoc(doc(listsRef(uid), listId));
}
