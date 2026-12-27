const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('moyeDesktop', {
  isDesktop: true,
  openFileDialog: () => ipcRenderer.invoke('open-file-dialog'),
  onOpenBook: (cb) => ipcRenderer.on('open-book', (_, payload) => cb(payload))
});
