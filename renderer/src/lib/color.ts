/**
 * Color math and CSS variable generation for custom accent and background colors.
 */

export function isValidHex(hex: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex.trim());
}

export function normalizeHex(hex: string): string {
  let clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  return `#${clean.toUpperCase()}`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex).slice(1);
  const num = parseInt(norm, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rNorm:
        h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0);
        break;
      case gNorm:
        h = (bNorm - rNorm) / d + 2;
        break;
      case bNorm:
        h = (rNorm - gNorm) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  if (!isValidHex(hex)) return { h: 235, s: 70, l: 60 };
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsl(r, g, b);
}

/**
 * Calculates WCAG relative luminance (0 to 1).
 */
export function getLuminance(hex: string): number {
  if (!isValidHex(hex)) return 0.5;
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

const CUSTOM_STYLE_PROPERTIES = [
  "--primary",
  "--primary-foreground",
  "--accent",
  "--accent-foreground",
  "--nonfiction",
  "--nonfiction-foreground",
  "--ring",
  "--chart-1",
  "--chart-2",
  "--chart-3",
  "--chart-4",
  "--chart-5",
];

export function applyCustomAccentVariables(hex: string, element: HTMLElement = document.documentElement) {
  if (!isValidHex(hex)) return;
  const { h, s, l } = hexToHsl(hex);
  const lum = getLuminance(hex);

  // High luminance means dark text on primary button; low luminance means white text
  const primaryFg = lum > 0.55 ? "0 0% 10%" : "0 0% 100%";
  const accentFg = lum > 0.55 ? "0 0% 10%" : "0 0% 100%";

  element.style.setProperty("--primary", `${h} ${s}% ${l}%`);
  element.style.setProperty("--primary-foreground", primaryFg);
  element.style.setProperty("--accent", `${h} ${s}% ${Math.min(l + 10, 85)}%`);
  element.style.setProperty("--accent-foreground", accentFg);
  const nfHue = (h + 150) % 360;
  element.style.setProperty("--nonfiction", `${nfHue} 85% 52%`);
  element.style.setProperty("--nonfiction-foreground", "0 0% 100%");
  element.style.setProperty("--ring", `${h} ${s}% ${l}%`);

  element.style.setProperty("--chart-1", `${h} ${s}% ${Math.min(l + 12, 90)}%`);
  element.style.setProperty("--chart-2", `${h} ${s}% ${Math.min(l + 6, 80)}%`);
  element.style.setProperty("--chart-3", `${h} ${s}% ${l}%`);
  element.style.setProperty("--chart-4", `${h} ${s}% ${Math.max(l - 6, 20)}%`);
  element.style.setProperty("--chart-5", `${h} ${s}% ${Math.max(l - 12, 12)}%`);
}

export function removeCustomAccentVariables(element: HTMLElement = document.documentElement) {
  for (const prop of CUSTOM_STYLE_PROPERTIES) {
    element.style.removeProperty(prop);
  }
}
