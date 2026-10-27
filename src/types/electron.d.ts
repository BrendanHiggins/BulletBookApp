import type { Book, ProfileItem } from './index';

export interface ElectronAPI {
  isElectron: boolean;
  loadBooks: () => Promise<Book[]>;
  saveBooks: (books: Book[]) => Promise<{ success: boolean; error?: string }>;
  loadSettings: () => Promise<Record<string, any>>;
  saveSettings: (settings: Record<string, any>) => Promise<{ success: boolean; error?: string }>;
  loadDatabase: () => Promise<Record<string, any> | null>;
  saveDatabase: (db: Record<string, any>) => Promise<{ success: boolean; error?: string }>;
  getDataPath: () => Promise<string>;
  openDataFolder: () => Promise<boolean>;
  getAppDatabasePath: () => Promise<string>;
  openDatabaseFolder: () => Promise<boolean>;
  importBooks: () => Promise<Book[] | null>;
  exportBooks: (data: Book[]) => Promise<{ success: boolean; filePath?: string; canceled?: boolean }>;
  switchLibraryFile: () => Promise<{ success?: boolean; filePath?: string; books?: Book[]; canceled?: boolean; error?: string }>;
  getSystemUser: () => Promise<{ username: string }>;
  // Multi-profile APIs (up to 6)
  listProfiles: () => Promise<{ activeProfileId: string | null; profiles: ProfileItem[] }>;
  createProfile: (username: string) => Promise<{ success: boolean; profile?: ProfileItem; error?: string }>;
  selectProfile: (profileId: string) => Promise<{ success: boolean; profile?: ProfileItem; settings?: Record<string, any>; books?: Book[]; error?: string }>;
  deleteProfile: (profileId: string) => Promise<{ success: boolean; error?: string }>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
