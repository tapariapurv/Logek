// ============================================================
// LOGEK — Cookie helpers
// Used only for the "continue as last account" banner — actual auth
// session persistence is handled by Firebase Auth itself (IndexedDB),
// not by these cookies.
// ============================================================

const LAST_ACCOUNT_COOKIE = 'logek_last_account';
const MAX_AGE_DAYS = 90;

export interface LastAccountInfo {
  name: string;
  email: string;
  photoURL: string | null;
  method: 'google' | 'password';
}

export function setCookie(name: string, value: string, days: number): void {
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

export function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function deleteCookie(name: string): void {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/`;
}

export function saveLastAccount(info: LastAccountInfo): void {
  setCookie(LAST_ACCOUNT_COOKIE, JSON.stringify(info), MAX_AGE_DAYS);
}

export function getLastAccount(): LastAccountInfo | null {
  const raw = getCookie(LAST_ACCOUNT_COOKIE);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LastAccountInfo;
  } catch {
    return null;
  }
}

export function clearLastAccount(): void {
  deleteCookie(LAST_ACCOUNT_COOKIE);
}
