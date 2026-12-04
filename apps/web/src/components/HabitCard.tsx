"use client";

import { Check, ChevronDown, Flame, Trophy, Trash2 } from "lucide-react";
import { NeoSelect } from "@/components/NeoSelect";
import { getLast28Days, getTodayKey } from "@shared/pomodoro";
import {
  getDayLabel,
  getHabitStats,
  getHabitTargetPerWeek,
  isHabitDoneOnDate,
} from "@shared/habits";
import type { Habit } from "@shared/types";
import { useLocale, useT } from "@/context/LocaleContext";

type HabitCardProps = {
  habit: Habit;
  weekDays: string[];
  onToggleDate: (id: string, date: string) => void;
  onUpdate: (id: string, patch: Partial<Pick<Habit, "targetPerWeek">>) => void;
  onDelete: (id: string) => void;
};

/**
 * Default view answers "did I do it today, and how am I doing this week":
 * emoji toggle, title, streak, week count and the 7-day row. Everything else
 * (best streak, totals, weekly target, 4-week grid) lives under "Details".
 */
export function HabitCard({
  habit,
  weekDays,
  onToggleDate,
  onUpdate,
  onDelete,
}: HabitCardProps) {
  const stats = getHabitStats(habit, weekDays);
  const monthDays = getLast28Days();
  const today = getTodayKey();
  const t = useT();
  const locale = useLocale();

  const handleDelete = () => {
    if (window.confirm(t("confirmDeleteHabit", { title: habit.title }))) {
      onDelete(habit.id);
    }
  };

  return (
    <li className={`neo-surface habit-card p-4 ${stats.doneToday ? "habit-done" : ""}`}>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onToggleDate(habit.id, today)}
          aria-pressed={stats.doneToday}
          aria-label={t("habitToggleToday", { title: habit.title })}
          className={`habit-toggle ${
            stats.doneToday ? "neo-btn-primary !p-0" : "neo-inset-sm"
          }`}
        >
          {stats.doneToday ? <Check size={22} strokeWidth={3} /> : habit.emoji}
        </button>

        <div className="min-w-0 flex-1">
          <p className="habit-title text-base font-semibold text-foreground">
            {habit.title}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted">
            <span className="inline-flex items-center gap-1 font-medium text-accent-text">
              <Flame size={14} aria-hidden />
              {t("streakDays", { n: stats.streak })}
            </span>
            <span className="tabular-nums">
              {t("thisWeek")}{" "}
              {t("weekProgress", { done: stats.weekDone, target: stats.weekTarget })}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleDelete}
          className="neo-icon-btn icon-danger shrink-0 p-1.5 text-muted"
          aria-label={t("delete")}
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div className="habit-week mt-4" role="group" aria-label={t("last7Days")}>
        {weekDays.map((day) => {
          const done = isHabitDoneOnDate(habit, day);
          const isToday = day === today;
          return (
            <button
              key={day}
              type="button"
              onClick={() => onToggleDate(habit.id, day)}
              aria-pressed={done}
              aria-label={`${getDayLabel(day, locale)} ${day}`}
              className="group flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1.5"
            >
              <span
                className={`text-xs font-medium ${isToday ? "text-accent-text" : "text-muted"}`}
              >
                {getDayLabel(day, locale)}
              </span>
              <span
                className={`habit-day ${
                  done
                    ? "neo-btn-primary !p-0"
                    : "neo-inset-sm text-muted group-hover:text-foreground"
                } ${isToday ? "habit-day-today" : ""}`}
              >
                {done ? <Check size={16} strokeWidth={3} /> : Number(day.slice(8))}
              </span>
            </button>
          );
        })}
      </div>

      <details className="group mt-3">
        <summary className="neo-details-trigger">
          <ChevronDown
            size={14}
            className="transition duration-200 group-open:rotate-180"
          />
          {t("habitDetails")}
        </summary>

        <div className="mt-3 flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <span className="neo-badge">
              <Trophy size={12} />
              {t("bestStreakLabel", { n: stats.bestStreak })}
            </span>
            <span className="neo-badge">
              {t("totalCompletionsLabel", { n: stats.totalCompletions })}
            </span>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-sm text-muted">
              <span>{t("thisWeek")}</span>
              <span className="font-medium text-foreground tabular-nums">
                {t("weekProgress", { done: stats.weekDone, target: stats.weekTarget })}
              </span>
            </div>
            <div className="neo-progress-track h-1.5 overflow-hidden">
              <div
                className="neo-progress-fill h-full transition-all"
                style={{ width: `${stats.weekPercent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-muted">
              {t("weeklyTarget")}
            </span>
            <NeoSelect
              value={String(getHabitTargetPerWeek(habit))}
              onChange={(v) => onUpdate(habit.id, { targetPerWeek: Number(v) })}
              className="min-w-[9.5rem]"
              ariaLabel={t("weeklyTarget")}
            >
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {t("daysPerWeek", { n })}
                </option>
              ))}
            </NeoSelect>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-muted">{t("last4Weeks")}</p>
            <div className="grid grid-cols-7 gap-1">
              {monthDays.map((day) => (
                <div
                  key={day}
                  title={day}
                  className={`aspect-square rounded-sm ${
                    isHabitDoneOnDate(habit, day)
                      ? "bg-accent"
                      : "neo-inset-sm !rounded-sm"
                  } ${day === today ? "ring-1 ring-accent/60" : ""}`}
                />
              ))}
            </div>
          </div>
        </div>
      </details>
    </li>
  );
}
