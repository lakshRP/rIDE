import { ipcRenderer, contextBridge } from 'electron'

// --------- Expose some API to the Renderer process ---------
contextBridge.exposeInMainWorld('ipcRenderer', {
  on(...args: Parameters<typeof ipcRenderer.on>) {
    const [channel, listener] = args
    return ipcRenderer.on(channel, (event, ...args) => listener(event, ...args))
  },
  off(...args: Parameters<typeof ipcRenderer.off>) {
    const [channel, ...omit] = args
    return ipcRenderer.off(channel, ...omit)
  },
  send(...args: Parameters<typeof ipcRenderer.send>) {
    const [channel, ...omit] = args
    return ipcRenderer.send(channel, ...omit)
  },
  invoke(...args: Parameters<typeof ipcRenderer.invoke>) {
    const [channel, ...omit] = args
    return ipcRenderer.invoke(channel, ...omit)
  },

  // You can expose other APTs you need here.
  // ...
})

contextBridge.exposeInMainWorld('terminal', {
  start() {
    ipcRenderer.send('terminal:start')
  },
  write(data: string) {
    ipcRenderer.send('terminal:input', data)
  },
  stop() {
    ipcRenderer.send('terminal:stop')
  },
  runPython(code: string, fileName?: string) {
    return ipcRenderer.invoke('terminal:run-python', code, fileName)
  },
  onData(listener: (data: string) => void) {
    const wrappedListener = (_event: Electron.IpcRendererEvent, data: string) => {
      listener(data)
    }
    ipcRenderer.on('terminal:data', wrappedListener)
    return () => {
      ipcRenderer.off('terminal:data', wrappedListener)
    }
  },
  onExit(listener: () => void) {
    const wrappedListener = (_event: Electron.IpcRendererEvent) => {
      listener()
    }
    ipcRenderer.on('terminal:exit', wrappedListener)
    return () => {
      ipcRenderer.off('terminal:exit', wrappedListener)
    }
  },
})
