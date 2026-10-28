import { app, BrowserWindow, ipcMain, shell, dialog } from "electron";
import type { OpenDialogOptions, SaveDialogOptions } from "electron";
import { join, dirname, basename } from "path";
import fs from "fs";
import os from "os";
import {
  DEFAULT_SETTINGS,
  MAX_PROFILES,
  sanitizeUsername,
  type Book,
  type BootstrapData,
  type LoadedSettings,
  type ProfileItem,
} from "../shared/types";

// ---------------------------------------------------------------------------
// Paths (per-user %APPDATA%/bulletbook — unchanged from the Next.js version)
// ---------------------------------------------------------------------------
app.setName("bulletbook");
app.setPath("userData", join(app.getPath("appData"), "bulletbook"));
const userDataPath = app.getPath("userData");
const defaultBooksFilePath = join(userDataPath, "books.json");
const legacySettingsFilePath = join(userDataPath, "settings.json");
const defaultAppDatabaseFilePath = join(userDataPath, "app_database.json");
const profilesFilePath = join(userDataPath, "profiles.json");
const appRoot = app.getAppPath();
const seedBooksPath = join(appRoot, "data", "books.json");

let mainWindow: BrowserWindow | null = null;

interface ProfilesRegistry {
  activeProfileId: string | null;
  profiles: ProfileItem[];
}

interface AppDatabase {
  version?: number;
  user?: { name?: string; photo?: string | null };
  settings?: Record<string, unknown> & { activeBooksPath?: string };
  files?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// JSON helpers
// ---------------------------------------------------------------------------
function readJson<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
    }
  } catch (err) {
    console.error(`Failed to read ${filePath}:`, err);
  }
  return fallback;
}

function writeJson(filePath: string, data: unknown): void {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function getSystemUsername(): string {
  try {
    const user = os.userInfo().username;
    if (user) return user.charAt(0).toUpperCase() + user.slice(1);
  } catch {
    /* ignore */
  }
  const envUser = process.env.USERNAME || process.env.USER;
  if (envUser) return envUser.charAt(0).toUpperCase() + envUser.slice(1);
  return "Reader";
}

function newAppDatabase(name: string, activeBooksPath: string): AppDatabase {
  const { username: _u, profilePhoto: _p, ...settings } = DEFAULT_SETTINGS;
  return {
    version: 1,
    user: { name, photo: null },
    settings: { ...settings, activeBooksPath },
    files: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Profiles registry
// ---------------------------------------------------------------------------
function getProfilesRegistry(): ProfilesRegistry {
  if (fs.existsSync(profilesFilePath)) {
    const data = readJson<Partial<ProfilesRegistry>>(profilesFilePath, {});
    if (Array.isArray(data.profiles)) {
      return { activeProfileId: data.activeProfileId ?? null, profiles: data.profiles };
    }
  }

  // Automatic migration of pre-profile app data, if it exists
  const legacyDb = readJson<AppDatabase | null>(defaultAppDatabaseFilePath, null);
  const legacySettings = readJson<Record<string, any> | null>(legacySettingsFilePath, null);
  const existingUser: string | undefined = legacyDb?.user?.name ?? legacySettings?.username;
  const existingActiveBooks: string | undefined =
    (legacyDb?.settings?.activeBooksPath as string | undefined) ?? legacySettings?.activeBooksPath;

  if (existingUser || legacyDb) {
    const rawName = existingUser || getSystemUsername();
    const cleanUsername = sanitizeUsername(rawName) || "reader";
    const profileDbPath = join(userDataPath, `bulletbook_${cleanUsername}_app_database.json`);
    const profileBooksPath = join(userDataPath, `bulletbook_${cleanUsername}_book_data.json`);

    try {
      if (!fs.existsSync(profileDbPath) && legacyDb) fs.copyFileSync(defaultAppDatabaseFilePath, profileDbPath);
      const sourceBooks =
        existingActiveBooks && fs.existsSync(existingActiveBooks)
          ? existingActiveBooks
          : fs.existsSync(defaultBooksFilePath)
            ? defaultBooksFilePath
            : seedBooksPath;
      if (!fs.existsSync(profileBooksPath) && fs.existsSync(sourceBooks)) fs.copyFileSync(sourceBooks, profileBooksPath);

      if (fs.existsSync(profileDbPath)) {
        const pDb = readJson<AppDatabase>(profileDbPath, {});
        pDb.settings = { ...(pDb.settings ?? {}), activeBooksPath: profileBooksPath };
        pDb.user = { ...(pDb.user ?? {}), name: rawName };
        writeJson(profileDbPath, pDb);
      }
    } catch (err) {
      console.error("Profile migration failed:", err);
    }

    const now = new Date().toISOString();
    const initial: ProfilesRegistry = {
      activeProfileId: cleanUsername,
      profiles: [
        {
          id: cleanUsername,
          username: cleanUsername,
          displayName: rawName,
          photo: null,
          appDatabasePath: profileDbPath,
          bookDataPath: profileBooksPath,
          createdAt: now,
          lastActiveAt: now,
        },
      ],
    };
    saveProfilesRegistry(initial);
    return initial;
  }

  // Fresh install with no existing profiles
  const empty: ProfilesRegistry = { activeProfileId: null, profiles: [] };
  saveProfilesRegistry(empty);
  return empty;
}

function saveProfilesRegistry(registry: ProfilesRegistry): boolean {
  try {
    writeJson(profilesFilePath, registry);
    return true;
  } catch (err) {
    console.error("Failed to save profiles registry:", err);
    return false;
  }
}

function getActiveProfile(registry = getProfilesRegistry()): ProfileItem | null {
  if (registry.profiles.length === 0) return null;
  return registry.profiles.find((p) => p.id === registry.activeProfileId) ?? registry.profiles[0] ?? null;
}

function getActiveAppDatabasePath(): string {
  return getActiveProfile()?.appDatabasePath || defaultAppDatabaseFilePath;
}

function getActiveBooksFilePath(): string {
  const db = readJson<AppDatabase>(getActiveAppDatabasePath(), {});
  const fromDb = db.settings?.activeBooksPath;
  if (fromDb && typeof fromDb === "string") return fromDb;
  return getActiveProfile()?.bookDataPath || defaultBooksFilePath;
}

function readBooks(filePath: string): Book[] {
  const data = readJson<unknown>(filePath, []);
  return Array.isArray(data) ? (data as Book[]) : [];
}

function enrichProfiles(profiles: ProfileItem[]): ProfileItem[] {
  return profiles.map((p) => {
    let photo = p.photo ?? null;
    let bookCount = 0;
    try {
      const db = readJson<AppDatabase>(p.appDatabasePath, {});
      if (db.user?.photo) photo = db.user.photo;
      const booksPath = (db.settings?.activeBooksPath as string | undefined) || p.bookDataPath;
      bookCount = readBooks(booksPath).length;
    } catch {
      /* ignore */
    }
    return { ...p, photo, bookCount };
  });
}

/** Settings for a profile in the shape the renderer expects. */
function loadProfileSettings(profile: ProfileItem | null): LoadedSettings {
  const dbPath = profile?.appDatabasePath || defaultAppDatabaseFilePath;
  const db = readJson<AppDatabase>(dbPath, {});
  return {
    ...(db.settings ?? {}),
    username: db.user?.name || profile?.username || getSystemUsername(),
    profilePhoto: db.user?.photo ?? profile?.photo ?? null,
    appDatabasePath: dbPath,
    activeProfileId: profile?.id ?? null,
  };
}

// Ensure the active profile's database and books files exist
function ensureDataFiles(): void {
  if (!fs.existsSync(userDataPath)) fs.mkdirSync(userDataPath, { recursive: true });
  const profile = getActiveProfile();
  if (!profile) return; // Fresh install: files are created when the first profile is made

  if (!fs.existsSync(profile.appDatabasePath)) {
    writeJson(profile.appDatabasePath, newAppDatabase(profile.displayName || profile.username, profile.bookDataPath));
  }
  const activeBooks = getActiveBooksFilePath();
  if (!fs.existsSync(activeBooks)) {
    fs.mkdirSync(dirname(activeBooks), { recursive: true });
    writeJson(activeBooks, []);
  }
}

function updateAppWindowTitle(customPath?: string): void {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    const profile = getActiveProfile();
    const fileName = basename(customPath || getActiveBooksFilePath());
    const userPart = profile?.username ? `${profile.username} — ` : "";
    mainWindow.setTitle(`BulletBook — ${userPart}${fileName}`);
  } catch {
    /* ignore */
  }
}

function focusedWindow(): BrowserWindow | null {
  const win = BrowserWindow.getFocusedWindow() || mainWindow;
  return win && !win.isDestroyed() ? win : null;
}

async function showOpen(options: OpenDialogOptions) {
  const win = focusedWindow();
  return win ? dialog.showOpenDialog(win, options) : dialog.showOpenDialog(options);
}

async function showSave(options: SaveDialogOptions) {
  const win = focusedWindow();
  return win ? dialog.showSaveDialog(win, options) : dialog.showSaveDialog(options);
}

// ---------------------------------------------------------------------------
// Bootstrap (synchronous) — gives the renderer everything for its first frame
// ---------------------------------------------------------------------------
ipcMain.on("app:bootstrap", (event) => {
  try {
    ensureDataFiles();
    const registry = getProfilesRegistry();
    const active = getActiveProfile(registry);
    const dataPath = active ? getActiveBooksFilePath() : "";
    const data: BootstrapData = {
      profiles: enrichProfiles(registry.profiles),
      activeProfileId: active?.id ?? null,
      settings: active ? loadProfileSettings(active) : null,
      books: active ? readBooks(dataPath) : [],
      dataPath,
      appDatabasePath: active?.appDatabasePath ?? "",
      systemUsername: getSystemUsername(),
    };
    event.returnValue = data;
  } catch (err) {
    console.error("Bootstrap failed:", err);
    const fallback: BootstrapData = {
      profiles: [],
      activeProfileId: null,
      settings: null,
      books: [],
      dataPath: "",
      appDatabasePath: "",
      systemUsername: getSystemUsername(),
    };
    event.returnValue = fallback;
  }
});

// ---------------------------------------------------------------------------
// Profiles
// ---------------------------------------------------------------------------
ipcMain.handle("profiles:list", async () => {
  const registry = getProfilesRegistry();
  return { activeProfileId: registry.activeProfileId, profiles: enrichProfiles(registry.profiles) };
});

ipcMain.handle("profiles:create", async (_event, rawUsername: string) => {
  try {
    const cleanUsername = sanitizeUsername(rawUsername);
    if (!cleanUsername) {
      return { success: false, error: "Username must contain at least one valid character (lowercase letters, numbers, hyphens)." };
    }
    if (cleanUsername.length > 20) return { success: false, error: "Username must be 20 characters or fewer." };

    const registry = getProfilesRegistry();
    if (registry.profiles.length >= MAX_PROFILES) {
      return { success: false, error: `Maximum limit of ${MAX_PROFILES} profiles reached.` };
    }
    if (registry.profiles.some((p) => p.username === cleanUsername)) {
      return { success: false, error: `A profile with username "${cleanUsername}" already exists.` };
    }

    const appDatabasePath = join(userDataPath, `bulletbook_${cleanUsername}_app_database.json`);
    const bookDataPath = join(userDataPath, `bulletbook_${cleanUsername}_book_data.json`);
    if (!fs.existsSync(bookDataPath)) writeJson(bookDataPath, []);
    writeJson(appDatabasePath, newAppDatabase(cleanUsername, bookDataPath));

    const now = new Date().toISOString();
    const profile: ProfileItem = {
      id: cleanUsername,
      username: cleanUsername,
      displayName: cleanUsername,
      photo: null,
      appDatabasePath,
      bookDataPath,
      createdAt: now,
      lastActiveAt: now,
    };
    registry.profiles.push(profile);
    registry.activeProfileId = cleanUsername;
    saveProfilesRegistry(registry);
    updateAppWindowTitle();
    return { success: true, profile: { ...profile, bookCount: 0 } };
  } catch (err) {
    console.error("Failed to create profile:", err);
    return { success: false, error: errorMessage(err) };
  }
});

ipcMain.handle("profiles:select", async (_event, profileId: string) => {
  try {
    const registry = getProfilesRegistry();
    const profile = registry.profiles.find((p) => p.id === profileId || p.username === profileId);
    if (!profile) return { success: false, error: "Profile not found." };

    registry.activeProfileId = profile.id;
    profile.lastActiveAt = new Date().toISOString();
    saveProfilesRegistry(registry);
    ensureDataFiles();
    updateAppWindowTitle();

    const settings = loadProfileSettings(profile);
    const dataPath = getActiveBooksFilePath();
    return { success: true, profile, settings, books: readBooks(dataPath), dataPath };
  } catch (err) {
    console.error("Failed to select profile:", err);
    return { success: false, error: errorMessage(err) };
  }
});

ipcMain.handle("profiles:delete", async (_event, profileId: string) => {
  try {
    const registry = getProfilesRegistry();
    const index = registry.profiles.findIndex((p) => p.id === profileId || p.username === profileId);
    if (index === -1) return { success: false, error: "Profile not found." };
    const [deleted] = registry.profiles.splice(index, 1);
    if (registry.activeProfileId === profileId || registry.activeProfileId === deleted?.id) {
      registry.activeProfileId = registry.profiles[0]?.id ?? null;
    }
    saveProfilesRegistry(registry);

    if (deleted?.appDatabasePath && fs.existsSync(deleted.appDatabasePath)) {
      try {
        fs.unlinkSync(deleted.appDatabasePath);
      } catch (e) {
        console.warn("Could not remove database file:", e);
      }
    }
    if (deleted?.bookDataPath && fs.existsSync(deleted.bookDataPath)) {
      try {
        fs.unlinkSync(deleted.bookDataPath);
      } catch (e) {
        console.warn("Could not remove book data file:", e);
      }
    }

    updateAppWindowTitle();
    return { success: true };
  } catch (err) {
    console.error("Failed to delete profile:", err);
    return { success: false, error: errorMessage(err) };
  }
});

// ---------------------------------------------------------------------------
// Books
// ---------------------------------------------------------------------------
ipcMain.handle("books:load", async () => {
  ensureDataFiles();
  const filePath = getActiveBooksFilePath();
  updateAppWindowTitle(filePath);
  return readBooks(filePath);
});

ipcMain.handle("books:save", async (_event, books: Book[]) => {
  try {
    ensureDataFiles();
    writeJson(getActiveBooksFilePath(), books);
    return { success: true };
  } catch (err) {
    console.error("Failed to write books JSON:", err);
    return { success: false, error: errorMessage(err) };
  }
});

ipcMain.handle("books:switchFile", async () => {
  try {
    ensureDataFiles();
    const result = await showOpen({
      title: "Switch or Open Library File",
      defaultPath: dirname(getActiveBooksFilePath()),
      filters: [
        { name: "JSON Files", extensions: ["json"] },
        { name: "All Files", extensions: ["*"] },
      ],
      properties: ["openFile", "promptToCreate"],
    });
    if (result.canceled || result.filePaths.length === 0) return { canceled: true };

    const selectedPath = result.filePaths[0];
    if (!fs.existsSync(selectedPath)) writeJson(selectedPath, []);

    const activeDbPath = getActiveAppDatabasePath();
    const db = readJson<AppDatabase>(activeDbPath, {});
    db.settings = { ...(db.settings ?? {}), activeBooksPath: selectedPath };
    db.updatedAt = new Date().toISOString();
    writeJson(activeDbPath, db);

    const registry = getProfilesRegistry();
    const profile = registry.profiles.find((p) => p.id === registry.activeProfileId);
    if (profile) {
      profile.bookDataPath = selectedPath;
      saveProfilesRegistry(registry);
    }

    updateAppWindowTitle(selectedPath);
    return { success: true, filePath: selectedPath, books: readBooks(selectedPath) };
  } catch (err) {
    console.error("Failed to switch library file:", err);
    return { success: false, error: errorMessage(err) };
  }
});

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
ipcMain.handle("app:switchDatabaseFile", async () => {
  try {
    ensureDataFiles();
    const result = await showOpen({
      title: "Switch or Open Application Database File",
      defaultPath: dirname(getActiveAppDatabasePath()),
      filters: [
        { name: "JSON Files", extensions: ["json"] },
        { name: "All Files", extensions: ["*"] },
      ],
      properties: ["openFile", "promptToCreate"],
    });
    if (result.canceled || result.filePaths.length === 0) return { canceled: true };

    const selectedPath = result.filePaths[0];
    const profile = getActiveProfile();

    if (!fs.existsSync(selectedPath)) {
      const existing = getActiveAppDatabasePath();
      if (fs.existsSync(existing)) {
        fs.copyFileSync(existing, selectedPath);
      } else {
        writeJson(
          selectedPath,
          newAppDatabase(profile?.displayName || profile?.username || "reader", getActiveBooksFilePath())
        );
      }
    }

    const registry = getProfilesRegistry();
    const activeItem = registry.profiles.find((p) => p.id === registry.activeProfileId);
    if (activeItem) {
      activeItem.appDatabasePath = selectedPath;
      saveProfilesRegistry(registry);
    }

    const updatedProfile = getActiveProfile(registry);
    const settings = loadProfileSettings(updatedProfile);

    return { success: true, filePath: selectedPath, settings };
  } catch (err) {
    console.error("Failed to switch database file:", err);
    return { success: false, error: errorMessage(err) };
  }
});

ipcMain.handle("settings:load", async () => {
  ensureDataFiles();
  return loadProfileSettings(getActiveProfile());
});

ipcMain.handle("settings:save", async (_event, newSettings: Record<string, unknown>) => {
  try {
    ensureDataFiles();
    const activeDbPath = getActiveAppDatabasePath();
    const db = readJson<AppDatabase>(activeDbPath, { version: 1, user: {}, settings: {}, files: {} });
    db.user = db.user ?? {};
    db.files = db.files ?? {};

    if (newSettings.username !== undefined) db.user.name = newSettings.username as string;
    if (newSettings.profilePhoto !== undefined) db.user.photo = newSettings.profilePhoto as string | null;

    const { profilePhoto: _photo, appDatabasePath: _db, activeProfileId: _id, ...rest } = newSettings;
    db.settings = { ...(db.settings ?? {}), ...rest };
    db.updatedAt = new Date().toISOString();
    writeJson(activeDbPath, db);

    const registry = getProfilesRegistry();
    const profile = registry.profiles.find((p) => p.id === registry.activeProfileId);
    if (profile) {
      if (newSettings.profilePhoto !== undefined) profile.photo = newSettings.profilePhoto as string | null;
      if (newSettings.username !== undefined) profile.displayName = newSettings.username as string;
      saveProfilesRegistry(registry);
    }
    return { success: true };
  } catch (err) {
    console.error("Failed to write settings:", err);
    return { success: false, error: errorMessage(err) };
  }
});

// ---------------------------------------------------------------------------
// Files, folders, import/export, external links
// ---------------------------------------------------------------------------
ipcMain.handle("app:getAppDatabasePath", async () => getActiveAppDatabasePath());
ipcMain.handle("app:getDataPath", async () => getActiveBooksFilePath());

ipcMain.handle("app:openDatabaseFolder", async () => {
  const dbPath = getActiveAppDatabasePath();
  if (fs.existsSync(dbPath)) shell.showItemInFolder(dbPath);
  else await shell.openPath(userDataPath);
  return true;
});

ipcMain.handle("app:openDataFolder", async () => {
  const filePath = getActiveBooksFilePath();
  if (fs.existsSync(filePath)) shell.showItemInFolder(filePath);
  else await shell.openPath(dirname(filePath));
  return true;
});

ipcMain.handle("app:importBooks", async () => {
  const result = await showOpen({
    title: "Import Books JSON",
    filters: [{ name: "JSON Files", extensions: ["json"] }],
    properties: ["openFile"],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return readBooks(result.filePaths[0]);
});

ipcMain.handle("app:exportBooks", async (_event, data: Book[]) => {
  const result = await showSave({
    title: "Export Books JSON",
    defaultPath: "books.json",
    filters: [{ name: "JSON Files", extensions: ["json"] }],
  });
  if (result.canceled || !result.filePath) return { success: false, canceled: true };
  writeJson(result.filePath, data);
  return { success: true, filePath: result.filePath };
});

ipcMain.handle("app:openExternal", async (_event, url: string) => {
  if (typeof url === "string" && /^https?:\/\//.test(url)) await shell.openExternal(url);
});

// ---------------------------------------------------------------------------
// Window
// ---------------------------------------------------------------------------
function createMainWindow(): BrowserWindow {
  const iconPath = join(appRoot, "public", process.platform === "win32" ? "icon.ico" : "icon.png");

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: "BulletBook",
    show: false,
    backgroundColor: "#030712",
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  });

  mainWindow.once("ready-to-show", () => mainWindow?.show());
  updateAppWindowTitle();

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
    if (process.argv.includes("--devtools")) mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("http:") || url.startsWith("https:")) shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  return mainWindow;
}

app.whenReady().then(() => {
  ensureDataFiles();
  createMainWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
