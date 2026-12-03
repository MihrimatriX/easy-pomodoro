/**
 * WCAG 2.x contrast helpers.
 *
 * The palette accent (e.g. #2563eb) is tuned for fills: buttons, progress bars,
 * checkmarks. Used as small text on a tinted surface it can drop under the
 * 4.5:1 AA minimum (ocean on the light neo card is 4.43:1, and on the blue
 * glass/liquid dark surfaces it nearly vanishes). `readableAccent` derives a
 * text-safe variant per style × mode × palette, so `--accent-text` is always
 * legible without hand-picking 84 colours.
 */

type Rgb = { r: number; g: number; b: number };

/** Parses `#rgb`, `#rrggbb`, `rgb()` and `rgba()` (alpha is ignored). */
export function parseColor(value: string): Rgb | null {
  const v = value.trim();
  const fn = v.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (fn) return { r: +fn[1], g: +fn[2], b: +fn[3] };
  const hex = v.replace("#", "");
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(color: string): number {
  const rgb = parseColor(color);
  if (!rgb) return 0;
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function toHex({ r, g, b }: Rgb): string {
  const h = (n: number) => Math.round(n).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

/**
 * The accent, darkened (light surfaces) or lightened (dark surfaces) just
 * enough to reach `min` contrast against every background it may sit on.
 * Returns the accent unchanged when it already passes.
 */
export function readableAccent(
  accent: string,
  backgrounds: string[],
  dark: boolean,
  min = 4.5,
): string {
  const base = parseColor(accent);
  if (!base) return accent;
  const target: Rgb = dark ? { r: 255, g: 255, b: 255 } : { r: 0, g: 0, b: 0 };
  const passes = (c: string) =>
    backgrounds.every((bg) => !parseColor(bg) || contrastRatio(c, bg) >= min);
  for (let step = 0; step <= 40; step += 1) {
    const candidate = toHex(mixRgb(base, target, step / 40));
    if (passes(candidate)) return candidate;
  }
  return toHex(target);
}
