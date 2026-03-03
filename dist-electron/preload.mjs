"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("ipcRenderer", {
  on(...args) {
    const [channel, listener] = args;
    return electron.ipcRenderer.on(channel, (event, ...args2) => listener(event, ...args2));
  },
  off(...args) {
    const [channel, ...omit] = args;
    return electron.ipcRenderer.off(channel, ...omit);
  },
  send(...args) {
    const [channel, ...omit] = args;
    return electron.ipcRenderer.send(channel, ...omit);
  },
  invoke(...args) {
    const [channel, ...omit] = args;
    return electron.ipcRenderer.invoke(channel, ...omit);
  }
  // You can expose other APTs you need here.
  // ...
});
electron.contextBridge.exposeInMainWorld("terminal", {
  start() {
    electron.ipcRenderer.send("terminal:start");
  },
  write(data) {
    electron.ipcRenderer.send("terminal:input", data);
  },
  stop() {
    electron.ipcRenderer.send("terminal:stop");
  },
  runPython(code, fileName) {
    return electron.ipcRenderer.invoke("terminal:run-python", code, fileName);
  },
  onData(listener) {
    const wrappedListener = (_event, data) => {
      listener(data);
    };
    electron.ipcRenderer.on("terminal:data", wrappedListener);
    return () => {
      electron.ipcRenderer.off("terminal:data", wrappedListener);
    };
  },
  onExit(listener) {
    const wrappedListener = (_event) => {
      listener();
    };
    electron.ipcRenderer.on("terminal:exit", wrappedListener);
    return () => {
      electron.ipcRenderer.off("terminal:exit", wrappedListener);
    };
  }
});
