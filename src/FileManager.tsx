declare global {
  interface Window {
    monaco?: any;
    showSaveFilePicker(options?: SaveFilePickerOptions): Promise<FileSystemFileHandle>;
  }
}

interface SaveFilePickerOptions {
  suggestedName?: string;
}

type ManagedFile = {
  file: File;
  handle?: any;
};

let FileList: ManagedFile[] = [];
let CurrentFile: ManagedFile;

function MakeTabButton(fileEntry: ManagedFile) {
  const TabBar = document.getElementById("TabBar");
  if (TabBar) {
    const button = document.createElement("button");
    const XButton = document.createElement("button");
    button.className = "TabButton";
    button.textContent = fileEntry.file.name;
    button.onclick = () => TabChange(fileEntry.file.name);
    XButton.className = "TabCloseButton";
    XButton.textContent = "X";
    XButton.onclick = () => TabClose(fileEntry);
    TabBar.appendChild(button);
    button.appendChild(XButton);
  }
}

export function TabClose(fileEntry: ManagedFile) {
  if (FileList.length != 1) {
    const index = FileList.indexOf(fileEntry);
    if (index !== -1) {
      FileList.splice(index, 1);
    }
    RenderTabBar();
  }else{ // LAST TAB
    
    const editor = window.monaco?.editor.getEditors()[0];
    if (editor) {
      editor.setValue("RIDE");
    }
  }
}

function RenderTabBar() {
  const TabBar = document.getElementById("TabBar");
  if (TabBar) {
    TabBar.innerHTML = "";
    for (const fileEntry of FileList) {
      MakeTabButton(fileEntry);
    }
    TabChange(FileList[FileList.length - 1].file.name);
  }
}

export function TabChange(FileName: string) {
  for (const fileEntry of FileList) {
    if (fileEntry.file.name == FileName) {
      const editor = window.monaco?.editor.getEditors()[0];
      const reader = new FileReader();
      CurrentFile = fileEntry;

      reader.addEventListener("load", (e) => {
        const fileContent = e.target?.result;
        if (typeof fileContent === "string" && editor) {
          editor.setValue(fileContent);
        }
      });

      reader.readAsText(fileEntry.file);
      break;
    }
  }
}

export function UploadFile(event: any) {
  const file = event.target.files[0];
  const editor = window.monaco?.editor.getEditors()[0];

  if (file) {
    const fileEntry = { file };
    FileList.push(fileEntry);
    CurrentFile = fileEntry;

    const reader = new FileReader();

    reader.addEventListener("load", (e) => {
      const fileContent = e.target?.result;
      if (typeof fileContent === "string" && editor) {
        editor.setValue(fileContent);
      }
    });

    reader.readAsText(file);
    MakeTabButton(fileEntry);
  }
}

export async function OpenFile() {
  if (!window.showOpenFilePicker) {
    return;
  }

  const [handle] = await window.showOpenFilePicker();
  if (!handle) {
    return;
  }

  const file = await handle.getFile();
  const fileEntry = { file, handle };
  FileList.push(fileEntry);
  CurrentFile = fileEntry;

  const editor = window.monaco?.editor.getEditors()[0];
  if (editor) {
    editor.setValue(await file.text());
  }

  MakeTabButton(fileEntry);
}

export async function SaveCurrentFile() {
  console.log("ok");
  const editor = window.monaco?.editor.getEditors()[0];
  if (CurrentFile && editor) {
    const content = editor.getValue();
    let handle = CurrentFile.handle;

    if (!handle && window.showSaveFilePicker) {
      handle = await window.showSaveFilePicker({
        suggestedName: CurrentFile.file.name,
      });
      CurrentFile.handle = handle;
    }

    if (handle) {
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      CurrentFile.file = await handle.getFile();
    }
    console.log("o2k");
  }
}

export function GetCurrentFileName() {
  return CurrentFile?.file.name;
}
