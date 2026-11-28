/**
 * Checks the shared data rules against contract/fixtures/*.json.
 * mobile/test/contract_test.dart runs the same fixtures against the Flutter app.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getHabitStreaks } from "./habits";
import {
  normalizeHabit,
  normalizeSession,
  normalizeTask,
  normalizeTimerState,
} from "./model";
import { getNextPhase, getPhaseDurationSec } from "./pomodoro";
import { normalizeSettings } from "./settings";
import { DEFAULT_SETTINGS, type Habit, type Phase } from "./types";

type Case<I = unknown, E = unknown> = { name: string; input: I; expected: E };

function fixture<T>(name: string): T {
  const url = new URL(`../../contract/fixtures/${name}`, import.meta.url);
  return JSON.parse(readFileSync(url, "utf8")) as T;
}

describe("next phase", () => {
  const { cases } = fixture<{
    cases: {
      name: string;
      current: Phase;
      pomodoroCount: number;
      longBreakInterval: number;
      countFocus: boolean;
      expected: { phase: Phase; pomodoroCount: number };
    }[];
  }>("next-phase.json");

  it.each(cases)("$name", (c) => {
    const settings = { ...DEFAULT_SETTINGS, longBreakInterval: c.longBreakInterval };
    expect(
      getNextPhase(c.current, c.pomodoroCount, settings, { countFocus: c.countFocus }),
    ).toEqual(c.expected);
  });
});

describe("habit streaks", () => {
  const { cases } = fixture<{
    cases: {
      name: string;
      today: string;
      targetPerWeek?: number;
      completions: string[];
      expected: { current: number; best: number };
    }[];
  }>("habit-streaks.json");

  it.each(cases)("$name", (c) => {
    const habit: Habit = {
      id: "h",
      title: "h",
      emoji: "✅",
      completions: c.completions,
      createdAt: "2026-01-01T00:00:00.000Z",
      targetPerWeek: c.targetPerWeek,
    };
    expect(getHabitStreaks(habit, c.today)).toEqual(c.expected);
  });
});

describe("records", () => {
  const records = fixture<{
    tasks: Case[];
    habits: Case[];
    sessions: Case[];
    settings: Case<Record<string, unknown>, Record<string, unknown>>[];
    timers: Case<unknown, Record<string, unknown>>[];
  }>("records.json");

  it.each(records.tasks)("task: $name", (c) => {
    expect(normalizeTask(c.input)).toEqual(c.expected);
  });

  it.each(records.habits)("habit: $name", (c) => {
    expect(normalizeHabit(c.input)).toEqual(c.expected);
  });

  it.each(records.sessions)("session: $name", (c) => {
    expect(normalizeSession(c.input)).toEqual(c.expected);
  });

  it.each(records.settings)("settings: $name", (c) => {
    const result = normalizeSettings(c.input) as unknown as Record<string, unknown>;
    const picked = Object.fromEntries(Object.keys(c.expected).map((k) => [k, result[k]]));
    expect(picked).toEqual(c.expected);
  });

  it.each(records.timers)("timer: $name", (c) => {
    const result = normalizeTimerState(c.input, (phase) =>
      getPhaseDurationSec(phase, DEFAULT_SETTINGS),
    );
    expect(result).not.toBeNull();
    const { remainingSec, ...rest } = result!;
    const compared = rest.status === "running" ? rest : { ...rest, remainingSec };
    expect(compared).toEqual(c.expected);
  });
});
