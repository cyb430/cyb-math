'use strict';

const { app, BrowserWindow, Menu, protocol } = require('electron');
const { registerOfflineProtocol } = require('./lib/protocol.cjs');
const { createWindow } = require('./lib/window.cjs');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const { SITE_BY_APP_HOST } = require('./lib/routes.cjs');
const { rememberSession } = require('./lib/native-app.cjs');

let desk;
let queue = Promise.resolve();
async function selectTool(host) {
  if (host !== 'resume' && !Object.hasOwn(SITE_BY_APP_HOST, host)) return;
  const active = BrowserWindow.getAllWindows()[0];
  if (!active) {
    const next = createWindow({ initialHost: host === 'resume' ? undefined : host });
    await next.cybReady;
    return;
  }
  if (active.isMinimized()) active.restore();
  active.show();
  active.focus();
  if (host !== 'resume' && new URL(active.webContents.getURL()).hostname !== host) {
    await rememberSession(active);
    if (!active.isDestroyed()) await active.loadURL('cyb-math://' + host + '/?lang=' + (active.cybLanguage || 'zh-Hans'));
  }
}

function showDesk() {
  if (desk) {
    desk.stdin.write('activate\n');
    return;
  }
  const file = app.isPackaged ? path.join(process.resourcesPath, 'CYB-Desk.exe') : path.join(__dirname,'native','build','CYB-Desk.exe');
  if (!fs.existsSync(file)) { void selectTool('resume'); return; }
  const dir = app.getPath('userData');
  let language = 'zh-Hans';
  try { language = JSON.parse(fs.readFileSync(path.join(dir,'language.json'),'utf8')).language; } catch {}
  desk = spawn(file,[dir,language],{ stdio:['pipe','pipe','ignore'] });
  desk.stdin.on('error', () => {});
  createInterface({input:desk.stdout}).on('line', host => {
    queue = queue.then(() => selectTool(host)).catch(error => console.warn(error.message));
  });
  desk.on('error', () => {});
  desk.on('close', code => {
    desk = null;
    if (BrowserWindow.getAllWindows().length === 0) {
      if (code && !app.cybQuitting) void selectTool('resume');
      else app.quit();
    }
  });
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'cyb-math',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

app.setName('CYB Math');
app.setAppUserModelId('cn.cyb-math.desktop');

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  registerOfflineProtocol(app);
  if (process.platform === 'win32') {
    app.cybDesk = showDesk;
    showDesk();
  } else createWindow();
  app.on('before-quit', () => {
    app.cybQuitting = true;
    if (desk) desk.stdin.write('close\n');
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !desk) app.quit();
});
