import { createMemo, Show } from "solid-js";
import { settings } from "@/stores/settings";
import { HERO_PATTERNS } from "@/lib/hero-patterns";
import { isValidHex } from "@/lib/color";
import { getMasterTheme } from "@/lib/themes";

export function DynamicBackground() {
  const activeMaster = createMemo(() => {
    return getMasterTheme(settings.themePreset || settings.theme);
  });

  const selectedColorHex = createMemo(() => {
    const t = settings.backgroundTheme?.toLowerCase();
    if (t === "custom" || (t && isValidHex(t))) {
      const custom = t === "custom" ? settings.customBgColor : t;
      if (custom && isValidHex(custom)) return custom;
    }
    return activeMaster().pattern.color;
  });

  const currentPattern = createMemo(() => {
    const patId = settings.pattern || activeMaster().pattern.id;
    return (
      HERO_PATTERNS.find((p) => p.id === patId) ||
      HERO_PATTERNS.find((p) => p.id === activeMaster().pattern.id) ||
      HERO_PATTERNS[0]
    );
  });

  const bgDataUri = createMemo(() => {
    return currentPattern().svgDataUri(selectedColorHex());
  });

  const opacityVal = createMemo(() => {
    const raw = settings.bgOpacity ?? activeMaster().pattern.opacity;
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
