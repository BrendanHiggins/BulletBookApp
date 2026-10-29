import { createSignal } from "solid-js";
import { createStore } from "solid-js/store";
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type LoadedSettings,
  type TextSize,
  type BaseTheme,
} from "@shared/types";
import { toast } from "./toast";
import { refreshProfiles } from "./profiles";
import { isValidHex, hexToHsl, applyCustomAccentVariables, removeCustomAccentVariables } from "@/lib/color";

export const ALL_BASE_THEMES: readonly BaseTheme[] = [
  "navy",
  "obsidian",
  "slate",
  "zinc",
  "espresso",
  "forest",
  "plum",
  "sepia",
  "light",
] as const;
export const DEFAULT_BASE_THEME: BaseTheme = "navy";

export function getValidBaseTheme(raw?: unknown): BaseTheme {
  if (typeof raw === "string" && (ALL_BASE_THEMES as readonly string[]).includes(raw.toLowerCase())) {
    return raw.toLowerCase() as BaseTheme;
  }
  return DEFAULT_BASE_THEME;
}

export const ALL_THEMES = [
  "red", "pink", "fuchsia", "purple", "violet", "indigo", "blue", "azure",
  "cyan", "jade", "green", "lime", "yellow", "amber", "pumpkin", "orange",
  "sand", "grey", "zinc", "slate",
] as const;
export const DEFAULT_THEME = "indigo";

export const VALID_TEXT_SIZES: readonly TextSize[] = ["small", "default", "large", "xl"] as const;

export function getValidTextSize(raw?: unknown): TextSize {
  if (typeof raw === "string" && (VALID_TEXT_SIZES as readonly string[]).includes(raw.toLowerCase())) {
    return raw.toLowerCase() as TextSize;
  }
  return "default";
}

const SAVE_DEBOUNCE_MS = 300;

export function getValidTheme(raw?: unknown): string {
  if (typeof raw === "string") {
    const lower = raw.toLowerCase();
    if ((ALL_THEMES as readonly string[]).includes(lower)) return lower;
    if (isValidHex(raw)) return raw;
    if (lower === "custom") return "custom";
  }
  return DEFAULT_THEME;
}

/** Normalizes a settings payload from disk into a full AppSettings object. */
export function normalizeSettings(loaded: LoadedSettings | null | undefined, fallbackName: string): AppSettings {
  const next: AppSettings = { ...DEFAULT_SETTINGS, username: fallbackName };
  if (!loaded) return next;
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof AppSettings)[]) {
    const value = loaded[key];
    if (value !== undefined && value !== null) (next as any)[key] = value;
  }
  if (loaded.profilePhoto === null) next.profilePhoto = null;
  next.baseTheme = getValidBaseTheme(next.baseTheme);
  next.theme = getValidTheme(next.theme);
  next.backgroundTheme = getValidTheme(next.backgroundTheme);
  next.customThemeColor = typeof next.customThemeColor === "string" ? next.customThemeColor : null;
  next.customBgColor = typeof next.customBgColor === "string" ? next.customBgColor : null;
  next.nonFictionColor = typeof next.nonFictionColor === "string" ? next.nonFictionColor : null;
  next.starColor = typeof next.starColor === "string" ? next.starColor : null;
  next.statusFinishedColor = typeof next.statusFinishedColor === "string" ? next.statusFinishedColor : null;
  next.statusReadingColor = typeof next.statusReadingColor === "string" ? next.statusReadingColor : null;
  next.statusTbrColor = typeof next.statusTbrColor === "string" ? next.statusTbrColor : null;
  next.statusDnfColor = typeof next.statusDnfColor === "string" ? next.statusDnfColor : null;
  next.textSize = getValidTextSize(next.textSize);
  next.skipSplashScreen = Boolean(next.skipSplashScreen);
  if (typeof next.bgOpacity !== "number") next.bgOpacity = DEFAULT_SETTINGS.bgOpacity;
  return next;
}

const boot = window.electronAPI.bootstrap;

const [settings, setSettingsStore] = createStore<AppSettings>(normalizeSettings(boot.settings, boot.systemUsername));
const [appDatabasePath, setAppDatabasePath] = createSignal(boot.appDatabasePath || boot.settings?.appDatabasePath || "");

export { settings, appDatabasePath };

// ---------------------------------------------------------------------------
// Debounced persistence: rapid changes (e.g. opacity slider) collapse into one write.
// ---------------------------------------------------------------------------
let pending: Partial<AppSettings> = {};
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function flushSave() {
  saveTimer = undefined;
  const patch = pending;
  pending = {};
  if (Object.keys(patch).length === 0) return;
  window.electronAPI.saveSettings({ ...settings, ...patch }).catch((err) => console.error("Failed to save settings:", err));
}

export function updateSetting<K extends keyof AppSettings>(key: K, value: AppSettings[K], persist = true) {
  setSettingsStore(key, value as any);
  if (!persist) return;
  pending[key] = value;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, SAVE_DEBOUNCE_MS);
}

// Make sure a pending write isn't lost when the window closes.
window.addEventListener("beforeunload", () => {
  if (saveTimer) {
    clearTimeout(saveTimer);
    flushSave();
  }
});

/** Replace all settings (used after switching profiles). Does not persist. */
export function applyLoadedSettings(loaded: LoadedSettings | null | undefined, fallbackName = boot.systemUsername) {
  if (saveTimer) {
    clearTimeout(saveTimer);
    flushSave();
  }
  setSettingsStore(normalizeSettings(loaded, fallbackName));
  if (loaded?.appDatabasePath) setAppDatabasePath(loaded.appDatabasePath);
}

export async function switchDatabaseFile(): Promise<{ success: boolean; filePath?: string; error?: string } | null> {
  try {
    const res = await window.electronAPI.switchDatabaseFile();
    if (!res || res.canceled) return null;
    if (res.success && res.filePath) {
      setAppDatabasePath(res.filePath);
      if (res.settings) {
        applyLoadedSettings(res.settings);
      }
      await refreshProfiles();
      toast({
        title: "Database Switched",
        description: "Active database file updated to:",
        emphasis: res.filePath.split(/[\/\\]/).pop(),
      });
      return { success: true, filePath: res.filePath };
    }
    return { success: false, error: res.error };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

export function openDatabaseFolder() {
  return window.electronAPI.openDatabaseFolder();
}

/** Applies the theme class and CSS variables to <html>. Call inside a reactive scope (e.g. createEffect in App). */
export function applyThemeClass() {
  const root = document.documentElement;
  const textSize = getValidTextSize(settings.textSize);
  const baseTheme = getValidBaseTheme(settings.baseTheme);
  const isLightMode = baseTheme === "light" || baseTheme === "sepia";

  const darkClass = isLightMode ? "" : "dark";
  const baseClass = `base-${baseTheme}`;
  const sizeClass = `text-size-${textSize}`;

  const isCustomAccent = settings.theme === "custom" || isValidHex(settings.theme);
  const customHex = settings.theme === "custom" ? settings.customThemeColor || "#6366f1" : settings.theme;

  if (isCustomAccent && isValidHex(customHex)) {
    removeCustomAccentVariables(root);
    applyCustomAccentVariables(customHex, root);
    root.className = [darkClass, baseClass, sizeClass].filter(Boolean).join(" ");
  } else {
    removeCustomAccentVariables(root);
    root.className = [darkClass, baseClass, `theme-${settings.theme}`, sizeClass].filter(Boolean).join(" ");
  }

  // Custom non-fiction override if user specified one
  if (settings.nonFictionColor && isValidHex(settings.nonFictionColor)) {
    const { h, s, l } = hexToHsl(settings.nonFictionColor);
    root.style.setProperty("--nonfiction", `${h} ${s}% ${l}%`);
  }

  // Custom star rating color variable
  if (settings.starColor && isValidHex(settings.starColor)) {
    const { h, s, l } = hexToHsl(settings.starColor);
    root.style.setProperty("--star-color", `${h} ${s}% ${l}%`);
  } else {
    root.style.removeProperty("--star-color");
  }
}
