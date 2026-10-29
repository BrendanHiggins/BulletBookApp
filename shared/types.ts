// Types shared by the Electron main process, preload, and Solid renderer.

export type BookStatus = "TBR" | "Reading" | "Finished" | "DNF";

export type BookFormat = "Physical" | "E-book" | "Audiobook";

export type TextSize = "small" | "default" | "large" | "xl";

export type BaseTheme =
  | "navy"
  | "obsidian"
  | "slate"
  | "zinc"
  | "espresso"
  | "forest"
  | "plum"
  | "sepia"
  | "light";

export interface Book {
  id: string;
  title: string;
  author: string;
  series?: string;
  seriesOrder?: number;
  genre: string[];
  subGenres?: string[];
  tags?: string[];
  romanceTropes?: string[];
  category: "Fiction" | "Non-Fiction";
  status: BookStatus | string; // Can be a string for series summary
  format?: BookFormat;
  finishYear?: number;
  finishMonth?: number; // 1-12
  rating?: number; // 1-5
  spiceRating?: number; // 1-5
  review?: string;
  pages?: number;
  // For table grouping
  isSeries?: boolean;
  subRows?: Book[];
}

export interface ProfileItem {
  id: string;
  username: string; // one word lowercase, no spaces
  displayName?: string;
  photo?: string | null;
  appDatabasePath: string;
  bookDataPath: string;
  bookCount?: number;
  createdAt: string;
  lastActiveAt: string;
}

/** Persisted per-profile settings (stored in bulletbook_<user>_app_database.json). */
export interface AppSettings {
  themePreset?: string;
  baseTheme: BaseTheme;
  theme: string;
  customThemeColor?: string | null;
  backgroundTheme: string;
  customBgColor?: string | null;
  pattern: string;
  bgOpacity: number;
  showBackground: boolean;
  textSize: TextSize;
  // Custom color palette overrides
  nonFictionColor?: string | null;
  starColor?: string | null;
  statusFinishedColor?: string | null;
  statusReadingColor?: string | null;
  statusTbrColor?: string | null;
  statusDnfColor?: string | null;
  showSpiceRating: boolean;
  showRomanceTropes: boolean;
  displayPages: boolean;
  displayFormat: boolean;
  useSeriesHeaders: boolean;
  displayEntryCompleteness: boolean;
  trackFinishedMonth: boolean;
  allowHalfStars: boolean;
  skipSplashScreen: boolean;
  username: string;
  profilePhoto: string | null;
}

export const DEFAULT_SETTINGS: AppSettings = {
  themePreset: "midnight-sea",
  baseTheme: "navy",
  theme: "midnight-sea",
  customThemeColor: null,
  backgroundTheme: "indigo",
  customBgColor: null,
  pattern: "texture",
  bgOpacity: 15,
  showBackground: true,
  textSize: "default",
  nonFictionColor: null,
  starColor: null,
  statusFinishedColor: null,
  statusReadingColor: null,
  statusTbrColor: null,
  statusDnfColor: null,
  showSpiceRating: true,
  showRomanceTropes: false,
  displayPages: true,
  displayFormat: true,
  useSeriesHeaders: true,
  displayEntryCompleteness: true,
  trackFinishedMonth: false,
  allowHalfStars: false,
  skipSplashScreen: false,
  username: "Reader",
  profilePhoto: null,
};

export type LoadedSettings = Partial<AppSettings> & {
  appDatabasePath?: string;
  activeBooksPath?: string;
  activeProfileId?: string | null;
  [key: string]: unknown;
};

/** Everything the renderer needs for its first frame, returned synchronously by the preload. */
export interface BootstrapData {
  profiles: ProfileItem[];
  activeProfileId: string | null;
  settings: LoadedSettings | null;
  books: Book[];
  dataPath: string;
  appDatabasePath: string;
  systemUsername: string;
}

export interface SaveResult {
  success: boolean;
  error?: string;
}

export interface SwitchFileResult {
  success?: boolean;
  filePath?: string;
  books?: Book[];
  canceled?: boolean;
  error?: string;
}

export interface SwitchDatabaseResult {
  success?: boolean;
  filePath?: string;
  settings?: LoadedSettings;
  canceled?: boolean;
  error?: string;
}

export interface SelectProfileResult {
  success: boolean;
  profile?: ProfileItem;
  settings?: LoadedSettings;
  books?: Book[];
  dataPath?: string;
  error?: string;
}

export interface ElectronAPI {
  isElectron: true;
  bootstrap: BootstrapData;
  loadBooks: () => Promise<Book[]>;
  saveBooks: (books: Book[]) => Promise<SaveResult>;
  loadSettings: () => Promise<LoadedSettings>;
  saveSettings: (settings: Partial<AppSettings>) => Promise<SaveResult>;
  getDataPath: () => Promise<string>;
  openDataFolder: () => Promise<boolean>;
  getAppDatabasePath: () => Promise<string>;
  openDatabaseFolder: () => Promise<boolean>;
  importBooks: () => Promise<Book[] | null>;
  exportBooks: (data: Book[]) => Promise<{ success: boolean; filePath?: string; canceled?: boolean }>;
  switchLibraryFile: () => Promise<SwitchFileResult>;
  switchDatabaseFile: () => Promise<SwitchDatabaseResult>;
  listProfiles: () => Promise<{ activeProfileId: string | null; profiles: ProfileItem[] }>;
  createProfile: (username: string) => Promise<{ success: boolean; profile?: ProfileItem; error?: string }>;
  selectProfile: (profileId: string) => Promise<SelectProfileResult>;
  deleteProfile: (profileId: string) => Promise<SaveResult>;
  openExternal: (url: string) => Promise<void>;
}

export const MAX_PROFILES = 6;

export function sanitizeUsername(input: unknown): string {
  if (!input || typeof input !== "string") return "";
  return input.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
}
