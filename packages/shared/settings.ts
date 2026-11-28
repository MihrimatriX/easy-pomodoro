import { normalizeUiStyle } from "./ui-styles";
import { clampInt } from "./model";
import { DEFAULT_SETTINGS, type LocaleId, type Settings } from "./types";

export type LegacySettings = Partial<Settings> & { surfaceBlend?: number };

/** Allowed ranges, the same on web and mobile. */
export const SETTINGS_LIMITS = {
  focusMin: { min: 1, max: 120 },
  shortBreakMin: { min: 1, max: 60 },
  longBreakMin: { min: 1, max: 60 },
  longBreakInterval: { min: 1, max: 12 },
} as const;

export function normalizeLocale(value: unknown): LocaleId {
  return value === "en" ? "en" : "tr";
}

export function normalizeSettings(saved: LegacySettings | null | undefined): Settings {
  const source = saved && typeof saved === "object" ? saved : {};
  const merged: Settings = { ...DEFAULT_SETTINGS, ...source };
  for (const key of Object.keys(SETTINGS_LIMITS) as (keyof typeof SETTINGS_LIMITS)[]) {
    const { min, max } = SETTINGS_LIMITS[key];
    merged[key] = clampInt(source[key], min, max, DEFAULT_SETTINGS[key]);
  }
  for (const key of ["autoStart", "sound", "notifications"] as const) {
    if (typeof merged[key] !== "boolean") merged[key] = DEFAULT_SETTINGS[key];
  }
  merged.uiStyle = normalizeUiStyle(source.uiStyle, source.surfaceBlend);
  merged.locale = normalizeLocale(source.locale);
  delete (merged as LegacySettings).surfaceBlend;
  return merged;
}
