import { createMemo, Show } from "solid-js";
import { settings } from "@/stores/settings";
import { HERO_PATTERNS } from "@/lib/hero-patterns";
import { isValidHex } from "@/lib/color";

export const THEME_COLORS: Record<string, string> = {
  red: "#e53935",
  pink: "#d81b60",
  fuchsia: "#8e24aa",
  purple: "#7e57c2",
  violet: "#5e35b1",
  indigo: "#3949ab",
  blue: "#1e88e5",
  azure: "#00acc1",
  cyan: "#00897b",
  jade: "#00a86b",
  green: "#43a047",
  lime: "#7cb342",
  yellow: "#fdd835",
  amber: "#ffb300",
  pumpkin: "#fb8c00",
  orange: "#f4511e",
  sand: "#8d6e63",
  grey: "#78909c",
  zinc: "#71717a",
  slate: "#64748b",
};

export function DynamicBackground() {
  const selectedColorHex = createMemo(() => {
    const t = settings.backgroundTheme?.toLowerCase();
    if (t === "custom" || isValidHex(t)) {
      const custom = t === "custom" ? settings.customBgColor || "#00acc1" : t;
      return isValidHex(custom) ? custom : "#00acc1";
    }
    return THEME_COLORS[t] || THEME_COLORS.indigo;
  });

  const currentPattern = createMemo(() => {
    return HERO_PATTERNS.find((p) => p.id === settings.pattern) || HERO_PATTERNS[0];
  });

  const bgDataUri = createMemo(() => {
    return currentPattern().svgDataUri(selectedColorHex());
  });

  const opacityVal = createMemo(() => {
    const raw = settings.bgOpacity ?? 15;
    return Math.min(Math.max(raw, 5), 25) / 100;
  });

  return (
    <Show when={settings.showBackground}>
      <div class="fixed left-0 top-0 -z-50 h-full w-full pointer-events-none overflow-hidden">
        <div class="absolute inset-0 bg-background" />
        <div
          class="absolute inset-0 transition-opacity duration-300"
          style={{
            "background-image": `url("${bgDataUri()}")`,
            "background-repeat": "repeat",
            "background-position": "center center",
            opacity: opacityVal(),
          }}
        />
      </div>
    </Show>
  );
}
