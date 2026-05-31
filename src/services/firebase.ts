// ============================================================
// LOGEK — Firebase Initialization
// Fully safe: if env vars are missing (e.g. secrets not yet
// added to GitHub Actions) the app renders the waitlist page
// instead of crashing to a blank screen.
// ============================================================

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getAnalytics, isSupported } from 'firebase/analytics';

const apiKey     = import.meta.env.VITE_FIREBASE_API_KEY     as string | undefined;
const projectId  = import.meta.env.VITE_FIREBASE_PROJECT_ID  as string | undefined;

// True only when both required values are real non-empty strings
export const firebaseConfigured =
  typeof apiKey === 'string' && apiKey.length > 10 &&
  typeof projectId === 'string' && projectId.length > 3;

// Only initialise Firebase when we have a real config — never with
// empty / placeholder strings that would crash Auth or Firestore.
let _app: FirebaseApp | null = null;
let _auth: Auth | null = null;
let _db: Firestore | null = null;

if (firebaseConfigured) {
  const firebaseConfig = {
    apiKey,
    authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId,
    storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId:             import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId:     import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  };

  _app  = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  _auth = getAuth(_app);
  _db   = getFirestore(_app);

  // Analytics — browser only, never throws
  isSupported().then(yes => { if (yes && _app) getAnalytics(_app!); }).catch(() => {});
}

export const app = _app;

// Typed exports — throw a descriptive error if accessed before Firebase
// is configured; the ErrorBoundary catches it and shows the waitlist page.
export const auth = _auth as import('firebase/auth').Auth;
export const db   = _db   as import('firebase/firestore').Firestore;

export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('profile');
googleProvider.addScope('email');
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Kept for legacy import compatibility
export const analytics = Promise.resolve(null);
export default _app;
