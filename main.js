const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

const isDev = process.argv.includes('--dev');
const stateFile = path.join(app.getPath('userData'), 'window-state.json');

function loadWindowState() {
  try {
    return JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  } catch {
    return { width: 1100, height: 760, x: undefined, y: undefined };
  }
}
function saveWindowState(win) {
  try {
    const { x, y, width, height } = win.getBounds();
    fs.writeFileSync(stateFile, JSON.stringify({ x, y, width, height }));
  } catch {}
}

let win = null;

function createWindow() {
  const s = loadWindowState();
  win = new BrowserWindow({
    width: s.width,
    height: s.height,
    x: s.x,
    y: s.y,
    minWidth: 720,
    minHeight: 520,
    title: '墨页',
    backgroundColor: '#f6f3ec',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.on('did-finish-load', () => console.log('[墨页] 窗口已就绪'));

  win.on('close', () => saveWindowState(win));
  win.on('closed', () => { win = null; });

  // 系统级文件拖入窗口：直接交给渲染层解析
  win.webContents.on('will-navigate', (e) => e.preventDefault());
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// 渲染层请求打开本地文件对话框
ipcMain.handle('open-file-dialog', async () => {
  const res = await dialog.showOpenDialog(win, {
    title: '选择书籍',
    filters: [{ name: '电子书', extensions: ['txt', 'epub'] }],
    properties: ['openFile']
  });
  if (res.canceled || !res.filePaths.length) return null;
  const p = res.filePaths[0];
  return { name: path.basename(p), data: fs.readFileSync(p) };
});

// 支持通过命令行 / 文件关联打开书籍：moye-reader <file>
function openFileFromArg(argv) {
  const file = argv.find(a => /\.(txt|epub)$/i.test(a) && fs.existsSync(a));
  if (file && win) {
    win.webContents.send('open-book', { name: path.basename(file), data: fs.readFileSync(file) });
  }
}
app.on('second-instance', (event, argv) => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
    openFileFromArg(argv);
  }
});
