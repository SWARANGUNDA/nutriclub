/**
 * Safe browser storage utility.
 * Security invariant: Never persist sensitive customer health information (PHI),
 * body reports, or confidential financial records in localStorage.
 */
const ALLOWED_UI_KEYS = new Set(['svh360_lang', 'svh360_demo_user_id', 'svh360_theme', 'svh360_text_scale']);

const FORBIDDEN_PHI_PATTERN = /(weight|bmi|fat|bmr|visceral|report|health|medical|income|margin)/i;

export function setSafeUiPreference(key: string, value: string): void {
  if (!ALLOWED_UI_KEYS.has(key) || FORBIDDEN_PHI_PATTERN.test(key) || FORBIDDEN_PHI_PATTERN.test(value)) {
    throw new Error(`Blocked unsafe localStorage write for key "${key}"`);
  }
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function getSafeUiPreference(key: string): string | null {
  if (!ALLOWED_UI_KEYS.has(key)) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function removeSafeUiPreference(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}
