const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.resolve(__dirname);
const ELECTRON_DIST = path.join(ROOT_DIR, "node_modules", "electron", "dist");
const RELEASE_DIR = path.join(ROOT_DIR, "release", "ProctorGuard-win32-x64");
const APP_DIR = path.join(RELEASE_DIR, "resources", "app");

console.log("==================================================");
console.log("  Building ProctorGuard Standalone Desktop (.exe)");
console.log("==================================================");

// 1. Ensure Release Directory exists
if (!fs.existsSync(RELEASE_DIR)) {
  fs.mkdirSync(RELEASE_DIR, { recursive: true });
}

// Helper: recursive copy
function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const item of fs.readdirSync(src)) {
      copyRecursive(path.join(src, item), path.join(dest, item));
    }
  } else {
    fs.copyFileSync(src, dest);
  }
}

// 2. Copy Electron distribution files if not already present
console.log("[2/5] Ensuring Electron Windows runtime...");
const targetExe = path.join(RELEASE_DIR, "ProctorGuard.exe");
if (!fs.existsSync(targetExe)) {
  copyRecursive(ELECTRON_DIST, RELEASE_DIR);
  const oldExe = path.join(RELEASE_DIR, "electron.exe");
  if (fs.existsSync(oldExe)) {
    fs.renameSync(oldExe, targetExe);
  }
}

// 3. Remove default_app.asar if present
const defaultAsar = path.join(RELEASE_DIR, "resources", "default_app.asar");
if (fs.existsSync(defaultAsar)) {
  fs.unlinkSync(defaultAsar);
}

// 4. Update resources/app
console.log("[3/5] Updating application source and pre-compiled assets...");
if (fs.existsSync(APP_DIR)) {
  fs.rmSync(APP_DIR, { recursive: true, force: true });
}
fs.mkdirSync(APP_DIR, { recursive: true });

// Copy package.json
fs.copyFileSync(path.join(ROOT_DIR, "package.json"), path.join(APP_DIR, "package.json"));

// Copy desktop folder
copyRecursive(path.join(ROOT_DIR, "desktop"), path.join(APP_DIR, "desktop"));

// Copy backend folder (excluding root node_modules if any, but keeping backend/node_modules)
copyRecursive(path.join(ROOT_DIR, "backend"), path.join(APP_DIR, "backend"));

// Copy frontend/dist
const frontendDist = path.join(ROOT_DIR, "frontend", "dist");
if (fs.existsSync(frontendDist)) {
  copyRecursive(frontendDist, path.join(APP_DIR, "frontend", "dist"));
}

// Copy candidate_client (for local LockdownClient.exe)
copyRecursive(path.join(ROOT_DIR, "candidate_client"), path.join(APP_DIR, "candidate_client"));

console.log("[5/5] Finalizing standalone executable...");
console.log("==================================================");
console.log("SUCCESS! Standalone Desktop Executable Created at:");
console.log(`  ${targetExe}`);
console.log("==================================================");
