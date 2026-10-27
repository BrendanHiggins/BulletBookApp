const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  loadBooks: () => ipcRenderer.invoke('books:load'),
  saveBooks: (books) => ipcRenderer.invoke('books:save', books),
  loadSettings: () => ipcRenderer.invoke('settings:load'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  loadDatabase: () => ipcRenderer.invoke('database:load'),
  saveDatabase: (db) => ipcRenderer.invoke('database:save', db),
  getDataPath: () => ipcRenderer.invoke('app:getDataPath'),
  openDataFolder: () => ipcRenderer.invoke('app:openDataFolder'),
  getAppDatabasePath: () => ipcRenderer.invoke('app:getAppDatabasePath'),
  openDatabaseFolder: () => ipcRenderer.invoke('app:openDatabaseFolder'),
  importBooks: () => ipcRenderer.invoke('app:importBooks'),
  exportBooks: (data) => ipcRenderer.invoke('app:exportBooks', data),
  switchLibraryFile: () => ipcRenderer.invoke('books:switchFile'),
  getSystemUser: () => ipcRenderer.invoke('app:getSystemUser'),
  listProfiles: () => ipcRenderer.invoke('profiles:list'),
  createProfile: (username) => ipcRenderer.invoke('profiles:create', username),
  selectProfile: (profileId) => ipcRenderer.invoke('profiles:select', profileId),
  deleteProfile: (profileId) => ipcRenderer.invoke('profiles:delete', profileId),
});
