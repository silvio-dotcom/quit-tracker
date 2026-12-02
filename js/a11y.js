/** Accessibility preferences (offline, on-device). */

export function defaultA11y() {
  return { reduceMotion: null, largerText: false };
}

export function normalizeA11y(raw) {
  const base = defaultA11y();
  if (!raw || typeof raw !== 'object') return base;
  let reduceMotion = base.reduceMotion;
  if (raw.reduceMotion === true || raw.reduceMotion === false) reduceMotion = raw.reduceMotion;
  return {
    reduceMotion,
    largerText: Boolean(raw.largerText),
  };
}

/** null reduceMotion = follow OS prefers-reduced-motion */
export function shouldReduceMotion(state) {
  const pref = state?.a11y?.reduceMotion;
  if (pref === true) return true;
  if (pref === false) return false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

export function shouldLargeText(state) {
  return Boolean(state?.a11y?.largerText);
}

export function applyA11yToDocument(state) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('qt-reduce-motion', shouldReduceMotion(state));
  root.classList.toggle('qt-large-text', shouldLargeText(state));
}