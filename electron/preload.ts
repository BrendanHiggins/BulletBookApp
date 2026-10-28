import { contextBridge, ipcRenderer } from "electron";
import type { BootstrapData, ElectronAPI } from "../shared/types";

// Read everything the first frame needs synchronously, before the renderer script runs.
// This is what removes the "Loading profiles..." screen.
const bootstrap: BootstrapData = ipcRenderer.sendSync("app:bootstrap");

const api: ElectronAPI = {
  isElectron: true,
  bootstrap,
  loadBooks: () => ipcRenderer.invoke("books:load"),
  saveBooks: (books) => ipcRenderer.invoke("books:save", books),
  loadSettings: () => ipcRenderer.invoke("settings:load"),
  saveSettings: (settings) => ipcRenderer.invoke("settings:save", settings),
  getDataPath: () => ipcRenderer.invoke("app:getDataPath"),
  openDataFolder: () => ipcRenderer.invoke("app:openDataFolder"),
  getAppDatabasePath: () => ipcRenderer.invoke("app:getAppDatabasePath"),
  openDatabaseFolder: () => ipcRenderer.invoke("app:openDatabaseFolder"),
  importBooks: () => ipcRenderer.invoke("app:importBooks"),
  exportBooks: (data) => ipcRenderer.invoke("app:exportBooks", data),
  switchLibraryFile: () => ipcRenderer.invoke("books:switchFile"),
  switchDatabaseFile: () => ipcRenderer.invoke("app:switchDatabaseFile"),
  listProfiles: () => ipcRenderer.invoke("profiles:list"),
  createProfile: (username) => ipcRenderer.invoke("profiles:create", username),
  selectProfile: (profileId) => ipcRenderer.invoke("profiles:select", profileId),
  deleteProfile: (profileId) => ipcRenderer.invoke("profiles:delete", profileId),
  openExternal: (url) => ipcRenderer.invoke("app:openExternal", url),
};

contextBridge.exposeInMainWorld("electronAPI", api);
