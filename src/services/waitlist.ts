// ============================================================
// LOGEK — Waitlist Service
// Submits email signups to a Google Apps Script Web App, which
// appends each entry to a Google Sheet in the owner's Drive.
// No backend/Firestore required — free, zero-maintenance.
// ============================================================

import { logEvent } from './analytics';

const APPS_SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL as string | undefined;

export interface WaitlistResult {
  success: boolean;
  message: string;
  isDuplicate?: boolean;
}

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

// Submit email to waitlist via the Apps Script Web App.
// Duplicate detection happens server-side (in the Apps Script).
export async function joinWaitlist(
  email: string,
  source: string = 'landing'
): Promise<WaitlistResult> {
  const trimmed = email.trim().toLowerCase();

  if (!trimmed) {
    return { success: false, message: 'Please enter your email address.' };
  }
  if (!isValidEmail(trimmed)) {
    return { success: false, message: 'Please enter a valid email address.' };
  }

  if (!APPS_SCRIPT_URL) {
    console.error('[Waitlist] VITE_APPS_SCRIPT_URL is not configured.');
    return {
      success: false,
      message: 'Waitlist is not configured yet. Please try again later.',
    };
  }

  try {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      // text/plain avoids a CORS preflight (Apps Script web apps don't
      // handle OPTIONS requests), while the body is still valid JSON.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ email: trimmed, source, timestamp: Date.now() }),
    });

    const data = await res.json();

    logEvent(data.isDuplicate ? 'waitlist_duplicate' : 'waitlist_submit', {
      source,
      email_domain: trimmed.split('@')[1],
    });

    return {
      success: Boolean(data.success),
      message: data.message ?? "You're on the list!",
      isDuplicate: Boolean(data.isDuplicate),
    };
  } catch (error) {
    console.error('[Waitlist] Error:', error);
    logEvent('waitlist_error', { reason: 'apps_script_request_failed' });
    return {
      success: false,
      message: 'Something went wrong. Please try again.',
    };
  }
}
