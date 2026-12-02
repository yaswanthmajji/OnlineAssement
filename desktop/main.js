const { app, BrowserWindow, Menu, ipcMain, Notification, shell, dialog } = require("electron");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");
const fs = require("fs");

let mainWindow = null;
let backendProcess = null;

const BACKEND_PORT = 5000;
const FRONTEND_DEV_PORT = 5173;

/**
 * Check if an HTTP service is responding on a given port
 */
function checkPortAvailable(port, timeoutMs = 1500) {
  return new Promise((resolve) => {
    const req = http.get({
      hostname: "localhost",
      port: port,
      path: "/",
      timeout: timeoutMs,
    }, (res) => {
      resolve(true);
    });
    req.on("error", () => {
      // Fallback try 127.0.0.1
      const req2 = http.get(`http://127.0.0.1:${port}/`, (res2) => resolve(true));
      req2.on("error", () => resolve(false));
      req2.setTimeout(timeoutMs, () => {
        req2.destroy();
        resolve(false);
      });
    });
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
  });
}

/**
 * Start backend server if it is not already running
 */
async function ensureBackendRunning() {
  const isRunning = await checkPortAvailable(BACKEND_PORT, 1000);
  if (isRunning) {
    console.log(`[Desktop] Backend already running on port ${BACKEND_PORT}`);
    return;
  }

  console.log(`[Desktop] Starting managed backend server process...`);
  const backendEntry = path.join(__dirname, "..", "backend", "server.js");
  const spawnBin = app.isPackaged ? process.execPath : "node";
  const spawnEnv = app.isPackaged
    ? { ...process.env, ELECTRON_RUN_AS_NODE: "1", PORT: BACKEND_PORT.toString() }
    : { ...process.env, PORT: BACKEND_PORT.toString() };

  backendProcess = spawn(spawnBin, [backendEntry], {
    cwd: path.join(__dirname, "..", "backend"),
    env: spawnEnv,
    stdio: "inherit",
  });

  backendProcess.on("error", (err) => {
    console.error("[Desktop] Failed to start backend:", err);
  });

  // Wait up to 5 seconds for backend to become ready
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 250));
    const ready = await checkPortAvailable(BACKEND_PORT, 500);
    if (ready) {
      console.log(`[Desktop] Managed backend is now active on port ${BACKEND_PORT}`);
      break;
    }
  }
}

/**
 * Determine the URL to load in the Electron window
 */
async function resolveAppUrl() {
  const isDevRunning = await checkPortAvailable(FRONTEND_DEV_PORT, 600);
  if (isDevRunning) {
    console.log(`[Desktop] Connecting to live Vite development server at http://localhost:${FRONTEND_DEV_PORT}`);
    return `http://localhost:${FRONTEND_DEV_PORT}`;
  }

  console.log(`[Desktop] Connecting to production backend SPA server at http://localhost:${BACKEND_PORT}`);
  return `http://localhost:${BACKEND_PORT}`;
}

/**
 * Build the native application menu
 */
function createApplicationMenu() {
  const template = [
    {
      label: "ProctorGuard",
      submenu: [
        {
          label: "About ProctorGuard",
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: "info",
              title: "About ProctorGuard Desktop",
              message: "ProctorGuard - Secure Assessment & Interview Platform",
              detail: "Version: 1.0.0 (Desktop Edition)\nTechnology: React 19 + Electron 45 + Node.js Express + PostgreSQL + C# Lockdown Client\nInstitutes: Lendi Institute of Engineering and Technology\nTeam Roll Numbers: 24KD1A05L4, 24KD1A05P7, 24KD1A05Q6, 24KD1A05Q4, 24KD1A05P4",
              buttons: ["OK"],
            });
          },
        },
        { type: "separator" },
        {
          label: "Launch Windows Lockdown Client",
          accelerator: "CmdOrCtrl+Shift+L",
          click: () => {
            launchLockdownClient();
          },
        },
        { type: "separator" },
        { role: "quit", label: "Exit Desktop Application" },
      ],
    },
    {
      label: "Navigation",
      submenu: [
        {
          label: "Portal Home",
          accelerator: "CmdOrCtrl+H",
          click: async () => {
            const url = await resolveAppUrl();
            mainWindow.loadURL(url);
          },
        },
        {
          label: "Candidate Dashboard",
          accelerator: "CmdOrCtrl+1",
          click: async () => {
            const url = await resolveAppUrl();
            mainWindow.loadURL(`${url}/candidate`);
          },
        },
        {
          label: "Admin Overview",
          accelerator: "CmdOrCtrl+2",
          click: async () => {
            const url = await resolveAppUrl();
            mainWindow.loadURL(`${url}/admin`);
          },
        },
        {
          label: "Interviewer Portal",
          accelerator: "CmdOrCtrl+3",
          click: async () => {
            const url = await resolveAppUrl();
            mainWindow.loadURL(`${url}/interviewer`);
          },
        },
        { type: "separator" },
        { role: "reload", label: "Refresh Page" },
        { role: "forceReload", label: "Hard Reload" },
      ],
    },
    {
      label: "View",
      submenu: [
        { role: "togglefullscreen", label: "Toggle Full Screen (Kiosk Mode)" },
        { type: "separator" },
        { role: "resetZoom", label: "Actual Size" },
        { role: "zoomIn", label: "Zoom In" },
        { role: "zoomOut", label: "Zoom Out" },
        { type: "separator" },
        { role: "toggleDevTools", label: "Toggle Developer Tools" },
      ],
    },
    {
      label: "Help",
      submenu: [
        {
          label: "Project Presentation Slides",
          click: () => {
            const presPath = path.join(__dirname, "..", "presentation.html");
            if (fs.existsSync(presPath)) {
              shell.openPath(presPath);
            }
          },
        },
        {
          label: "Project Report (.docx)",
          click: () => {
            const docxPath = path.join(__dirname, "..", "ProctorGuard_Project_Report.docx");
            if (fs.existsSync(docxPath)) {
              shell.openPath(docxPath);
            }
          },
        },
        {
          label: "System Health Diagnostics",
          click: async () => {
            const bReady = await checkPortAvailable(BACKEND_PORT, 800);
            const fReady = await checkPortAvailable(FRONTEND_DEV_PORT, 800);
            dialog.showMessageBox(mainWindow, {
              type: "info",
              title: "System Diagnostics",
              message: "ProctorGuard Desktop Runtime Diagnostics",
              detail: `Backend API (Port 5000): ${bReady ? "ACTIVE (Healthy)" : "OFFLINE"}\nFrontend Dev Server (Port 5173): ${fReady ? "ACTIVE (Live Hot-Reload)" : "OFFLINE (Using Built SPA)"}\nOS Platform: ${process.platform} (${process.arch})\nElectron Version: ${process.versions.electron}\nNode Version: ${process.versions.node}`,
              buttons: ["OK"],
            });
          },
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

/**
 * Launch Windows Lockdown Client directly
 */
function launchLockdownClient(token = "DESKTOP_DIRECT_LAUNCH", serverUrl = "http://localhost:5000") {
  const exePath = path.join(__dirname, "..", "candidate_client", "LockdownClient", "LockdownClient.exe");
  if (!fs.existsSync(exePath)) {
    dialog.showErrorBox(
      "Lockdown Client Not Found",
      `The Windows Lockdown Client executable was not found at:\n${exePath}\nPlease compile LockdownApp.cs using csc.exe.`
    );
    return false;
  }

  try {
    const proc = spawn(exePath, [token, serverUrl], {
      detached: true,
      stdio: "ignore",
    });
    proc.unref();

    if (Notification.isSupported()) {
      new Notification({
        title: "ProctorGuard Lockdown Client",
        body: "Windows Exam Lockdown Client has been launched in full-screen kiosk mode.",
      }).show();
    }
    return true;
  } catch (err) {
    console.error("[Desktop] Error launching LockdownClient:", err);
    dialog.showErrorBox("Failed to Launch Lockdown Client", err.message);
    return false;
  }
}

/**
 * Create the main desktop application window
 */
async function createWindow() {
  const iconPath = path.join(__dirname, "icon.png");

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 720,
    title: "ProctorGuard - Secure Online Assessment & Interview Platform",
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    show: false,
    backgroundColor: "#f8fafc",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  createApplicationMenu();

  // Inject custom header on all web requests so backend identifies desktop application
  mainWindow.webContents.session.webRequest.onBeforeSendHeaders((details, callback) => {
    details.requestHeaders["X-Desktop-Client"] = "true";
    callback({ cancel: false, requestHeaders: details.requestHeaders });
  });

  // Load URL
  const appUrl = await resolveAppUrl();
  mainWindow.loadURL(appUrl);

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
    mainWindow.focus();
  });

  // Ensure window remains visible after page refresh / navigation
  mainWindow.webContents.on("did-finish-load", () => {
    if (mainWindow && !mainWindow.isVisible()) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

// IPC Handlers
ipcMain.handle("launch-lockdown", async (event, { token, serverUrl }) => {
  return launchLockdownClient(token, serverUrl);
});

ipcMain.on("window-minimize", () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on("window-maximize", () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.on("window-close", () => {
  if (mainWindow) mainWindow.close();
});

ipcMain.handle("window-is-fullscreen", () => {
  return mainWindow ? mainWindow.isFullScreen() : false;
});

ipcMain.handle("window-toggle-fullscreen", () => {
  if (mainWindow) {
    const nextState = !mainWindow.isFullScreen();
    mainWindow.setFullScreen(nextState);
    return nextState;
  }
  return false;
});

ipcMain.on("system-notify", (event, { title, body }) => {
  if (Notification.isSupported()) {
    new Notification({ title, body }).show();
  }
});

ipcMain.on("open-external", (event, url) => {
  if (url && (url.startsWith("http://") || url.startsWith("https://"))) {
    shell.openExternal(url);
  }
});

// App lifecycle
app.whenReady().then(async () => {
  await ensureBackendRunning();
  await createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("will-quit", () => {
  if (backendProcess) {
    console.log("[Desktop] Terminating managed backend process on app exit...");
    try {
      backendProcess.kill();
    } catch (e) {
      // ignored
    }
  }
});
