import { createMemo, createSignal } from "solid-js";
import type { ProfileItem } from "@shared/types";
import { MAX_PROFILES, sanitizeUsername } from "@shared/types";
import { STARTER_BOOKS } from "@/lib/starter-books";
import { applyLoadedSettings } from "./settings";
import { replaceBooks } from "./books";

const boot = window.electronAPI.bootstrap;

const [profiles, setProfiles] = createSignal<ProfileItem[]>(boot.profiles ?? []);
const [activeProfileId, setActiveProfileId] = createSignal<string | null>(boot.activeProfileId);

export { profiles, activeProfileId };

export const activeProfile = createMemo(
  () => profiles().find((p) => p.id === activeProfileId()) ?? profiles()[0] ?? null,
);

export async function refreshProfiles() {
  const res = await window.electronAPI.listProfiles();
  setProfiles(res.profiles ?? []);
  setActiveProfileId(res.activeProfileId);
}

export type ProfileResult = { success: boolean; error?: string };

export async function createProfile(rawUsername: string): Promise<ProfileResult> {
  const clean = sanitizeUsername(rawUsername);
  if (!clean) return { success: false, error: "Username is required (lowercase letters, numbers, hyphens only)." };
  if (clean.length > 20) return { success: false, error: "Username must be 20 characters or fewer." };
  if (profiles().some((p) => p.username === clean)) return { success: false, error: `Profile "${clean}" already exists.` };
  if (profiles().length >= MAX_PROFILES) return { success: false, error: `Maximum limit of ${MAX_PROFILES} profiles reached.` };

  const res = await window.electronAPI.createProfile(clean);
  if (!res.success || !res.profile) return { success: false, error: res.error || "Failed to create profile." };

  // Load the new profile's (fresh) settings and seed sample books.
  const selected = await window.electronAPI.selectProfile(res.profile.id);
  applyLoadedSettings(selected.settings, clean);
  await window.electronAPI.saveBooks(STARTER_BOOKS);
  replaceBooks(STARTER_BOOKS, selected.dataPath ?? res.profile.bookDataPath);
  await refreshProfiles();
  return { success: true };
}

export async function selectProfile(profileId: string): Promise<ProfileResult> {
  const res = await window.electronAPI.selectProfile(profileId);
  if (!res.success || !res.profile) return { success: false, error: res.error || "Failed to switch profile." };
  applyLoadedSettings(res.settings, res.profile.username);
  replaceBooks(res.books ?? [], res.dataPath ?? res.profile.bookDataPath);
  setActiveProfileId(res.profile.id);
  void refreshProfiles();
  return { success: true };
}

export async function deleteProfile(profileId: string): Promise<boolean> {
  const res = await window.electronAPI.deleteProfile(profileId);
  if (res.success) {
    await refreshProfiles();
    const current = activeProfile();
    if (current) {
      await selectProfile(current.id);
    }
  }
  return res.success;
}
