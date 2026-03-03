import { useEffect, useRef } from "react";
import Editor from "@monaco-editor/react";
import { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import { GetCurrentFileName, OpenFile, SaveCurrentFile } from "./FileManager";

export default function App() {
  const terminalRef = useRef<HTMLDivElement | null>(null);

  async function RunCurrentPython() {
    const editor = window.monaco?.editor.getEditors()[0];
    if (!editor) {
      return;
    }

    const code = editor.getValue();
    const fileName = GetCurrentFileName() || "untitled.py";
    await window.terminal.runPython(code, fileName);
  }

  useEffect(() => {
    if (!terminalRef.current) {
      return;
    }

    const term = new Terminal({
      convertEol: true,
      cursorBlink: true,
    });
    term.open(terminalRef.current);
    term.writeln("Connecting to PowerShell...");
    window.terminal.start();

    const inputDisposable = term.onData((data) => {
      window.terminal.write(data);
    });

    const removeDataListener = window.terminal.onData((data) => {
      term.write(data);
    });

    const removeExitListener = window.terminal.onExit(() => {
      term.writeln("\r\n[terminal exited]");
    });

    return () => {
      inputDisposable.dispose();
      removeDataListener();
      removeExitListener();
      window.terminal.stop();
      term.dispose();
    };
  }, []);

  return (
    <div
      style={{
        height: "100vh",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
        <div
          id="NavBar"
          className="morph-div"
          style={{ padding: "0", minHeight: "48px", width: "100%" }}
        >
          <button className="SettingButtons" id="FileUploadInput" onClick={() => OpenFile()}>Open File</button>
          <button className="SettingButtons" id="SaveFileInput" onClick={() => SaveCurrentFile()}>Save File</button>
          <button className="SettingButtons" id="RunPythonFileInput" onClick={() => RunCurrentPython()}>Run Python</button>
        </div>
        <div
          id="TabBar"
          className="morph-div"
          style={{ padding: "0", minHeight: "40px", width: "100%" }}
        >
        
        </div>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            width: "100%",
          }}
        >
          <div style={{ display: "flex", flex: 1, minHeight: 0, width: "100%" }}>
            <div
              id="SideBar"
              className="morph-div"
              style={{ padding: "0", height: "100%", width: "15%" }}
            >
            
            </div>
            <div
              className="morph-div code-div"
              style={{ padding: "0", flex: 1, height: "100%", minWidth: 0 }}
            >
              <Editor
                height="100%"
                width="100%"
                defaultLanguage="python"
                defaultValue={`'''Welcome to RIDE (Research IDE)'''`}
                theme="vs-dark"
                options={{
                  fontSize: 14,
                  minimap: { enabled: true },
                  automaticLayout: true,
                }}
              />
            </div>
          </div>
          <div
            className="morph-div code-div"
            style={{
              padding: "0",
              height: "30%",
              minHeight: "140px",
              width: "100%",
              minWidth: 0,
              overflow: "hidden",
              display: "flex",
            }}
          >
            <div
              ref={terminalRef}
              style={{
                height: "100%",
                width: "100%",
                minWidth: 0,
                minHeight: 0,
                overflow: "hidden",
              }}
            />
          </div>
        </div>

    </div>
    
  );
}
