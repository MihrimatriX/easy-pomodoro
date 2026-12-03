import { describe, expect, it } from "vitest";
import { contrastRatio, readableAccent } from "./contrast";
import { COLOR_THEMES } from "./themes";
import { getUiSurface } from "./ui-surfaces";
import { UI_STYLES } from "./ui-styles";

describe("contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrastRatio("#2563eb", "#e8eef8")).toBeCloseTo(4.43, 2);
  });
});

// Every style × mode × palette (plus two custom accents) must give small
// accent text at least AA contrast on all of its surfaces.
describe("readableAccent", () => {
  const accents = [...COLOR_THEMES.map((t) => t.accent), "#ffeb3b", "#111111"];
  for (const { id } of UI_STYLES) {
    for (const mode of ["light", "dark"] as const) {
      it(`${id} ${mode}`, () => {
        for (const accent of accents) {
          const s = getUiSurface(id, mode, accent);
          const bgs = [s.surface, s.surfaceTranslucent, s.background, s.inputBg, ...s.gradient];
          const text = readableAccent(accent, bgs, mode === "dark");
          for (const bg of bgs) {
            if (bg.startsWith("rgba")) continue;
            expect(contrastRatio(text, bg), `${accent} on ${bg}`).toBeGreaterThanOrEqual(4.5);
          }
        }
      });
    }
  }

  it("keeps an accent that already passes", () => {
    expect(readableAccent("#1d4ed8", ["#ffffff"], false)).toBe("#1d4ed8");
  });
});
