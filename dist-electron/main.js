import { app, BrowserWindow, ipcMain } from "electron";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const require$1 = createRequire(import.meta.url);
const pty = require$1("node-pty");
const __dirname$1 = path.dirname(fileURLToPath(import.meta.url));
process.env.APP_ROOT = path.join(__dirname$1, "..");
const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
const MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
const RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, "public") : RENDERER_DIST;
let win;
let terminalProcess = null;
function stopTerminal() {
  if (terminalProcess) {
    terminalProcess.kill();
  }
  terminalProcess = null;
}
function startTerminal() {
  if (terminalProcess) {
    return;
  }
  terminalProcess = pty.spawn("powershell.exe", [], {
    cwd: app.getPath("home"),
    env: process.env,
    cols: 120,
    rows: 30
  });
  terminalProcess.onData((data) => {
    win == null ? void 0 : win.webContents.send("terminal:data", data);
  });
  terminalProcess.onExit(() => {
    win == null ? void 0 : win.webContents.send("terminal:exit");
    terminalProcess = null;
  });
}
async function runPython(code, fileName) {
  startTerminal();
  const baseName = (fileName || "untitled.py").replace(/[^a-zA-Z0-9._-]/g, "_");
  const pythonFileName = baseName.endsWith(".py") ? baseName : `${baseName}.py`;
  const tempFilePath = path.join(os.tmpdir(), `ride-run-${Date.now()}-${pythonFileName}`);
  await writeFile(tempFilePath, code, "utf8");
  win == null ? void 0 : win.webContents.send("terminal:data", `\r
[Running ${pythonFileName}]\r
`);
  terminalProcess == null ? void 0 : terminalProcess.write(`python "${tempFilePath}"\r`);
}
function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, "electron-vite.svg"),
    webPreferences: {
      preload: path.join(__dirname$1, "preload.mjs")
    }
  });
  win.webContents.on("did-finish-load", () => {
    win == null ? void 0 : win.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
  });
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(RENDERER_DIST, "index.html"));
  }
}
app.on("window-all-closed", () => {
  stopTerminal();
  if (process.platform !== "darwin") {
    app.quit();
    win = null;
  }
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
app.whenReady().then(() => {
  ipcMain.on("terminal:start", () => {
    startTerminal();
  });
  ipcMain.on("terminal:input", (_event, data) => {
    if (!terminalProcess) {
      startTerminal();
    }
    terminalProcess == null ? void 0 : terminalProcess.write(data);
  });
  ipcMain.on("terminal:stop", () => {
    stopTerminal();
  });
  ipcMain.handle("terminal:run-python", async (_event, code, fileName) => {
    await runPython(code, fileName);
  });
  createWindow();
});
export {
  MAIN_DIST,
  RENDERER_DIST,
  VITE_DEV_SERVER_URL
};
