/**
 * Reading stored data safely.
 *
 * Every `normalize*` function takes whatever came out of storage (or a backup
 * file) and returns a value that matches the types in `types.ts`, or `null`
 * when the record cannot be saved. Old layouts are upgraded here, so the rest
 * of the app only ever sees the current shape.
 *
 * The Flutter app (`mobile/`) implements the same rules in Dart. Both sides are
 * checked against the shared fixtures in `contract/fixtures/`. See DATA_MODEL.md.
 */
import {
  ESTIMATE_MAX,
  MAX_SESSIONS,
  type Habit,
  type Phase,
  type SessionLog,
  type Task,
  type TimerState,
  type TimerStatus,
} from "./types";

const PHASES: readonly Phase[] = ["focus", "shortBreak", "longBreak"];
const STATUSES: readonly TimerStatus[] = ["idle", "running", "paused"];
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function int(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.round(value)
    : null;
}

export function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = int(value);
  if (n === null) return fallback;
  return Math.min(max, Math.max(min, n));
}

/**
 * Any parseable date string becomes ISO 8601 UTC (`...Z`). Old Flutter data
 * stored local time without an offset; `Date` reads that as local time,
 * which is what it meant.
 */
export function normalizeIso(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function normalizePhase(value: unknown): Phase {
  return PHASES.includes(value as Phase) ? (value as Phase) : "focus";
}

function normalizeStatus(value: unknown): TimerStatus {
  return STATUSES.includes(value as TimerStatus) ? (value as TimerStatus) : "idle";
}

export function normalizeEstimate(value: unknown): number | undefined {
  const n = int(value);
  if (n === null || n <= 0) return undefined;
  return Math.min(ESTIMATE_MAX, n);
}

export function normalizeTask(raw: unknown): Task | null {
  if (!isObject(raw)) return null;
  const id = nonEmptyString(raw.id);
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!id || !title) return null;
  const task: Task = {
    id,
    title,
    completed: raw.completed === true,
    createdAt: normalizeIso(raw.createdAt) ?? new Date(0).toISOString(),
  };
  const estimate = normalizeEstimate(raw.estimatedPomodoros);
  if (estimate !== undefined) task.estimatedPomodoros = estimate;
  const linked = nonEmptyString(raw.linkedHabitId);
  if (linked) task.linkedHabitId = linked;
  return task;
}

export function normalizeHabit(raw: unknown): Habit | null {
  if (!isObject(raw)) return null;
  const id = nonEmptyString(raw.id);
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!id || !title) return null;
  const days = Array.isArray(raw.completions)
    ? raw.completions.filter((d): d is string => typeof d === "string" && DAY_KEY.test(d))
    : [];
  return {
    id,
    title,
    emoji: nonEmptyString(raw.emoji) ?? "✅",
    completions: [...new Set(days)].sort(),
    createdAt: normalizeIso(raw.createdAt) ?? new Date(0).toISOString(),
    targetPerWeek: clampInt(raw.targetPerWeek, 1, 7, 7),
  };
}

export function normalizeSession(raw: unknown): SessionLog | null {
  if (!isObject(raw)) return null;
  const id = nonEmptyString(raw.id) ?? (int(raw.id) !== null ? String(raw.id) : null);
  const completedAt = normalizeIso(raw.completedAt);
  const durationSec = int(raw.durationSec);
  if (!id || !completedAt || durationSec === null || durationSec <= 0) return null;
  const session: SessionLog = {
    id,
    phase: normalizePhase(raw.phase),
    durationSec,
    completedAt,
  };
  const taskId = nonEmptyString(raw.taskId);
  if (taskId) session.taskId = taskId;
  return session;
}

function normalizeList<T extends { id: string }>(
  raw: unknown,
  one: (item: unknown) => T | null,
): T[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of raw) {
    const value = one(item);
    if (!value) continue;
    if (seen.has(value.id)) continue;
    seen.add(value.id);
    out.push(value);
  }
  return out;
}

export function normalizeTasks(raw: unknown): Task[] {
  return normalizeList(raw, normalizeTask);
}

export function normalizeHabits(raw: unknown): Habit[] {
  return normalizeList(raw, normalizeHabit);
}

/** Oldest first, capped at MAX_SESSIONS (the oldest are dropped). */
export function normalizeSessions(raw: unknown): SessionLog[] {
  const list = normalizeList(raw, normalizeSession).sort((a, b) =>
    a.completedAt.localeCompare(b.completedAt),
  );
  return list.length > MAX_SESSIONS ? list.slice(list.length - MAX_SESSIONS) : list;
}

/**
 * Accepts the current layout and both old ones:
 * - old web:     { phase, status, remainingMs, pomodoroCount, endTime (epoch ms) }
 * - old Flutter: { phase, status, duration, startedAt, pausedRemaining, pomodoroCount, focusCompletedInCycle }
 *
 * `fallbackDurationSec` is the phase length from settings, used when the
 * stored record does not say how long the phase is.
 */
export function normalizeTimerState(
  raw: unknown,
  fallbackDurationSec: (phase: Phase) => number,
): TimerState | null {
  if (!isObject(raw)) return null;
  const phase = normalizePhase(raw.phase);
  const status = normalizeStatus(raw.status);
  const pomodoroCount = clampInt(raw.pomodoroCount, 0, Number.MAX_SAFE_INTEGER, 0);

  const durationSec =
    positive(int(raw.durationSec)) ??
    positive(int(raw.duration)) ??
    fallbackDurationSec(phase);

  let endsAt: string | null = null;
  if (status === "running") {
    endsAt = normalizeIso(raw.endsAt) ?? normalizeIso(raw.endTime);
    if (!endsAt) {
      const startedAt = normalizeIso(raw.startedAt);
      if (startedAt) {
        endsAt = new Date(Date.parse(startedAt) + durationSec * 1000).toISOString();
      }
    }
    if (!endsAt) {
      // Running but no end time: nothing to resume, so stop the timer.
      return { phase, status: "idle", durationSec, remainingSec: durationSec, endsAt: null, pomodoroCount };
    }
  }

  const remainingRaw =
    int(raw.remainingSec) ??
    (int(raw.remainingMs) !== null ? Math.ceil((raw.remainingMs as number) / 1000) : null) ??
    int(raw.pausedRemaining);
  const remainingSec =
    status === "idle" ? durationSec : Math.min(durationSec, Math.max(0, remainingRaw ?? durationSec));

  return { phase, status, durationSec, remainingSec, endsAt, pomodoroCount };
}

function positive(n: number | null): number | null {
  return n !== null && n > 0 ? n : null;
}

/** Seconds left on a running timer at `nowMs`, never negative. */
export function remainingSecAt(state: TimerState, nowMs: number): number {
  if (state.status !== "running" || !state.endsAt) return state.remainingSec;
  return Math.max(0, Math.ceil((Date.parse(state.endsAt) - nowMs) / 1000));
}
