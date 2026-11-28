import { getTodayKey } from "./pomodoro";
import type { Habit, LocaleId } from "./types";

export const HABIT_EMOJIS = [
  "✅",
  "💧",
  "📚",
  "🏃",
  "🧘",
  "💤",
  "🥗",
  "✍️",
  "🎯",
  "💪",
  "🚶",
  "🧠",
  "📵",
  "🎸",
  "🧹",
  "💊",
] as const;

export function getDayLabel(dateKey: string, locale: LocaleId = "tr"): string {
  const d = new Date(`${dateKey}T12:00:00`);
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "tr-TR", {
    weekday: "short",
  }).format(d);
}

export function isHabitDoneOnDate(habit: Habit, date: string): boolean {
  return habit.completions.includes(date);
}

export function isHabitDoneToday(habit: Habit): boolean {
  return isHabitDoneOnDate(habit, getTodayKey());
}

export function getHabitTargetPerWeek(habit: Habit): number {
  return habit.targetPerWeek ?? 7;
}

export function toggleHabitCompletion(habit: Habit, date: string): Habit {
  const has = habit.completions.includes(date);
  return {
    ...habit,
    completions: has
      ? habit.completions.filter((d) => d !== date)
      : [...habit.completions, date].sort(),
  };
}

function parseDay(key: string): Date {
  return new Date(`${key}T12:00:00`);
}

function addDays(key: string, days: number): string {
  const d = parseDay(key);
  d.setDate(d.getDate() + days);
  return getTodayKey(d);
}

/** Monday of the calendar week that contains `key`. */
export function weekStartKey(key: string): string {
  const offset = (parseDay(key).getDay() + 6) % 7;
  return addDays(key, -offset);
}

/**
 * Current and best streak, in days done.
 *
 * A habit with a weekly target of N may skip up to 7 − N days in each
 * calendar week (Monday to Sunday) without breaking the streak. Skipped days
 * keep the streak alive but do not add to it. With N = 7 every missed day
 * breaks it. Today never breaks the streak, because the day is not over.
 */
export function getHabitStreaks(
  habit: Habit,
  today = getTodayKey(),
): { current: number; best: number } {
  const done = new Set(habit.completions.filter((d) => d <= today));
  if (done.size === 0) return { current: 0, best: 0 };

  const allowedMisses = 7 - getHabitTargetPerWeek(habit);
  const first = [...done].sort()[0];
  let current = 0;
  let best = 0;
  let misses = new Map<string, number>();

  for (let day = first; day <= today; day = addDays(day, 1)) {
    if (done.has(day)) {
      current += 1;
      best = Math.max(best, current);
      continue;
    }
    if (day === today) break;
    const week = weekStartKey(day);
    const count = (misses.get(week) ?? 0) + 1;
    misses.set(week, count);
    if (count > allowedMisses) {
      current = 0;
      misses = new Map();
    }
  }
  return { current, best };
}

export function getHabitStreak(habit: Habit, today = getTodayKey()): number {
  return getHabitStreaks(habit, today).current;
}

export function getBestStreak(habit: Habit, today = getTodayKey()): number {
  return getHabitStreaks(habit, today).best;
}

export function getWeeklyCompletionCount(habit: Habit, days: string[]): number {
  return days.filter((d) => habit.completions.includes(d)).length;
}

export function isWeeklyTargetMet(habit: Habit, days: string[]): boolean {
  return getWeeklyCompletionCount(habit, days) >= getHabitTargetPerWeek(habit);
}

export function getTodayHabitProgress(habits: Habit[]): {
  completed: number;
  total: number;
  percent: number;
} {
  const total = habits.length;
  const completed = habits.filter(isHabitDoneToday).length;
  return {
    completed,
    total,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export function sortHabitsForToday(habits: Habit[]): Habit[] {
  return [...habits].sort((a, b) => {
    const aDone = isHabitDoneToday(a);
    const bDone = isHabitDoneToday(b);
    if (aDone !== bDone) return aDone ? 1 : -1;
    return getHabitStreak(b) - getHabitStreak(a);
  });
}

export type HabitStats = {
  streak: number;
  bestStreak: number;
  doneToday: boolean;
  weekDone: number;
  weekTarget: number;
  weekPercent: number;
  totalCompletions: number;
};

export function getHabitStats(habit: Habit, weekDays: string[]): HabitStats {
  const weekTarget = getHabitTargetPerWeek(habit);
  const weekDone = getWeeklyCompletionCount(habit, weekDays);
  const streaks = getHabitStreaks(habit);
  return {
    streak: streaks.current,
    bestStreak: streaks.best,
    doneToday: isHabitDoneToday(habit),
    weekDone,
    weekTarget,
    weekPercent: Math.min(100, Math.round((weekDone / weekTarget) * 100)),
    totalCompletions: habit.completions.length,
  };
}

export function getWeekCompletionRate(habit: Habit, days: string[]): number {
  if (days.length === 0) return 0;
  const done = days.filter((d) => habit.completions.includes(d)).length;
  return Math.round((done / days.length) * 100);
}
