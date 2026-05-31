// ============================================================
// LOGEK — Waitlist Service
// Stores email signups in Firestore.
// Highest priority feature — must work before auth is set up.
// ============================================================

import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import type { WaitlistEntry } from '../types';
import { logEvent } from './analytics';

const WAITLIST_COLLECTION = 'waitlist';

export interface WaitlistResult {
  success: boolean;
  message: string;
  isDuplicate?: boolean;
}

// Validate email format
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

// Check if email already exists in waitlist
async function isEmailRegistered(email: string): Promise<boolean> {
  const q = query(
    collection(db, WAITLIST_COLLECTION),
    where('email', '==', email.toLowerCase().trim())
  );
  const snap = await getDocs(q);
  return !snap.empty;
}

// Submit email to waitlist
export async function joinWaitlist(
  email: string,
  source: string = 'landing'
): Promise<WaitlistResult> {
  // Validate
  const trimmed = email.trim().toLowerCase();
  if (!trimmed) {
    return { success: false, message: 'Please enter your email address.' };
  }
  if (!isValidEmail(trimmed)) {
    return { success: false, message: 'Please enter a valid email address.' };
  }

  try {
    // Duplicate check
    const alreadyRegistered = await isEmailRegistered(trimmed);
    if (alreadyRegistered) {
      return {
        success: true,
        message: "You're already on the waitlist! We'll reach out soon.",
        isDuplicate: true,
      };
    }

    // Store in Firestore
    const entry: Omit<WaitlistEntry, 'id'> = {
      email: trimmed,
      timestamp: Date.now(),
      source,
      status: 'pending',
    };

    await addDoc(collection(db, WAITLIST_COLLECTION), {
      ...entry,
      _serverTimestamp: serverTimestamp(),
    });

    // Analytics
    logEvent('waitlist_submit', { source, email_domain: trimmed.split('@')[1] });

    return {
      success: true,
      message: "You're on the list! We'll notify you when Logek launches.",
    };
  } catch (error) {
    console.error('[Waitlist] Error:', error);
    logEvent('waitlist_error', { reason: 'firestore_write_failed' });
    return {
      success: false,
      message: 'Something went wrong. Please try again.',
    };
  }
}
