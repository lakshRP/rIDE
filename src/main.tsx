import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

declare global {
  interface Window {
    showOpenFilePicker(options?: OpenFilePickerOptions): Promise<FileSystemFileHandle[]>;
  }
}

interface OpenFilePickerOptions {
  types?: Array<{
    description: string;
    accept: Record<string, string[]>;
  }>;
}




// Example usage in a React component

async function showOpenFilePicker(dirType: string) {
  try {
    const [fileHandle] = await window.showOpenFilePicker({
      types: [
        {
          description: 'Documents',
          accept: { 'text/*': ['.txt', '.pdf', '.doc', '.docx'] }
        }
      ]
    });
    return fileHandle;
  } catch (error) {
    console.error('File picker cancelled or failed:', error);
    return null;
  }
}

export function ClickEvent(name: string) {
  if (name == "File Open"){
    showOpenFilePicker("documents").then((fileHandle) => {
    console.log(fileHandle);
  });
  }
}


ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// Use contextBridge
window.ipcRenderer.on('main-process-message', (_event, message) => {
  console.log(message)
})


