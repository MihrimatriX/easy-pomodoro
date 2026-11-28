import {
  normalizeHabits,
  normalizeSessions,
  normalizeTasks,
  normalizeTimerState,
} from "@shared/model";
import { getPhaseDurationSec } from "@shared/pomodoro";
import { normalizeSettings, type LegacySettings } from "@shared/settings";
import {
  MAX_SESSIONS,
  SCHEMA_VERSION,
  STORAGE_KEYS,
  type Habit,
  type SessionLog,
  type Settings,
  type Task,
  type TimerState,
} from "@shared/types";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readRaw(key: string): unknown {
  if (!isBrowser()) return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  if (!isBrowser()) return;
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadSettings(): Settings {
  return normalizeSettings(readRaw(STORAGE_KEYS.settings) as LegacySettings | null);
}

export function saveSettings(settings: Settings): void {
  writeJson(STORAGE_KEYS.settings, settings);
}

export function loadTasks(): Task[] {
  return normalizeTasks(readRaw(STORAGE_KEYS.tasks));
}

export function saveTasks(tasks: Task[]): void {
  writeJson(STORAGE_KEYS.tasks, tasks);
}

export function loadHabits(): Habit[] {
  return normalizeHabits(readRaw(STORAGE_KEYS.habits));
}

export function saveHabits(habits: Habit[]): void {
  writeJson(STORAGE_KEYS.habits, habits);
}

/** Oldest first. */
export function loadSessions(): SessionLog[] {
  return normalizeSessions(readRaw(STORAGE_KEYS.sessions));
}

export function saveSessions(sessions: SessionLog[]): void {
  writeJson(STORAGE_KEYS.sessions, sessions.slice(-MAX_SESSIONS));
}

export function appendSession(session: SessionLog): SessionLog[] {
  const sessions = [...loadSessions(), session].slice(-MAX_SESSIONS);
  saveSessions(sessions);
  return sessions;
}

export function loadTimerState(settings: Settings = loadSettings()): TimerState | null {
  return normalizeTimerState(readRaw(STORAGE_KEYS.timer), (phase) =>
    getPhaseDurationSec(phase, settings),
  );
}

export function saveTimerState(state: TimerState | null): void {
  if (state === null) {
    if (isBrowser()) localStorage.removeItem(STORAGE_KEYS.timer);
    return;
  }
  writeJson(STORAGE_KEYS.timer, state);
}

export function loadActiveTaskId(): string | null {
  const id = readRaw(STORAGE_KEYS.activeTask);
  return typeof id === "string" && id ? id : null;
}

export function saveActiveTaskId(id: string | null): void {
  if (!isBrowser()) return;
  if (!id) {
    localStorage.removeItem(STORAGE_KEYS.activeTask);
    return;
  }
  writeJson(STORAGE_KEYS.activeTask, id);
}

/**
 * Rewrites stored data in the current layout once per schema version.
 * Loading already upgrades old records on the fly; this just makes what is
 * on disk match DATA_MODEL.md, so it can be read without the upgrade code.
 */
export function migrateStorage(): void {
  if (!isBrowser()) return;
  const stored = readRaw(STORAGE_KEYS.schemaVersion);
  if (typeof stored === "number" && stored >= SCHEMA_VERSION) return;
  const settings = loadSettings();
  if (localStorage.getItem(STORAGE_KEYS.settings) !== null) saveSettings(settings);
  if (localStorage.getItem(STORAGE_KEYS.tasks) !== null) saveTasks(loadTasks());
  if (localStorage.getItem(STORAGE_KEYS.habits) !== null) saveHabits(loadHabits());
  if (localStorage.getItem(STORAGE_KEYS.sessions) !== null) saveSessions(loadSessions());
  if (localStorage.getItem(STORAGE_KEYS.timer) !== null) saveTimerState(loadTimerState(settings));
  writeJson(STORAGE_KEYS.schemaVersion, SCHEMA_VERSION);
}

export type BackupPayload = {
  /** Backup file format. 1 = before schema 2 (old timer layout), 2 = current. */
  version: 1 | 2;
  exportedAt: string;
  settings: Settings;
  tasks: Task[];
  habits: Habit[];
  sessions: SessionLog[];
  timer: TimerState | null;
  activeTaskId: string | null;
};

export function exportBackup(): BackupPayload {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    tasks: loadTasks(),
    habits: loadHabits(),
    sessions: loadSessions(),
    timer: loadTimerState(),
    activeTaskId: loadActiveTaskId(),
  };
}

export function importBackup(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return false;
  const data = raw as Partial<Record<keyof BackupPayload, unknown>>;
  if (data.version !== 1 && data.version !== 2) return false;
  if (!Array.isArray(data.tasks) || !Array.isArray(data.habits) || !Array.isArray(data.sessions)) {
    return false;
  }
  const settings = normalizeSettings(data.settings as LegacySettings | null);
  const tasks = normalizeTasks(data.tasks);
  saveSettings(settings);
  saveTasks(tasks);
  saveHabits(normalizeHabits(data.habits));
  saveSessions(normalizeSessions(data.sessions));
  saveTimerState(
    normalizeTimerState(data.timer, (phase) => getPhaseDurationSec(phase, settings)),
  );
  const activeId = typeof data.activeTaskId === "string" ? data.activeTaskId : null;
  saveActiveTaskId(activeId && tasks.some((t) => t.id === activeId) ? activeId : null);
  writeJson(STORAGE_KEYS.schemaVersion, SCHEMA_VERSION);
  return true;
}

export function clearAllData(): void {
  if (!isBrowser()) return;
  for (const key of Object.values(STORAGE_KEYS)) {
    localStorage.removeItem(key);
  }
}

// Upgrade stored data as soon as this module loads in the browser, before
// any hook reads it. On the server (static export) this is a no-op.
migrateStorage();
