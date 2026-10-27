import { createSignal } from "solid-js";
import { Award } from "lucide-solid";
import type { Book, SwitchFileResult } from "@shared/types";
import { achievements } from "@/lib/achievements";
import { toast } from "./toast";

const boot = window.electronAPI.bootstrap;

const [books, setBooksSignal] = createSignal<Book[]>(boot.books ?? []);
const [dataPath, setDataPath] = createSignal(boot.dataPath ?? "");

export { books, dataPath };

export function fileName(path: string): string {
  return path.split(/[/\\]/).pop() || path;
}

// ---------------------------------------------------------------------------
// Achievements: toast when a change unlocks something new
// ---------------------------------------------------------------------------
function unlockedIds(list: Book[]): Set<string> {
  const ids = new Set<string>();
  if (list.length === 0) return ids;
  for (const a of achievements) if (a.check(list)) ids.add(a.id);
  return ids;
}

let prevUnlocked = unlockedIds(books());

function announceNewAchievements(list: Book[]) {
  const current = unlockedIds(list);
  for (const id of current) {
    if (prevUnlocked.has(id)) continue;
    const a = achievements.find((x) => x.id === id);
    if (a) toast({ title: "Achievement Unlocked!", description: "You've earned:", emphasis: a.name, icon: Award });
  }
  prevUnlocked = current;
}

/** Replace books without toasting achievements (used for loading/switching). */
export function replaceBooks(list: Book[], path?: string) {
  setBooksSignal(list);
  prevUnlocked = unlockedIds(list);
  if (path !== undefined) setDataPath(path);
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------
async function persist(next: Book[]) {
  setBooksSignal(next);
  announceNewAchievements(next);
  try {
    const res = await window.electronAPI.saveBooks(next);
    if (res && !res.success) {
      toast({ title: "Save Warning", description: res.error || "Failed to write book changes to disk.", variant: "destructive" });
    }
  } catch (err) {
    console.error("Failed to save books:", err);
    toast({ title: "Save Error", description: err instanceof Error ? err.message : "Failed to persist books.", variant: "destructive" });
  }
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function saveBook(book: Book) {
  const withId = book.id ? book : { ...book, id: newId() };
  const prev = books();
  const index = prev.findIndex((b) => b.id === withId.id);
  const next = index >= 0 ? prev.map((b, i) => (i === index ? { ...b, ...withId } : b)) : [withId, ...prev];
  return persist(next);
}

export function saveBooksBatch(toSave: Book[]) {
  if (toSave.length === 0) return Promise.resolve();
  const map = new Map(books().map((b) => [b.id, b]));
  for (const b of toSave) {
    const id = b.id || newId();
    map.set(id, { ...b, id });
  }
  return persist(Array.from(map.values()));
}

export function deleteBook(id: string) {
  return persist(books().filter((b) => b.id !== id));
}

export function deleteBooksBatch(ids: string[]) {
  if (ids.length === 0) return Promise.resolve();
  const set = new Set(ids);
  return persist(books().filter((b) => !set.has(b.id)));
}

export async function reloadBooks() {
  const [list, path] = await Promise.all([window.electronAPI.loadBooks(), window.electronAPI.getDataPath()]);
  replaceBooks(Array.isArray(list) ? list : [], path);
}

export function openDataFolder() {
  return window.electronAPI.openDataFolder();
}

export async function switchLibraryFile(): Promise<SwitchFileResult | null> {
  try {
    const res = await window.electronAPI.switchLibraryFile();
    if (res?.success && res.filePath) {
      replaceBooks(Array.isArray(res.books) ? res.books : [], res.filePath);
      toast({ title: "Library File Switched", description: `Active file: ${fileName(res.filePath)}` });
    } else if (res?.error) {
      toast({ title: "Switch Failed", description: res.error, variant: "destructive" });
    }
    return res;
  } catch (err) {
    console.error("Error switching library file:", err);
    toast({ title: "Error", description: err instanceof Error ? err.message : "Failed to switch library file.", variant: "destructive" });
    return null;
  }
}
