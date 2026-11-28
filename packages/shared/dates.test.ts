import { describe, expect, it } from "vitest";
import { getTodayKey, sessionDayKey } from "./pomodoro";

// Day keys follow the device's local calendar, not UTC.
describe("day keys", () => {
  it("uses the local date just after midnight", () => {
    const localMidnight = new Date(2026, 0, 2, 0, 30, 0);
    expect(getTodayKey(localMidnight)).toBe("2026-01-02");
  });

  it("maps a stored UTC time back to the local day", () => {
    const localMidnight = new Date(2026, 0, 2, 0, 30, 0);
    expect(sessionDayKey(localMidnight.toISOString())).toBe("2026-01-02");
  });
});
