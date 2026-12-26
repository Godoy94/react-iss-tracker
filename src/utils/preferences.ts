export const PREFS_STORAGE_KEY = "iss-tracker:preferencias";

export interface Preferences {
  intervalSec: number;
  showNight: boolean;
  showFootprint: boolean;
}

export const DEFAULT_PREFS: Preferences = { intervalSec: 5, showNight: true, showFootprint: true };
export const INTERVAL_OPTIONS = [5, 10, 30, 60];

export function isPreferences(v: unknown): v is Preferences {
  if (typeof v !== "object" || v === null) return false;
  const p = v as Preferences;
  return INTERVAL_OPTIONS.includes(p.intervalSec) && typeof p.showNight === "boolean" && typeof p.showFootprint === "boolean";
}
