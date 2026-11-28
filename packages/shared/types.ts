export type Phase = "focus" | "shortBreak" | "longBreak";

export type TimerStatus = "idle" | "running" | "paused";

export type ThemeMode = "system" | "light" | "dark";

export type ColorThemeId =
  | "tomato"
  | "forest"
  | "ocean"
  | "violet"
  | "amber"
  | "rose"
  | "custom";

export type UiStyleId = "neo" | "glass" | "clay" | "skeuo" | "liquid" | "flat";

export type LocaleId = "tr" | "en";

export type Settings = {
  focusMin: number;
  shortBreakMin: number;
  longBreakMin: number;
  longBreakInterval: number;
  autoStart: boolean;
  sound: boolean;
  notifications: boolean;
  theme: ThemeMode;
  colorTheme: ColorThemeId;
  customAccent: string;
  uiStyle: UiStyleId;
  locale: LocaleId;
  soundType?: "chime" | "digital" | "bird" | "gong";
};

export type Task = {
  id: string;
  title: string;
  completed: boolean;
  /** ISO 8601, UTC (`...Z`). */
  createdAt: string;
  /** Planned focus sessions, 1–20. Absent = not set. */
  estimatedPomodoros?: number;
  /** Habit checked off automatically when a focus session for this task completes. */
  linkedHabitId?: string;
};

export type Habit = {
  id: string;
  title: string;
  emoji: string;
  /** Local calendar days (`YYYY-MM-DD`) the habit was done, sorted, unique. */
  completions: string[];
  /** ISO 8601, UTC (`...Z`). */
  createdAt: string;
  /** Days per week (1–7). Absent = 7, every day. */
  targetPerWeek?: number;
};

export type SessionLog = {
  id: string;
  /** Only "focus" sessions are written today. */
  phase: Phase;
  durationSec: number;
  /** Task that was active when the session finished. May point to a deleted task. */
  taskId?: string;
  /** When the phase actually ended (not when the app noticed). ISO 8601, UTC. */
  completedAt: string;
};

/** Snapshot of the running timer, so it survives reloads and app restarts. */
export type TimerState = {
  phase: Phase;
  status: TimerStatus;
  /** Full length of the current phase, in seconds. */
  durationSec: number;
  /** Seconds left. Exact while idle/paused; while running, derive it from `endsAt`. */
  remainingSec: number;
  /** When the running phase ends. ISO 8601, UTC. `null` unless running. */
  endsAt: string | null;
  /** Focus sessions completed so far. Every `longBreakInterval`-th one leads to a long break. */
  pomodoroCount: number;
};

/** @deprecated Old name, kept for imports. Use `TimerState`. */
export type PersistedTimerState = TimerState;

/** Version of the stored data layout. Bump it and add a migration when the layout changes. */
export const SCHEMA_VERSION = 2;

/** Oldest sessions are dropped beyond this many (about 3 years at 8 a day). */
export const MAX_SESSIONS = 10_000;

export const ESTIMATE_MAX = 20;

export const DEFAULT_SETTINGS: Settings = {
  focusMin: 25,
  shortBreakMin: 5,
  longBreakMin: 15,
  longBreakInterval: 4,
  autoStart: true,
  sound: true,
  notifications: true,
  theme: "light",
  colorTheme: "ocean",
  customAccent: "#6366f1",
  uiStyle: "neo",
  locale: "tr",
  soundType: "chime",
};

export const STORAGE_KEYS = {
  settings: "easy-pomodoro:settings",
  tasks: "easy-pomodoro:tasks",
  habits: "easy-pomodoro:habits",
  sessions: "easy-pomodoro:sessions",
  timer: "easy-pomodoro:timer",
  activeTask: "easy-pomodoro:active-task",
  schemaVersion: "easy-pomodoro:schema-version",
} as const;
