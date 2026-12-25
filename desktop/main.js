/* Sarhad Siege · desktop app (Windows .exe and Linux .deb), made with Electron.
   The whole game is packed inside this app (the www folder); nothing is loaded from any website.
   It runs at app://localhost, which the game's host lock allows. Online it only talks to Supabase
   (logins, saves, leaderboard, Duels) and checks GitHub Releases for a new version, which it downloads
   and installs by itself.
   Copyright (c) EpicStudios. All rights reserved. */
'use strict';
const { app, BrowserWindow, protocol, net, shell, dialog, Menu } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const WWW = path.join(__dirname, 'www');
const START = 'app://localhost/index.html';

protocol.registerSchemesAsPrivileged([{
  scheme: 'app',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true },
}]);

if (!app.requestSingleInstanceLock()) app.quit();

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 960, minHeight: 540,
    backgroundColor: '#0b0e11', title: 'Sarhad Siege', show: false,
    icon: path.join(__dirname, 'www', 'icons', 'icon-512.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, spellcheck: false },
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  // links to other sites open in the normal browser, never inside the game window
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://localhost/')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  // F11 = full screen
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  win.loadURL(START);
}

function setupUpdates() {
  if (!app.isPackaged) return;
  let autoUpdater;
  try { ({ autoUpdater } = require('electron-updater')); } catch (e) { return; }
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-downloaded', async (info) => {
    const r = await dialog.showMessageBox(win, {
      type: 'info', buttons: ['Restart now', 'Later'], defaultId: 0, cancelId: 1,
      title: 'Update ready', message: `Sarhad Siege ${info.version} is ready.`,
      detail: 'Restart to finish updating. If you pick Later, it installs the next time you close the game.',
    });
    if (r.response === 0) setImmediate(() => autoUpdater.quitAndInstall());
  });
  /* show the download in the window title and on the taskbar button, so players can see an update is coming */
  let busy = false;
  const show = (t, p) => { if (!win || win.isDestroyed()) return; busy = !!t; win.setTitle(t || 'Sarhad Siege'); win.setProgressBar(p === undefined ? -1 : p); };
  win.on('page-title-updated', (e) => { if (busy) e.preventDefault(); });
  autoUpdater.on('update-available', (info) => show(`Sarhad Siege · downloading update ${info.version}…`, 0.01));
  autoUpdater.on('download-progress', (p) => show(`Sarhad Siege · downloading update ${Math.floor(p.percent)}%`, Math.max(0.01, p.percent / 100)));
  autoUpdater.on('update-downloaded', () => show(''));
  autoUpdater.on('error', () => show('')); // offline or GitHub unreachable: just play this version
  const check = () => { if (!busy) autoUpdater.checkForUpdates().catch(() => {}); };
  check();
  setInterval(check, 15 * 60 * 1000);
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('app', (req) => {
    const { host, pathname } = new URL(req.url);
    if (host !== 'localhost') return new Response('not found', { status: 404 });
    const file = path.normalize(path.join(WWW, decodeURIComponent(pathname)));
    if (!file.startsWith(WWW + path.sep)) return new Response('not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  createWindow();
  setupUpdates();
});

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
