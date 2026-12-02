const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktopAPI", {
  isDesktop: true,
  platform: process.platform,
  version: "1.0.0",

  // Window Controls
  minimize: () => ipcRenderer.send("window-minimize"),
  maximize: () => ipcRenderer.send("window-maximize"),
  close: () => ipcRenderer.send("window-close"),
  toggleFullScreen: () => ipcRenderer.invoke("window-toggle-fullscreen"),
  isFullScreen: () => ipcRenderer.invoke("window-is-fullscreen"),

  // Native Windows Lockdown Client Spawner
  launchLockdown: (token, serverUrl) =>
    ipcRenderer.invoke("launch-lockdown", { token, serverUrl }),

  // System Notification
  notify: (title, body) =>
    ipcRenderer.send("system-notify", { title, body }),

  // Open external links
  openExternal: (url) =>
    ipcRenderer.send("open-external", url),
});
