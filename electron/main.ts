import { app, BrowserWindow, ipcMain } from 'electron'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const require = createRequire(import.meta.url)
const pty = require('node-pty') as typeof import('node-pty')
const __dirname = path.dirname(fileURLToPath(import.meta.url))

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, '..')

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null
let terminalProcess: import('node-pty').IPty | null = null

function stopTerminal() {
  if (terminalProcess) {
    terminalProcess.kill()
  }
  terminalProcess = null
}

function startTerminal() {
  if (terminalProcess) {
    return
  }

  terminalProcess = pty.spawn('powershell.exe', [], {
    cwd: app.getPath('home'),
    env: process.env,
    cols: 120,
    rows: 30,
  })

  terminalProcess.onData((data) => {
    win?.webContents.send('terminal:data', data)
  })

  terminalProcess.onExit(() => {
    win?.webContents.send('terminal:exit')
    terminalProcess = null
  })
}

async function runPython(code: string, fileName?: string) {
  startTerminal()

  const baseName = (fileName || 'untitled.py').replace(/[^a-zA-Z0-9._-]/g, '_')
  const pythonFileName = baseName.endsWith('.py') ? baseName : `${baseName}.py`
  const tempFilePath = path.join(os.tmpdir(), `ride-run-${Date.now()}-${pythonFileName}`)

  await writeFile(tempFilePath, code, 'utf8')

  win?.webContents.send('terminal:data', `\r\n[Running ${pythonFileName}]\r\n`)
  terminalProcess?.write(`python "${tempFilePath}"\r`)
}

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  })

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  stopTerminal()
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(() => {
  ipcMain.on('terminal:start', () => {
    startTerminal()
  })

  ipcMain.on('terminal:input', (_event, data: string) => {
    if (!terminalProcess) {
      startTerminal()
    }

    terminalProcess?.write(data)
  })

  ipcMain.on('terminal:stop', () => {
    stopTerminal()
  })

  ipcMain.handle('terminal:run-python', async (_event, code: string, fileName?: string) => {
    await runPython(code, fileName)
  })

  createWindow()
})
