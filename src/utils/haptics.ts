// ============================================================
// LOGEK — Haptic Feedback Utility
// Uses Navigator Vibration API where supported.
// ============================================================

export const haptics = {
  light: () => {
    try { navigator.vibrate?.(10); } catch {}
  },
  medium: () => {
    try { navigator.vibrate?.(20); } catch {}
  },
  heavy: () => {
    try { navigator.vibrate?.(40); } catch {}
  },
  success: () => {
    try { navigator.vibrate?.([10, 50, 20]); } catch {}
  },
  error: () => {
    try { navigator.vibrate?.([20, 30, 20, 30, 20]); } catch {}
  },
  notification: () => {
    try { navigator.vibrate?.([15, 10, 15]); } catch {}
  },
};
