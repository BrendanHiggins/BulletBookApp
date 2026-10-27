const { app, BrowserWindow, ipcMain, shell, dialog, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');
const url = require('url');
const os = require('os');

const isDev = process.env.NODE_ENV === 'development' || process.argv.includes('--dev');

// Register custom scheme as privileged before app is ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

// Determine data directory (per-user AppData/BulletBook)
const userDataPath = app.getPath('userData');
const defaultBooksFilePath = path.join(userDataPath, 'books.json');
const settingsFilePath = path.join(userDataPath, 'settings.json');
const defaultAppDatabaseFilePath = path.join(userDataPath, 'app_database.json');
const profilesFilePath = path.join(userDataPath, 'profiles.json');
const seedBooksPath = path.join(__dirname, '../data/books.json');
const seedSettingsPath = path.join(__dirname, '../data/settings.json');
const seedAppDatabasePath = path.join(__dirname, '../data/app_database.json');

let mainWindow = null;

function sanitizeUsername(input) {
  if (!input || typeof input !== 'string') return '';
  return input.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
}

function getSystemUsername() {
  try {
    const user = os.userInfo().username;
    if (user) {
      return user.charAt(0).toUpperCase() + user.slice(1);
    }
  } catch {}
  const envUser = process.env.USERNAME || process.env.USER;
  if (envUser) {
    return envUser.charAt(0).toUpperCase() + envUser.slice(1);
  }
  return 'Reader';
}

function getProfilesRegistry() {
  if (fs.existsSync(profilesFilePath)) {
    try {
      const data = JSON.parse(fs.readFileSync(profilesFilePath, 'utf-8'));
      if (Array.isArray(data.profiles)) {
        return data;
      }
    } catch (e) {
      console.error('Error reading profiles.json:', e);
    }
  }

  // Automatic Migration of Existing App Data if it exists
  const existingDbPath = path.join(userDataPath, 'app_database.json');
  const existingSettingsPath = path.join(userDataPath, 'settings.json');
  let existingUser = null;
  let existingActiveBooks = null;

  if (fs.existsSync(existingDbPath)) {
    try {
      const db = JSON.parse(fs.readFileSync(existingDbPath, 'utf-8'));
      existingUser = db.user?.name;
      existingActiveBooks = db.settings?.activeBooksPath;
    } catch {}
  } else if (fs.existsSync(existingSettingsPath)) {
    try {
      const settings = JSON.parse(fs.readFileSync(existingSettingsPath, 'utf-8'));
      existingUser = settings.username;
      existingActiveBooks = settings.activeBooksPath;
    } catch {}
  }

  if (existingUser || fs.existsSync(existingDbPath)) {
    const rawName = existingUser || getSystemUsername();
    const cleanUsername = sanitizeUsername(rawName) || 'reader';
    const profileDbPath = path.join(userDataPath, `bulletbook_${cleanUsername}_app_database.json`);
    const profileBooksPath = path.join(userDataPath, `bulletbook_${cleanUsername}_book_data.json`);

    // Copy existing app_database.json if profileDbPath doesn't exist
    if (!fs.existsSync(profileDbPath) && fs.existsSync(existingDbPath)) {
      try {
        fs.copyFileSync(existingDbPath, profileDbPath);
      } catch {}
    }

    // Copy active books to profileBooksPath if not exists
    const sourceBooks = existingActiveBooks && fs.existsSync(existingActiveBooks)
      ? existingActiveBooks
      : (fs.existsSync(defaultBooksFilePath) ? defaultBooksFilePath : seedBooksPath);

    if (!fs.existsSync(profileBooksPath) && fs.existsSync(sourceBooks)) {
      try {
        fs.copyFileSync(sourceBooks, profileBooksPath);
      } catch {}
    }

    // Ensure activeBooksPath in the profile's app_database points to profileBooksPath
    try {
      if (fs.existsSync(profileDbPath)) {
        const pDb = JSON.parse(fs.readFileSync(profileDbPath, 'utf-8'));
        if (!pDb.settings) pDb.settings = {};
        pDb.settings.activeBooksPath = profileBooksPath;
        if (!pDb.user) pDb.user = {};
        pDb.user.name = rawName;
        fs.writeFileSync(profileDbPath, JSON.stringify(pDb, null, 2), 'utf-8');
      }
    } catch {}

    const initialRegistry = {
      activeProfileId: cleanUsername,
      profiles: [
        {
          id: cleanUsername,
          username: cleanUsername,
          displayName: rawName,
          photo: null,
          appDatabasePath: profileDbPath,
          bookDataPath: profileBooksPath,
          createdAt: new Date().toISOString(),
          lastActiveAt: new Date().toISOString(),
        }
      ],
    };

    try {
      fs.writeFileSync(profilesFilePath, JSON.stringify(initialRegistry, null, 2), 'utf-8');
    } catch {}

    return initialRegistry;
  }

  // Fresh install with no existing profiles
  const emptyRegistry = {
    activeProfileId: null,
    profiles: [],
  };
  try {
    fs.writeFileSync(profilesFilePath, JSON.stringify(emptyRegistry, null, 2), 'utf-8');
  } catch {}
  return emptyRegistry;
}

function saveProfilesRegistry(registry) {
  try {
    fs.writeFileSync(profilesFilePath, JSON.stringify(registry, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('Failed to save profiles registry:', err);
    return false;
  }
}

function getActiveProfile() {
  const registry = getProfilesRegistry();
  if (!registry.profiles || registry.profiles.length === 0) return null;
  const active = registry.profiles.find(p => p.id === registry.activeProfileId);
  return active || registry.profiles[0] || null;
}

function getActiveAppDatabasePath() {
  const profile = getActiveProfile();
  if (profile && profile.appDatabasePath) {
    return profile.appDatabasePath;
  }
  return defaultAppDatabaseFilePath;
}

function getActiveBooksFilePath() {
  const dbPath = getActiveAppDatabasePath();
  try {
    if (fs.existsSync(dbPath)) {
      const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
      if (db.settings?.activeBooksPath && typeof db.settings.activeBooksPath === 'string') {
        return db.settings.activeBooksPath;
      }
    }
  } catch {}
  const profile = getActiveProfile();
  if (profile && profile.bookDataPath) {
    return profile.bookDataPath;
  }
  return defaultBooksFilePath;
}

// Ensure seed and database files exist in user data if first launch
function ensureDataFiles() {
  if (!fs.existsSync(userDataPath)) {
    fs.mkdirSync(userDataPath, { recursive: true });
  }

  getProfilesRegistry();

  const activeDbPath = getActiveAppDatabasePath();
  if (!fs.existsSync(activeDbPath)) {
    const defaultDb = {
      version: 1,
      user: {
        name: getSystemUsername(),
        photo: null,
      },
      settings: {
        theme: 'indigo',
        backgroundTheme: 'indigo',
        pattern: 'texture',
        bgOpacity: 15,
        showBackground: true,
        showSpiceRating: true,
        showRomanceTropes: false,
        displayPages: true,
        displayFormat: true,
        useSeriesHeaders: true,
        displayEntryCompleteness: true,
        trackFinishedMonth: false,
        allowHalfStars: false,
        skipSplashScreen: false,
        activeBooksPath: getActiveBooksFilePath(),
      },
      files: {},
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(activeDbPath, JSON.stringify(defaultDb, null, 2), 'utf-8');
  }

  const activeBooks = getActiveBooksFilePath();
  if (!fs.existsSync(activeBooks)) {
    const activeDir = path.dirname(activeBooks);
    if (!fs.existsSync(activeDir)) {
      fs.mkdirSync(activeDir, { recursive: true });
    }
    if (fs.existsSync(seedBooksPath)) {
      fs.copyFileSync(seedBooksPath, activeBooks);
    } else {
      fs.writeFileSync(activeBooks, JSON.stringify([], null, 2), 'utf-8');
    }
  }
}

// Multi-Profile IPC Handlers
ipcMain.handle('profiles:list', async () => {
  try {
    const registry = getProfilesRegistry();
    const enrichedProfiles = registry.profiles.map(p => {
      let photo = p.photo || null;
      let bookCount = 0;
      try {
        if (fs.existsSync(p.appDatabasePath)) {
          const db = JSON.parse(fs.readFileSync(p.appDatabasePath, 'utf-8'));
          if (db.user?.photo) photo = db.user.photo;
          const bPath = db.settings?.activeBooksPath || p.bookDataPath;
          if (fs.existsSync(bPath)) {
            const bData = JSON.parse(fs.readFileSync(bPath, 'utf-8'));
            if (Array.isArray(bData)) bookCount = bData.length;
          }
        }
      } catch {}
      return {
        ...p,
        photo,
        bookCount,
      };
    });
    return {
      activeProfileId: registry.activeProfileId,
      profiles: enrichedProfiles,
    };
  } catch (err) {
    console.error('Failed to list profiles:', err);
    return { activeProfileId: null, profiles: [] };
  }
});

ipcMain.handle('profiles:create', async (_event, rawUsername) => {
  try {
    const cleanUsername = sanitizeUsername(rawUsername);
    if (!cleanUsername) {
      return { success: false, error: 'Username must contain at least one valid character (lowercase letters, numbers, hyphens).' };
    }
    if (cleanUsername.length > 20) {
      return { success: false, error: 'Username must be 20 characters or fewer.' };
    }
    const registry = getProfilesRegistry();
    if (registry.profiles.length >= 6) {
      return { success: false, error: 'Maximum limit of 6 profiles reached.' };
    }
    if (registry.profiles.some(p => p.username === cleanUsername)) {
      return { success: false, error: `A profile with username "${cleanUsername}" already exists.` };
    }

    const appDatabasePath = path.join(userDataPath, `bulletbook_${cleanUsername}_app_database.json`);
    const bookDataPath = path.join(userDataPath, `bulletbook_${cleanUsername}_book_data.json`);

    // Initialize book data file with empty array
    if (!fs.existsSync(bookDataPath)) {
      fs.writeFileSync(bookDataPath, JSON.stringify([], null, 2), 'utf-8');
    }

    // Initialize app database file
    const initialDb = {
      version: 1,
      user: {
        name: cleanUsername,
        photo: null,
      },
      settings: {
        theme: 'indigo',
        backgroundTheme: 'indigo',
        pattern: 'texture',
        bgOpacity: 15,
        showBackground: true,
        showSpiceRating: true,
        showRomanceTropes: false,
        displayPages: true,
        displayFormat: true,
        useSeriesHeaders: true,
        displayEntryCompleteness: true,
        trackFinishedMonth: false,
        allowHalfStars: false,
        skipSplashScreen: false,
        activeBooksPath: bookDataPath,
      },
      files: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(appDatabasePath, JSON.stringify(initialDb, null, 2), 'utf-8');

    const newProfile = {
      id: cleanUsername,
      username: cleanUsername,
      displayName: cleanUsername,
      photo: null,
      appDatabasePath,
      bookDataPath,
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
    };

    registry.profiles.push(newProfile);
    registry.activeProfileId = cleanUsername;
    saveProfilesRegistry(registry);

    updateAppWindowTitle();

    return { success: true, profile: newProfile };
  } catch (err) {
    console.error('Failed to create profile:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('profiles:select', async (_event, profileId) => {
  try {
    const registry = getProfilesRegistry();
    const profile = registry.profiles.find(p => p.id === profileId || p.username === profileId);
    if (!profile) {
      return { success: false, error: 'Profile not found.' };
    }
    registry.activeProfileId = profile.id;
    profile.lastActiveAt = new Date().toISOString();
    saveProfilesRegistry(registry);

    updateAppWindowTitle();

    let settings = {};
    try {
      if (fs.existsSync(profile.appDatabasePath)) {
        const db = JSON.parse(fs.readFileSync(profile.appDatabasePath, 'utf-8'));
        settings = {
          ...db.settings,
          username: db.user?.name || profile.username,
          profilePhoto: db.user?.photo || null,
          appDatabasePath: profile.appDatabasePath,
        };
      }
    } catch {}

    let books = [];
    try {
      const booksPath = settings.activeBooksPath || profile.bookDataPath;
      if (fs.existsSync(booksPath)) {
        books = JSON.parse(fs.readFileSync(booksPath, 'utf-8'));
      }
    } catch {}

    return {
      success: true,
      profile,
      settings,
      books,
    };
  } catch (err) {
    console.error('Failed to select profile:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('profiles:delete', async (_event, profileId) => {
  try {
    const registry = getProfilesRegistry();
    const index = registry.profiles.findIndex(p => p.id === profileId);
    if (index === -1) {
      return { success: false, error: 'Profile not found.' };
    }
    registry.profiles.splice(index, 1);
    if (registry.activeProfileId === profileId) {
      registry.activeProfileId = registry.profiles[0]?.id || null;
    }
    saveProfilesRegistry(registry);
    return { success: true };
  } catch (err) {
    console.error('Failed to delete profile:', err);
    return { success: false, error: err.message };
  }
});

// IPC Handlers for Local JSON Book Storage
ipcMain.handle('books:load', async () => {
  try {
    ensureDataFiles();
    const filePath = getActiveBooksFilePath();
    updateAppWindowTitle(filePath);
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Failed to read books JSON:', err);
    return [];
  }
});

ipcMain.handle('books:save', async (_event, books) => {
  try {
    ensureDataFiles();
    const filePath = getActiveBooksFilePath();
    fs.writeFileSync(filePath, JSON.stringify(books, null, 2), 'utf-8');
    return { success: true };
  } catch (err) {
    console.error('Failed to write books JSON:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('books:switchFile', async () => {
  try {
    ensureDataFiles();
    const currentPath = getActiveBooksFilePath();
    const win = BrowserWindow.getFocusedWindow() || mainWindow;
    const dialogOptions = {
      title: 'Switch or Open Library File',
      defaultPath: path.dirname(currentPath),
      filters: [
        { name: 'JSON Files', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] },
      ],
      properties: ['openFile', 'promptToCreate'],
    };

    const result = win && !win.isDestroyed()
      ? await dialog.showOpenDialog(win, dialogOptions)
      : await dialog.showOpenDialog(dialogOptions);

    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true };
    }

    const selectedPath = result.filePaths[0];

    // Create file if it doesn't exist
    if (!fs.existsSync(selectedPath)) {
      fs.writeFileSync(selectedPath, JSON.stringify([], null, 2), 'utf-8');
    }

    const activeDbPath = getActiveAppDatabasePath();
    try {
      let db = {};
      if (fs.existsSync(activeDbPath)) {
        db = JSON.parse(fs.readFileSync(activeDbPath, 'utf-8'));
      }
      if (!db.settings) db.settings = {};
      db.settings.activeBooksPath = selectedPath;
      db.updatedAt = new Date().toISOString();
      fs.writeFileSync(activeDbPath, JSON.stringify(db, null, 2), 'utf-8');
    } catch {}

    const registry = getProfilesRegistry();
    const profile = registry.profiles.find(p => p.id === registry.activeProfileId);
    if (profile) {
      profile.bookDataPath = selectedPath;
      saveProfilesRegistry(registry);
    }

    let books = [];
    try {
      books = JSON.parse(fs.readFileSync(selectedPath, 'utf-8'));
    } catch {}

    updateAppWindowTitle(selectedPath);

    return {
      success: true,
      filePath: selectedPath,
      books,
    };
  } catch (err) {
    console.error('Failed to switch library file:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('settings:load', async () => {
  try {
    ensureDataFiles();
    const activeDbPath = getActiveAppDatabasePath();
    let db = {};
    if (fs.existsSync(activeDbPath)) {
      db = JSON.parse(fs.readFileSync(activeDbPath, 'utf-8'));
    }
    const settings = db.settings || {};
    const user = db.user || {};
    const activeProfile = getActiveProfile();
    return {
      ...settings,
      username: user.name || activeProfile?.username || getSystemUsername(),
      profilePhoto: user.photo || activeProfile?.photo || null,
      appDatabasePath: activeDbPath,
      activeProfileId: activeProfile?.id || null,
    };
  } catch (err) {
    console.error('Failed to read settings from active app database:', err);
    return { username: getSystemUsername(), profilePhoto: null, appDatabasePath: getActiveAppDatabasePath() };
  }
});

ipcMain.handle('settings:save', async (_event, newSettings) => {
  try {
    ensureDataFiles();
    const activeDbPath = getActiveAppDatabasePath();
    let db = { version: 1, user: {}, settings: {}, files: {} };
    if (fs.existsSync(activeDbPath)) {
      try {
        db = JSON.parse(fs.readFileSync(activeDbPath, 'utf-8'));
      } catch {}
    }
    if (!db.user) db.user = {};
    if (!db.settings) db.settings = {};
    if (!db.files) db.files = {};

    if (newSettings.username !== undefined) {
      db.user.name = newSettings.username;
    }
    if (newSettings.profilePhoto !== undefined) {
      db.user.photo = newSettings.profilePhoto;
    }

    db.settings = {
      ...db.settings,
      ...newSettings,
    };
    delete db.settings.profilePhoto;
    db.updatedAt = new Date().toISOString();

    fs.writeFileSync(activeDbPath, JSON.stringify(db, null, 2), 'utf-8');

    const registry = getProfilesRegistry();
    const profile = registry.profiles.find(p => p.id === registry.activeProfileId);
    if (profile) {
      if (newSettings.profilePhoto !== undefined) profile.photo = newSettings.profilePhoto;
      if (newSettings.username !== undefined) profile.displayName = newSettings.username;
      saveProfilesRegistry(registry);
    }

    return { success: true };
  } catch (err) {
    console.error('Failed to write settings:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('database:load', async () => {
  try {
    ensureDataFiles();
    const activeDbPath = getActiveAppDatabasePath();
    const data = fs.readFileSync(activeDbPath, 'utf-8');
    const parsed = JSON.parse(data);
    parsed.path = activeDbPath;
    return parsed;
  } catch (err) {
    console.error('Failed to load app database:', err);
    return null;
  }
});

ipcMain.handle('database:save', async (_event, dbData) => {
  try {
    ensureDataFiles();
    const activeDbPath = getActiveAppDatabasePath();
    dbData.updatedAt = new Date().toISOString();
    fs.writeFileSync(activeDbPath, JSON.stringify(dbData, null, 2), 'utf-8');
    return { success: true };
  } catch (err) {
    console.error('Failed to save app database:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('app:getAppDatabasePath', async () => {
  ensureDataFiles();
  return getActiveAppDatabasePath();
});

ipcMain.handle('app:openDatabaseFolder', async () => {
  ensureDataFiles();
  const activeDbPath = getActiveAppDatabasePath();
  if (fs.existsSync(activeDbPath)) {
    shell.showItemInFolder(activeDbPath);
  } else {
    shell.openPath(userDataPath);
  }
  return true;
});

ipcMain.handle('app:getDataPath', async () => {
  ensureDataFiles();
  return getActiveBooksFilePath();
});

ipcMain.handle('app:getSystemUser', async () => {
  return { username: getSystemUsername() };
});

ipcMain.handle('app:openDataFolder', async () => {
  ensureDataFiles();
  const filePath = getActiveBooksFilePath();
  if (fs.existsSync(filePath)) {
    shell.showItemInFolder(filePath);
  } else {
    shell.openPath(path.dirname(filePath));
  }
  return true;
});

ipcMain.handle('app:importBooks', async () => {
  const win = BrowserWindow.getFocusedWindow() || mainWindow;
  const dialogOptions = {
    title: 'Import Books JSON',
    filters: [{ name: 'JSON Files', extensions: ['json'] }],
    properties: ['openFile'],
  };
  const result = win && !win.isDestroyed()
    ? await dialog.showOpenDialog(win, dialogOptions)
    : await dialog.showOpenDialog(dialogOptions);

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  const selectedPath = result.filePaths[0];
  const fileContent = fs.readFileSync(selectedPath, 'utf-8');
  return JSON.parse(fileContent);
});

ipcMain.handle('app:exportBooks', async (_event, data) => {
  const win = BrowserWindow.getFocusedWindow() || mainWindow;
  const dialogOptions = {
    title: 'Export Books JSON',
    defaultPath: 'books.json',
    filters: [{ name: 'JSON Files', extensions: ['json'] }],
  };
  const result = win && !win.isDestroyed()
    ? await dialog.showSaveDialog(win, dialogOptions)
    : await dialog.showSaveDialog(dialogOptions);

  if (result.canceled || !result.filePath) {
    return { success: false, canceled: true };
  }

  fs.writeFileSync(result.filePath, JSON.stringify(data, null, 2), 'utf-8');
  return { success: true, filePath: result.filePath };
});

function updateAppWindowTitle(customPath) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    const profile = getActiveProfile();
    const activeFile = customPath || getActiveBooksFilePath();
    const fileName = path.basename(activeFile);
    const userPart = profile?.username ? `${profile.username} — ` : '';
    mainWindow.setTitle(`BulletBook — ${userPart}${fileName}`);
  } catch {}
}

function createMainWindow() {
  const iconPath = process.platform === 'win32'
    ? path.join(__dirname, '../public/icon.ico')
    : path.join(__dirname, '../public/icon.png');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'BulletBook',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  });

  updateAppWindowTitle();

  const devUrl = process.env.ELECTRON_START_URL || 'http://localhost:9002';

  if (isDev) {
    mainWindow.loadURL(devUrl);
    if (process.argv.includes('--devtools')) {
      mainWindow.webContents.openDevTools();
    }
  } else {
    mainWindow.loadURL('app://bulletbook/index.html');
  }

  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    if (targetUrl.startsWith('http:') || targetUrl.startsWith('https:')) {
      shell.openExternal(targetUrl);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  return mainWindow;
}

app.whenReady().then(() => {
  ensureDataFiles();

  // MIME type registry for production static export
  const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.txt': 'text/plain; charset=utf-8',
  };

  // Setup custom protocol for production static export
  protocol.handle('app', async (request) => {
    try {
      const parsedUrl = new URL(request.url);
      const outDir = path.join(__dirname, '../out');
      let pathname = decodeURIComponent(parsedUrl.pathname);
      if (pathname.startsWith('/')) {
        pathname = pathname.slice(1);
      }

      const isRscRequest =
        request.headers.get('RSC') === '1' || parsedUrl.searchParams.has('_rsc');
      const defaultDoc = isRscRequest ? 'index.txt' : 'index.html';

      let targetPath = null;

      if (!pathname || pathname === '/') {
        targetPath = path.join(outDir, defaultDoc);
      } else {
        // Strip trailing slash for consistent lookup
        const cleanPathname = pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
        let directPath = path.join(outDir, cleanPathname);

        if (fs.existsSync(directPath) && fs.statSync(directPath).isFile()) {
          targetPath = directPath;
        } else if (fs.existsSync(directPath) && fs.statSync(directPath).isDirectory()) {
          const indexPath = path.join(directPath, defaultDoc);
          if (fs.existsSync(indexPath)) {
            targetPath = indexPath;
          } else {
            const fallbackHtml = path.join(directPath, 'index.html');
            if (fs.existsSync(fallbackHtml)) targetPath = fallbackHtml;
          }
        } else if (cleanPathname.endsWith('.txt')) {
          const base = cleanPathname.slice(0, -4);
          const nestedTxt = path.join(outDir, base, 'index.txt');
          if (fs.existsSync(nestedTxt)) targetPath = nestedTxt;
        } else {
          const extPath = isRscRequest ? `${directPath}.txt` : `${directPath}.html`;
          if (fs.existsSync(extPath)) {
            targetPath = extPath;
          } else {
            const nestedDoc = path.join(directPath, defaultDoc);
            if (fs.existsSync(nestedDoc)) targetPath = nestedDoc;
          }
        }
      }

      if (!targetPath || !fs.existsSync(targetPath)) {
        return new Response('Not Found', {
          status: 404,
          statusText: 'Not Found',
          headers: { 'Content-Type': 'text/plain' },
        });
      }

      const ext = path.extname(targetPath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const fileBuffer = fs.readFileSync(targetPath);

      return new Response(fileBuffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Access-Control-Allow-Origin': '*',
        },
      });
    } catch (err) {
      console.error('Error serving app protocol request:', err);
      return new Response('Internal Server Error', {
        status: 500,
        headers: { 'Content-Type': 'text/plain' },
      });
    }
  });

  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
