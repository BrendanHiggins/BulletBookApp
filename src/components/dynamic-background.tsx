"use client";

import { useMemo } from "react";
import { useSettings } from "@/context/settings-provider";
import { HERO_PATTERNS } from "@/lib/hero-patterns";

const THEME_COLORS: Record<string, string> = {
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
  const { showBackground, backgroundTheme, pattern, bgOpacity } = useSettings();

  if (!showBackground) {
    return null;
  }

  const selectedColorHex = THEME_COLORS[backgroundTheme?.toLowerCase()] || THEME_COLORS.indigo;
  const currentPattern = HERO_PATTERNS.find((p) => p.id === pattern) || HERO_PATTERNS[0];
  
  const bgDataUri = useMemo(() => {
    return currentPattern.svgDataUri(selectedColorHex);
  }, [currentPattern, selectedColorHex]);

  const opacityVal = Math.min(Math.max(bgOpacity ?? 15, 5), 25) / 100;

  return (
    <div className="fixed left-0 top-0 -z-50 h-full w-full pointer-events-none overflow-hidden">
      <div className="absolute inset-0 bg-background" />
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          backgroundImage: `url("${bgDataUri}")`,
          backgroundRepeat: "repeat",
          backgroundPosition: "center center",
          opacity: opacityVal,
        }}
      />
    </div>
  );
}
