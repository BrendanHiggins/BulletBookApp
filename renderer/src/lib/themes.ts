import { hexToHsl, isValidHex } from "@/lib/color";

export type ThemeGroup = "rugged" | "romantic" | "neutral";

export interface MasterTheme {
  id: string;
  name: string;
  group: ThemeGroup;
  tagline: string;
  isLight?: boolean;
  surface: {
    background: string;
    card: string;
    border: string;
    muted: string;
    foreground: string;
    mutedForeground: string;
  };
  primary: string;
  primaryForeground: string;
  accent: string;
  accentForeground: string;
  logoColor: string;
  fiction: string;
  nonFiction: string;
  starColor: string;
  status: {
    finished: string;
    reading: string;
    tbr: string;
    dnf: string;
  };
  pattern: {
    id: string;
    color: string;
    opacity: number;
  };
}

export const MASTER_THEMES: MasterTheme[] = [
  // =========================================================================
  // GROUP 1: RUGGED, INDUSTRIAL & CLASSIC (5 THEMES)
  // =========================================================================
  {
    id: "obsidian-stealth",
    name: "Obsidian Stealth",
    group: "rugged",
    tagline: "Tactical carbon, pure black & electric cyan",
    surface: {
      background: "#060709",
      card: "#0f1115",
      border: "#1c212a",
      muted: "#141820",
      foreground: "#f1f5f9",
      mutedForeground: "#64748b",
    },
    primary: "#06b6d4",
    primaryForeground: "#060709",
    accent: "#22d3ee",
    accentForeground: "#060709",
    logoColor: "#06b6d4",
    fiction: "#06b6d4",
    nonFiction: "#f59e0b",
    starColor: "#fbbf24",
    status: {
      finished: "#10b981",
      reading: "#06b6d4",
      tbr: "#64748b",
      dnf: "#f43f5e",
    },
    pattern: {
      id: "circuit",
      color: "#06b6d4",
      opacity: 10,
    },
  },
  {
    id: "aged-bourbon",
    name: "Aged Bourbon",
    group: "rugged",
    tagline: "Distilled cask oak, warm leather & copper",
    surface: {
      background: "#0e0a07",
      card: "#18120d",
      border: "#2c2017",
      muted: "#201812",
      foreground: "#f5eee6",
      mutedForeground: "#9c8b7d",
    },
    primary: "#ea580c",
    primaryForeground: "#ffffff",
    accent: "#f97316",
    accentForeground: "#ffffff",
    logoColor: "#ea580c",
    fiction: "#ea580c",
    nonFiction: "#d97706",
    starColor: "#f59e0b",
    status: {
      finished: "#15803d",
      reading: "#ea580c",
      tbr: "#a16207",
      dnf: "#b91c1c",
    },
    pattern: {
      id: "texture",
      color: "#ea580c",
      opacity: 12,
    },
  },
  {
    id: "alpine-evergreen",
    name: "Alpine Evergreen",
    group: "rugged",
    tagline: "Pacific Northwest spruce & blaze safety orange",
    surface: {
      background: "#070e0a",
      card: "#0f1b14",
      border: "#1b3024",
      muted: "#14251b",
      foreground: "#edf7f2",
      mutedForeground: "#759985",
    },
    primary: "#10b981",
    primaryForeground: "#ffffff",
    accent: "#34d399",
    accentForeground: "#070e0a",
    logoColor: "#10b981",
    fiction: "#10b981",
    nonFiction: "#f97316",
    starColor: "#f59e0b",
    status: {
      finished: "#10b981",
      reading: "#0ea5e9",
      tbr: "#84cc16",
      dnf: "#ef4444",
    },
    pattern: {
      id: "topography",
      color: "#10b981",
      opacity: 12,
    },
  },
  {
    id: "midnight-sea",
    name: "Midnight Deep Sea",
    group: "rugged",
    tagline: "Abyssal oceanic navy & nautical cobalt",
    surface: {
      background: "#070c18",
      card: "#0e1626",
      border: "#1b2a47",
      muted: "#132038",
      foreground: "#f0f6fc",
      mutedForeground: "#7890b0",
    },
    primary: "#3b82f6",
    primaryForeground: "#ffffff",
    accent: "#60a5fa",
    accentForeground: "#070c18",
    logoColor: "#3b82f6",
    fiction: "#3b82f6",
    nonFiction: "#f59e0b",
    starColor: "#fbbf24",
    status: {
      finished: "#10b981",
      reading: "#3b82f6",
      tbr: "#818cf8",
      dnf: "#f43f5e",
    },
    pattern: {
      id: "waves",
      color: "#3b82f6",
      opacity: 12,
    },
  },
  {
    id: "cyber-forge",
    name: "Cyber Forge",
    group: "rugged",
    tagline: "Industrial gunmetal steel & electric neon laser",
    surface: {
      background: "#0a0b10",
      card: "#131420",
      border: "#23253b",
      muted: "#191b2c",
      foreground: "#f1f3fc",
      mutedForeground: "#7c80a0",
    },
    primary: "#6366f1",
    primaryForeground: "#ffffff",
    accent: "#818cf8",
    accentForeground: "#ffffff",
    logoColor: "#6366f1",
    fiction: "#6366f1",
    nonFiction: "#a3e635",
    starColor: "#facc15",
    status: {
      finished: "#22c55e",
      reading: "#6366f1",
      tbr: "#06b6d4",
      dnf: "#ec4899",
    },
    pattern: {
      id: "hexagons",
      color: "#6366f1",
      opacity: 10,
    },
  },

  // =========================================================================
  // GROUP 2: ROMANTIC, PASTEL & WARM (5 THEMES)
  // =========================================================================
  {
    id: "cherry-blossom",
    name: "Cherry Blossom",
    group: "romantic",
    tagline: "Delicate sakura petals, rose quartz & champagne",
    surface: {
      background: "#130b10",
      card: "#1f111a",
      border: "#381d2f",
      muted: "#271521",
      foreground: "#fdf2f6",
      mutedForeground: "#ab7b92",
    },
    primary: "#f43f5e",
    primaryForeground: "#ffffff",
    accent: "#fb7185",
    accentForeground: "#ffffff",
    logoColor: "#f43f5e",
    fiction: "#f43f5e",
    nonFiction: "#f59e0b",
    starColor: "#fb7185",
    status: {
      finished: "#10b981",
      reading: "#f43f5e",
      tbr: "#c084fc",
      dnf: "#9f1239",
    },
    pattern: {
      id: "texture",
      color: "#f43f5e",
      opacity: 12,
    },
  },
  {
    id: "lavender-mist",
    name: "Lavender Mist",
    group: "romantic",
    tagline: "Starlit twilight skies & whimsical lilac",
    surface: {
      background: "#0e0a18",
      card: "#171126",
      border: "#2c2048",
      muted: "#201736",
      foreground: "#f5f2fd",
      mutedForeground: "#9a8bbd",
    },
    primary: "#a855f7",
    primaryForeground: "#ffffff",
    accent: "#c084fc",
    accentForeground: "#ffffff",
    logoColor: "#a855f7",
    fiction: "#a855f7",
    nonFiction: "#fb923c",
    starColor: "#fde047",
    status: {
      finished: "#2dd4bf",
      reading: "#a855f7",
      tbr: "#818cf8",
      dnf: "#f43f5e",
    },
    pattern: {
      id: "overlapping-circles",
      color: "#a855f7",
      opacity: 12,
    },
  },
  {
    id: "peach-velvet",
    name: "Peach Velvet",
    group: "romantic",
    tagline: "Warm golden hour sunset, apricot & sea glass",
    surface: {
      background: "#140c09",
      card: "#21130e",
      border: "#3b2118",
      muted: "#2a1711",
      foreground: "#fef6f2",
      mutedForeground: "#b38879",
    },
    primary: "#fb923c",
    primaryForeground: "#140c09",
    accent: "#fdba74",
    accentForeground: "#140c09",
    logoColor: "#fb923c",
    fiction: "#fb923c",
    nonFiction: "#2dd4bf",
    starColor: "#facc15",
    status: {
      finished: "#34d399",
      reading: "#fb923c",
      tbr: "#f472b6",
      dnf: "#dc2626",
    },
    pattern: {
      id: "autumn",
      color: "#fb923c",
      opacity: 12,
    },
  },
  {
    id: "matcha-strawberry",
    name: "Matcha & Strawberry",
    group: "romantic",
    tagline: "Creamy Japanese cafe matcha & sweet berry glaze",
    surface: {
      background: "#0a120d",
      card: "#121e16",
      border: "#213628",
      muted: "#18281e",
      foreground: "#f1f8f3",
      mutedForeground: "#7fa88c",
    },
    primary: "#22c55e",
    primaryForeground: "#0a120d",
    accent: "#4ade80",
    accentForeground: "#0a120d",
    logoColor: "#22c55e",
    fiction: "#22c55e",
    nonFiction: "#f43f5e",
    starColor: "#facc15",
    status: {
      finished: "#22c55e",
      reading: "#38bdf8",
      tbr: "#c084fc",
      dnf: "#f43f5e",
    },
    pattern: {
      id: "leaf",
      color: "#22c55e",
      opacity: 12,
    },
  },
  {
    id: "bubblegum-pop",
    name: "Bubblegum Pop",
    group: "romantic",
    tagline: "Vivid candy magenta, bright berry & electric sun",
    surface: {
      background: "#130914",
      card: "#200e21",
      border: "#3b183d",
      muted: "#28112a",
      foreground: "#fdf2fe",
      mutedForeground: "#b07ba8",
    },
    primary: "#d946ef",
    primaryForeground: "#ffffff",
    accent: "#e879f9",
    accentForeground: "#ffffff",
    logoColor: "#d946ef",
    fiction: "#d946ef",
    nonFiction: "#eab308",
    starColor: "#facc15",
    status: {
      finished: "#10b981",
      reading: "#d946ef",
      tbr: "#06b6d4",
      dnf: "#ef4444",
    },
    pattern: {
      id: "diagonal-stripes",
      color: "#d946ef",
      opacity: 10,
    },
  },

  // =========================================================================
  // GROUP 3: COZY, MINIMALIST & EDITORIAL (5 THEMES)
  // =========================================================================
  {
    id: "sepia-parchment",
    name: "Sepia Parchment",
    group: "neutral",
    tagline: "Antique bookstore, aged manuscript & warm wax",
    surface: {
      background: "#120e0a",
      card: "#1c1610",
      border: "#30261c",
      muted: "#231c14",
      foreground: "#f5eee4",
      mutedForeground: "#a89782",
    },
    primary: "#d97706",
    primaryForeground: "#ffffff",
    accent: "#f59e0b",
    accentForeground: "#120e0a",
    logoColor: "#d97706",
    fiction: "#d97706",
    nonFiction: "#0d9488",
    starColor: "#f59e0b",
    status: {
      finished: "#65a30d",
      reading: "#d97706",
      tbr: "#a8a29e",
      dnf: "#b91c1c",
    },
    pattern: {
      id: "temple",
      color: "#d97706",
      opacity: 12,
    },
  },
  {
    id: "scandinavian-slate",
    name: "Scandinavian Slate",
    group: "neutral",
    tagline: "Architectural stone, glacier ice & modern balance",
    surface: {
      background: "#0c0e12",
      card: "#15181f",
      border: "#242935",
      muted: "#1b1f28",
      foreground: "#f1f3f7",
      mutedForeground: "#7c8799",
    },
    primary: "#38bdf8",
    primaryForeground: "#0c0e12",
    accent: "#7dd3fc",
    accentForeground: "#0c0e12",
    logoColor: "#38bdf8",
    fiction: "#38bdf8",
    nonFiction: "#fbbf24",
    starColor: "#facc15",
    status: {
      finished: "#10b981",
      reading: "#38bdf8",
      tbr: "#94a3b8",
      dnf: "#f43f5e",
    },
    pattern: {
      id: "plus",
      color: "#38bdf8",
      opacity: 10,
    },
  },
  {
    id: "editorial-ivory",
    name: "Editorial Ivory",
    group: "neutral",
    tagline: "Crisp literary daylight print, linen & navy ink",
    isLight: true,
    surface: {
      background: "#f7f5f0",
      card: "#ffffff",
      border: "#e2ded4",
      muted: "#ebe7dd",
      foreground: "#18181b",
      mutedForeground: "#71717a",
    },
    primary: "#1e3a8a",
    primaryForeground: "#ffffff",
    accent: "#2563eb",
    accentForeground: "#ffffff",
    logoColor: "#1e3a8a",
    fiction: "#1e3a8a",
    nonFiction: "#c2410c",
    starColor: "#d97706",
    status: {
      finished: "#15803d",
      reading: "#1d4ed8",
      tbr: "#64748b",
      dnf: "#b91c1c",
    },
    pattern: {
      id: "bamboo",
      color: "#1e3a8a",
      opacity: 6,
    },
  },
  {
    id: "desert-sand",
    name: "Desert Sand",
    group: "neutral",
    tagline: "Mojave dunes, sunbaked sandstone & agave",
    surface: {
      background: "#110d0a",
      card: "#1b1510",
      border: "#2e231b",
      muted: "#221b14",
      foreground: "#f8f2eb",
      mutedForeground: "#a3917e",
    },
    primary: "#ca8a04",
    primaryForeground: "#110d0a",
    accent: "#eab308",
    accentForeground: "#110d0a",
    logoColor: "#ca8a04",
    fiction: "#ca8a04",
    nonFiction: "#14b8a6",
    starColor: "#eab308",
    status: {
      finished: "#14b8a6",
      reading: "#ca8a04",
      tbr: "#ea580c",
      dnf: "#b91c1c",
    },
    pattern: {
      id: "texture",
      color: "#ca8a04",
      opacity: 12,
    },
  },
  {
    id: "nordic-frost",
    name: "Nordic Frost",
    group: "neutral",
    tagline: "Frosted winter glass, arctic daylight & lingonberry",
    isLight: true,
    surface: {
      background: "#f4f7fb",
      card: "#ffffff",
      border: "#dbe2ec",
      muted: "#e8edf5",
      foreground: "#0f172a",
      mutedForeground: "#64748b",
    },
    primary: "#0284c7",
    primaryForeground: "#ffffff",
    accent: "#0ea5e9",
    accentForeground: "#ffffff",
    logoColor: "#0284c7",
    fiction: "#0284c7",
    nonFiction: "#be123c",
    starColor: "#d97706",
    status: {
      finished: "#16a34a",
      reading: "#0284c7",
      tbr: "#64748b",
      dnf: "#be123c",
    },
    pattern: {
      id: "connections",
      color: "#0284c7",
      opacity: 6,
    },
  },
];

export const DEFAULT_THEME_ID = "midnight-sea";

export function getMasterTheme(id?: string | null): MasterTheme {
  if (!id) return MASTER_THEMES.find((t) => t.id === DEFAULT_THEME_ID)!;
  const match = MASTER_THEMES.find((t) => t.id === id);
  if (match) return match;
  // Fallback match by partial or legacy ids
  if (id === "navy") return getMasterTheme("midnight-sea");
  if (id === "obsidian") return getMasterTheme("obsidian-stealth");
  if (id === "espresso") return getMasterTheme("aged-bourbon");
  if (id === "forest") return getMasterTheme("alpine-evergreen");
  if (id === "slate") return getMasterTheme("scandinavian-slate");
  if (id === "zinc") return getMasterTheme("cyber-forge");
  if (id === "sepia") return getMasterTheme("sepia-parchment");
  if (id === "light") return getMasterTheme("editorial-ivory");
  if (id === "plum") return getMasterTheme("cherry-blossom");
  return MASTER_THEMES.find((t) => t.id === DEFAULT_THEME_ID)!;
}

export function hslStringFromHex(hex: string): string {
  if (!isValidHex(hex)) return "0 0% 50%";
  const { h, s, l } = hexToHsl(hex);
  return `${h} ${s}% ${l}%`;
}

/** Applies all tokens of a MasterTheme to an HTMLElement (usually document.documentElement) */
export function applyMasterThemeTokens(theme: MasterTheme, element: HTMLElement = document.documentElement) {
  // Surfaces
  element.style.setProperty("--background", hslStringFromHex(theme.surface.background), "important");
  element.style.setProperty("--foreground", hslStringFromHex(theme.surface.foreground), "important");
  element.style.setProperty("--card", hslStringFromHex(theme.surface.card), "important");
  element.style.setProperty("--card-foreground", hslStringFromHex(theme.surface.foreground), "important");
  element.style.setProperty("--popover", hslStringFromHex(theme.surface.card), "important");
  element.style.setProperty("--popover-foreground", hslStringFromHex(theme.surface.foreground), "important");
  element.style.setProperty("--border", hslStringFromHex(theme.surface.border), "important");
  element.style.setProperty("--input", hslStringFromHex(theme.surface.border), "important");
  element.style.setProperty("--secondary", hslStringFromHex(theme.surface.muted), "important");
  element.style.setProperty("--secondary-foreground", hslStringFromHex(theme.surface.foreground), "important");
  element.style.setProperty("--muted", hslStringFromHex(theme.surface.muted), "important");
  element.style.setProperty("--muted-foreground", hslStringFromHex(theme.surface.mutedForeground), "important");

  // Primary & Interactive Accent
  element.style.setProperty("--primary", hslStringFromHex(theme.primary), "important");
  element.style.setProperty("--primary-foreground", hslStringFromHex(theme.primaryForeground), "important");
  element.style.setProperty("--accent", hslStringFromHex(theme.accent), "important");
  element.style.setProperty("--accent-foreground", hslStringFromHex(theme.accentForeground), "important");
  element.style.setProperty("--ring", hslStringFromHex(theme.primary), "important");

  // Category Highlights
  element.style.setProperty("--nonfiction", hslStringFromHex(theme.nonFiction), "important");
  element.style.setProperty("--nonfiction-foreground", "0 0% 100%", "important");

  // Star Ratings & Badges
  element.style.setProperty("--star-color", hslStringFromHex(theme.starColor), "important");
  element.style.setProperty("--status-finished", theme.status.finished, "important");
  element.style.setProperty("--status-reading", theme.status.reading, "important");
  element.style.setProperty("--status-tbr", theme.status.tbr, "important");
  element.style.setProperty("--status-dnf", theme.status.dnf, "important");

  // Logo
  element.style.setProperty("--logo-color", theme.logoColor, "important");

  // Charts
  const { h, s, l } = hexToHsl(theme.primary);
  element.style.setProperty("--chart-1", `${h} ${s}% ${Math.min(l + 12, 90)}%`, "important");
  element.style.setProperty("--chart-2", `${h} ${s}% ${Math.min(l + 6, 80)}%`, "important");
  element.style.setProperty("--chart-3", `${h} ${s}% ${l}%`, "important");
  element.style.setProperty("--chart-4", `${h} ${s}% ${Math.max(l - 6, 20)}%`, "important");
  element.style.setProperty("--chart-5", `${h} ${s}% ${Math.max(l - 12, 12)}%`, "important");
}
