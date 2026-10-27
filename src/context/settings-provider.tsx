"use client";

import { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react";
import type { ReactNode } from "react";
import type { ProfileItem } from "@/types";

type SettingsContextType = {
  theme: string;
  setTheme: (theme: string) => void;
  backgroundTheme: string;
  setBackgroundTheme: (theme: string) => void;
  pattern: string;
  setPattern: (pattern: string) => void;
  bgOpacity: number;
  setBgOpacity: (opacity: number, persist?: boolean) => void;
  showBackground: boolean;
  setShowBackground: (show: boolean) => void;
  showSpiceRating: boolean;
  setShowSpiceRating: (show: boolean) => void;
  showRomanceTropes: boolean;
  setShowRomanceTropes: (show: boolean) => void;
  displayPages: boolean;
  setDisplayPages: (show: boolean) => void;
  displayFormat: boolean;
  setDisplayFormat: (show: boolean) => void;
  useSeriesHeaders: boolean;
  setUseSeriesHeaders: (use: boolean) => void;
  displayEntryCompleteness: boolean;
  setDisplayEntryCompleteness: (show: boolean) => void;
  trackFinishedMonth: boolean;
  setTrackFinishedMonth: (track: boolean) => void;
  allowHalfStars: boolean;
  setAllowHalfStars: (allow: boolean) => void;
  username: string;
  setUsername: (name: string) => void;
  profilePhoto: string | null;
  setProfilePhoto: (photo: string | null) => void;
  appDatabasePath: string;
  openDatabaseFolder: () => Promise<boolean>;
  skipSplashScreen: boolean;
  setSkipSplashScreen: (skip: boolean) => void;
  // Multi-profile
  profiles: ProfileItem[];
  activeProfile: ProfileItem | null;
  loadProfiles: () => Promise<void>;
  createProfile: (username: string) => Promise<{ success: boolean; profile?: ProfileItem; error?: string }>;
  selectProfile: (profileId: string) => Promise<{ success: boolean; error?: string }>;
  deleteProfile: (profileId: string) => Promise<boolean>;
  isMounted: boolean;
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
};

export const ALL_THEMES = [
  "red", "pink", "fuchsia", "purple", "violet", "indigo", "blue", "azure",
  "cyan", "jade", "green", "lime", "yellow", "amber", "pumpkin", "orange",
  "sand", "grey", "zinc", "slate"
];
export const DEFAULT_THEME = "indigo";
export const DEFAULT_PATTERN = "texture";
export const DEFAULT_BG_OPACITY = 15;

const LOCAL_STORAGE_SETTINGS_KEY = "bulletbook_settings";

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState(DEFAULT_THEME);
  const [backgroundTheme, setBackgroundThemeState] = useState(DEFAULT_THEME);
  const [pattern, setPatternState] = useState(DEFAULT_PATTERN);
  const [bgOpacity, setBgOpacityState] = useState(DEFAULT_BG_OPACITY);
  const [showBackground, setShowBackgroundState] = useState(true);

  const [showSpiceRating, setShowSpiceRatingState] = useState(true);
  const [showRomanceTropes, setShowRomanceTropesState] = useState(false);
  const [displayPages, setDisplayPagesState] = useState(true);
  const [displayFormat, setDisplayFormatState] = useState(true);
  const [useSeriesHeaders, setUseSeriesHeadersState] = useState(true);
  const [displayEntryCompleteness, setDisplayEntryCompletenessState] = useState(true);
  const [trackFinishedMonth, setTrackFinishedMonthState] = useState(false);
  const [allowHalfStars, setAllowHalfStarsState] = useState(false);

  const [username, setUsernameState] = useState("Reader");
  const [profilePhoto, setProfilePhotoState] = useState<string | null>(null);
  const [appDatabasePath, setAppDatabasePathState] = useState("");
  const [skipSplashScreen, setSkipSplashScreenState] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Multi-profile state
  const [profiles, setProfiles] = useState<ProfileItem[]>([]);
  const [activeProfile, setActiveProfile] = useState<ProfileItem | null>(null);

  const getValidTheme = (rawTheme?: string) => {
    if (rawTheme && ALL_THEMES.includes(rawTheme.toLowerCase())) {
      return rawTheme.toLowerCase();
    }
    return DEFAULT_THEME;
  };

  const applySettingsToState = useCallback((data: Record<string, any>) => {
    if (data.theme) setThemeState(getValidTheme(data.theme));
    if (data.backgroundTheme) setBackgroundThemeState(getValidTheme(data.backgroundTheme));
    if (data.pattern) setPatternState(data.pattern);
    if (typeof data.bgOpacity === "number") setBgOpacityState(data.bgOpacity);
    if (data.showBackground !== undefined) setShowBackgroundState(data.showBackground);

    if (data.showSpiceRating !== undefined) setShowSpiceRatingState(data.showSpiceRating);
    if (data.showRomanceTropes !== undefined) setShowRomanceTropesState(data.showRomanceTropes);
    if (data.displayPages !== undefined) setDisplayPagesState(data.displayPages);
    if (data.displayFormat !== undefined) setDisplayFormatState(data.displayFormat);
    if (data.useSeriesHeaders !== undefined) setUseSeriesHeadersState(data.useSeriesHeaders);
    if (data.displayEntryCompleteness !== undefined) setDisplayEntryCompletenessState(data.displayEntryCompleteness);
    if (data.trackFinishedMonth !== undefined) setTrackFinishedMonthState(data.trackFinishedMonth);
    if (data.allowHalfStars !== undefined) setAllowHalfStarsState(data.allowHalfStars);

    if (data.username && typeof data.username === "string") {
      setUsernameState(data.username);
    }
    if (data.user?.name && typeof data.user.name === "string") {
      setUsernameState(data.user.name);
    }
    if (data.profilePhoto !== undefined) {
      setProfilePhotoState(data.profilePhoto);
    }
    if (data.user?.photo !== undefined) {
      setProfilePhotoState(data.user.photo);
    }
    if (data.appDatabasePath && typeof data.appDatabasePath === "string") {
      setAppDatabasePathState(data.appDatabasePath);
    }
    if (data.skipSplashScreen !== undefined) {
      setSkipSplashScreenState(Boolean(data.skipSplashScreen));
    }
  }, []);

  const loadProfiles = useCallback(async () => {
    try {
      if (typeof window !== "undefined" && window.electronAPI?.listProfiles) {
        const res = await window.electronAPI.listProfiles();
        const list = res.profiles || [];
        setProfiles(list);
        const active = list.find(p => p.id === res.activeProfileId) || list[0] || null;
        setActiveProfile(active);
        return;
      } else if (typeof window !== "undefined" && window.localStorage) {
        const saved = window.localStorage.getItem("bulletbook_profiles");
        let list: ProfileItem[] = [];
        if (saved) {
          try { list = JSON.parse(saved); } catch {}
        }
        setProfiles(list);
        const activeId = window.localStorage.getItem("bulletbook_active_profile_id");
        const active = list.find(p => p.id === activeId) || list[0] || null;
        setActiveProfile(active);
      }
    } catch (e) {
      console.error("Failed to list profiles:", e);
    }
  }, []);

  const createProfile = useCallback(async (username: string) => {
    const clean = username.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!clean) return { success: false, error: "Username is required." };
    if (clean.length > 20) return { success: false, error: "Username must be 20 characters or fewer." };

    if (typeof window !== "undefined" && window.electronAPI?.createProfile) {
      const res = await window.electronAPI.createProfile(clean);
      if (res.success && res.profile) {
        await loadProfiles();
        setActiveProfile(res.profile);
        const loaded = await window.electronAPI.loadSettings();
        if (loaded) applySettingsToState(loaded);
        window.dispatchEvent(new CustomEvent("bulletbook:profile-switched", { detail: res }));
      }
      return res;
    } else if (typeof window !== "undefined" && window.localStorage) {
      if (profiles.length >= 6) return { success: false, error: "Limit of 6 profiles reached." };
      if (profiles.some(p => p.username === clean)) return { success: false, error: "Username already exists." };
      const newP: ProfileItem = {
        id: clean,
        username: clean,
        displayName: clean,
        photo: null,
        appDatabasePath: `bulletbook_${clean}_app_database.json`,
        bookDataPath: `bulletbook_${clean}_book_data.json`,
        bookCount: 0,
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
      };
      const updated = [...profiles, newP];
      setProfiles(updated);
      setActiveProfile(newP);
      window.localStorage.setItem("bulletbook_profiles", JSON.stringify(updated));
      window.localStorage.setItem("bulletbook_active_profile_id", clean);
      setUsernameState(clean);
      window.dispatchEvent(new CustomEvent("bulletbook:profile-switched", { detail: { profile: newP } }));
      return { success: true, profile: newP };
    }
    return { success: false, error: "Unable to create profile." };
  }, [profiles, loadProfiles, applySettingsToState]);

  const selectProfile = useCallback(async (profileId: string) => {
    if (typeof window !== "undefined" && window.electronAPI?.selectProfile) {
      const res = await window.electronAPI.selectProfile(profileId);
      if (res.success && res.profile) {
        setActiveProfile(res.profile);
        if (res.settings) {
          applySettingsToState(res.settings);
        }
        await loadProfiles();
        window.dispatchEvent(new CustomEvent("bulletbook:profile-switched", { detail: res }));
        return { success: true };
      }
      return { success: false, error: res.error || "Failed to switch profile." };
    } else if (typeof window !== "undefined" && window.localStorage) {
      const p = profiles.find(item => item.id === profileId);
      if (p) {
        setActiveProfile(p);
        window.localStorage.setItem("bulletbook_active_profile_id", profileId);
        setUsernameState(p.username);
        window.dispatchEvent(new CustomEvent("bulletbook:profile-switched", { detail: { profile: p } }));
        return { success: true };
      }
    }
    return { success: false, error: "Profile not found." };
  }, [profiles, applySettingsToState, loadProfiles]);

  const deleteProfile = useCallback(async (profileId: string) => {
    if (typeof window !== "undefined" && window.electronAPI?.deleteProfile) {
      const res = await window.electronAPI.deleteProfile(profileId);
      if (res.success) {
        await loadProfiles();
        return true;
      }
      return false;
    } else if (typeof window !== "undefined" && window.localStorage) {
      const updated = profiles.filter(p => p.id !== profileId);
      setProfiles(updated);
      window.localStorage.setItem("bulletbook_profiles", JSON.stringify(updated));
      if (activeProfile?.id === profileId) {
        const next = updated[0] || null;
        setActiveProfile(next);
        if (next) window.localStorage.setItem("bulletbook_active_profile_id", next.id);
      }
      return true;
    }
    return false;
  }, [profiles, activeProfile, loadProfiles]);

  // Load settings and profiles on startup
  useEffect(() => {
    async function loadSettings() {
      try {
        if (typeof window !== "undefined" && window.electronAPI) {
          await loadProfiles();
          const loaded = await window.electronAPI.loadSettings();
          if (loaded && Object.keys(loaded).length > 0) {
            applySettingsToState(loaded);
          } else {
            const sysUser = await window.electronAPI.getSystemUser();
            if (sysUser?.username) {
              setUsernameState(sysUser.username);
            }
          }
          if (window.electronAPI.getAppDatabasePath) {
            const dbPath = await window.electronAPI.getAppDatabasePath();
            if (dbPath) setAppDatabasePathState(dbPath);
          }
        } else if (typeof window !== "undefined" && window.localStorage) {
          await loadProfiles();
          const saved = window.localStorage.getItem(LOCAL_STORAGE_SETTINGS_KEY);
          if (saved) {
            applySettingsToState(JSON.parse(saved));
          }
        }
      } catch (err) {
        console.error("Failed to load settings:", err);
      } finally {
        setIsMounted(true);
      }
    }

    loadSettings();
  }, [applySettingsToState, loadProfiles]);

  // Apply theme class to HTML element
  useEffect(() => {
    if (isMounted) {
      const currentTheme = getValidTheme(theme);
      document.documentElement.className = '';
      document.documentElement.classList.add('dark', `pico-${currentTheme}`, currentTheme);

      const existingLink = document.getElementById("pico-theme-stylesheet");
      if (existingLink) {
        existingLink.remove();
      }
    }
  }, [theme, isMounted]);

  const saveSettings = async (partialSettings: Record<string, any>) => {
    try {
      const currentFullSettings = {
        theme,
        backgroundTheme,
        pattern,
        bgOpacity,
        showBackground,
        showSpiceRating,
        showRomanceTropes,
        displayPages,
        displayFormat,
        useSeriesHeaders,
        displayEntryCompleteness,
        trackFinishedMonth,
        allowHalfStars,
        username,
        profilePhoto,
        skipSplashScreen,
        ...partialSettings,
      };

      if (typeof window !== "undefined" && window.electronAPI) {
        await window.electronAPI.saveSettings(currentFullSettings);
      } else if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(LOCAL_STORAGE_SETTINGS_KEY, JSON.stringify(currentFullSettings));
      }
    } catch (err) {
      console.error("Failed to save settings:", err);
    }
  };

  const setTheme = (newTheme: string) => {
    setThemeState(newTheme);
    saveSettings({ theme: newTheme });
  };

  const setBackgroundTheme = (newBgTheme: string) => {
    setBackgroundThemeState(newBgTheme);
    saveSettings({ backgroundTheme: newBgTheme });
  };

  const setPattern = (newPattern: string) => {
    setPatternState(newPattern);
    saveSettings({ pattern: newPattern });
  };

  const setBgOpacity = (newOpacity: number, persist: boolean = true) => {
    setBgOpacityState(newOpacity);
    if (persist) {
      saveSettings({ bgOpacity: newOpacity });
    }
  };

  const setShowBackground = (show: boolean) => {
    setShowBackgroundState(show);
    saveSettings({ showBackground: show });
  };
  
  const setShowSpiceRating = (show: boolean) => {
    setShowSpiceRatingState(show);
    saveSettings({ showSpiceRating: show });
  };

  const setShowRomanceTropes = (show: boolean) => {
    setShowRomanceTropesState(show);
    saveSettings({ showRomanceTropes: show });
  };

  const setDisplayPages = (show: boolean) => {
    setDisplayPagesState(show);
    saveSettings({ displayPages: show });
  };

  const setDisplayFormat = (show: boolean) => {
    setDisplayFormatState(show);
    saveSettings({ displayFormat: show });
  };

  const setUseSeriesHeaders = (use: boolean) => {
    setUseSeriesHeadersState(use);
    saveSettings({ useSeriesHeaders: use });
  };

  const setDisplayEntryCompleteness = (show: boolean) => {
    setDisplayEntryCompletenessState(show);
    saveSettings({ displayEntryCompleteness: show });
  };

  const setTrackFinishedMonth = (track: boolean) => {
    setTrackFinishedMonthState(track);
    saveSettings({ trackFinishedMonth: track });
  };

  const setAllowHalfStars = (allow: boolean) => {
    setAllowHalfStarsState(allow);
    saveSettings({ allowHalfStars: allow });
  };

  const setUsername = (name: string) => {
    setUsernameState(name);
    saveSettings({ username: name });
  };

  const setProfilePhoto = (photo: string | null) => {
    setProfilePhotoState(photo);
    saveSettings({ profilePhoto: photo });
  };

  const openDatabaseFolder = async () => {
    if (typeof window !== "undefined" && window.electronAPI) {
      return await window.electronAPI.openDatabaseFolder();
    }
    return false;
  };

  const setSkipSplashScreen = (skip: boolean) => {
    setSkipSplashScreenState(skip);
    saveSettings({ skipSplashScreen: skip });
  };

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      backgroundTheme,
      setBackgroundTheme,
      pattern,
      setPattern,
      bgOpacity,
      setBgOpacity,
      showBackground,
      setShowBackground,
      showSpiceRating,
      setShowSpiceRating,
      showRomanceTropes,
      setShowRomanceTropes,
      displayPages,
      setDisplayPages,
      displayFormat,
      setDisplayFormat,
      useSeriesHeaders,
      setUseSeriesHeaders,
      displayEntryCompleteness,
      setDisplayEntryCompleteness,
      trackFinishedMonth,
      setTrackFinishedMonth,
      allowHalfStars,
      setAllowHalfStars,
      username,
      setUsername,
      profilePhoto,
      setProfilePhoto,
      appDatabasePath,
      openDatabaseFolder,
      skipSplashScreen,
      setSkipSplashScreen,
      profiles,
      activeProfile,
      loadProfiles,
      createProfile,
      selectProfile,
      deleteProfile,
      isMounted,
    }),
    [theme, backgroundTheme, pattern, bgOpacity, showBackground, showSpiceRating, showRomanceTropes, displayPages, displayFormat, useSeriesHeaders, displayEntryCompleteness, trackFinishedMonth, allowHalfStars, username, profilePhoto, appDatabasePath, skipSplashScreen, profiles, activeProfile, loadProfiles, createProfile, selectProfile, deleteProfile, isMounted]
  );
  
  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}
