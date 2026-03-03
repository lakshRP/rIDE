/// <reference types="vite/client" />

interface Window {
  terminal: {
    start: () => void
    write: (data: string) => void
    stop: () => void
    runPython: (code: string, fileName?: string) => Promise<void>
    onData: (listener: (data: string) => void) => () => void
    onExit: (listener: () => void) => () => void
  }
}
