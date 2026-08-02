// ============================================================
// LOGEK — Appearance (light/dark mode)
// Light is the default (most users prefer it); dark is opt-in and
// persisted locally. Independent of the unlockable accent-color themes
// in services/rewards.ts (different CSS attribute: data-mode vs data-theme).
// ============================================================

export type ColorMode = 'light' | 'dark';
const STORAGE_KEY = 'logek-color-mode';

export function getStoredMode(): ColorMode {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === 'dark' ? 'dark' : 'light';
}

export function applyColorMode(mode: ColorMode): void {
  document.documentElement.setAttribute('data-mode', mode);
  localStorage.setItem(STORAGE_KEY, mode);
}

export function initColorMode(): ColorMode {
  const mode = getStoredMode();
  applyColorMode(mode);
  return mode;
}
