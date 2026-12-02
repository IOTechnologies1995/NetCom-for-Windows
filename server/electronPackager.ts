import JSZip from 'jszip';
import { AD_DOMAINS, ANNOYANCE_DOMAINS, MINER_DOMAINS, TRACKER_DOMAINS } from './adblockEngine.ts';

export interface ExportProfileInput {
  theme: string;
  homePage: string;
  windowOpacity: number;
  adblockEnabled: boolean;
  vpnEnabled: boolean;
  vpnRegion: string;
  vpnProxyUrl: string;
  bookmarks: Array<{ title: string; url: string; folder: string }>;
  customBlockDomains: string[];
}

const VALID_THEMES = new Set(['cybercyan', 'frutiger-aero', 'modern', 'classic', 'minimalist']);

function sanitizeExportProfile(input: Partial<ExportProfileInput>): ExportProfileInput {
  const theme = typeof input.theme === 'string' && VALID_THEMES.has(input.theme) ? input.theme : 'cybercyan';
  const rawHome = typeof input.homePage === 'string' ? input.homePage.trim().slice(0, 300) : 'netcom://home';
  const homePage =
    rawHome === 'netcom://home' || /^https?:\/\//i.test(rawHome) ? rawHome : 'netcom://home';
  const windowOpacity =
    typeof input.windowOpacity === 'number' && Number.isFinite(input.windowOpacity)
      ? Math.max(0.55, Math.min(1, input.windowOpacity))
      : 0.84;

  const bookmarks = Array.isArray(input.bookmarks)
    ? input.bookmarks.slice(0, 200).map((b) => ({
        title: String(b?.title ?? 'Bookmark').slice(0, 100),
        url: /^https?:\/\/|^netcom:\/\//i.test(String(b?.url ?? '')) ? String(b.url).slice(0, 500) : 'https://example.com',
        folder: String(b?.folder ?? 'Bookmarks Bar').slice(0, 50),
      }))
    : [];

  const customBlockDomains = Array.isArray(input.customBlockDomains)
    ? input.customBlockDomains
        .slice(0, 200)
        .map((d) => String(d).trim().toLowerCase())
        .filter((d) => /^[a-z0-9.-]{2,120}$/.test(d))
    : [];

  return {
    theme,
    homePage,
    windowOpacity,
    adblockEnabled: Boolean(input.adblockEnabled ?? true),
    vpnEnabled: Boolean(input.vpnEnabled ?? false),
    vpnRegion: String(input.vpnRegion ?? 'ch-zurich').slice(0, 40),
    vpnProxyUrl: String(input.vpnProxyUrl ?? '').slice(0, 200),
    bookmarks,
    customBlockDomains,
  };
}

export function getElectronSourceTemplates() {
  const mainJs = `const { app, BrowserWindow, BrowserView, ipcMain, session } = require('electron');
const path = require('path');
const fs = require('fs');
const { installAdBlocker } = require('./adblocker');
const { configureVpnProxy } = require('./vpnManager');

const defaultsPath = path.join(__dirname, '..', 'netcom-defaults.json');
const defaults = JSON.parse(fs.readFileSync(defaultsPath, 'utf-8'));

let mainWindow;
let activeView;

function createWindow() {
  const isCyberCyan = defaults.theme === 'cybercyan';
  const isAero = defaults.theme === 'frutiger-aero';

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 960,
    minHeight: 620,
    frame: false,
    transparent: isCyberCyan || isAero,
    backgroundColor: isCyberCyan ? '#00000000' : '#0b0f13',
    backgroundMaterial: process.platform === 'win32' && (isCyberCyan || isAero) ? 'acrylic' : 'none',
    roundedCorners: !isCyberCyan, // Sharp 0px corners on Windows 11 for CyberCyan
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  // Install Chromium-level network ad/tracker blocker
  installAdBlocker(session.defaultSession, {
    enabled: defaults.adblockEnabled,
    customBlockDomains: defaults.customBlockDomains || [],
    onBlocked: (info) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('netcom:ad-blocked', info);
      }
    },
  });

  // Apply VPN / Proxy routing on Chromium session
  if (defaults.vpnEnabled && defaults.vpnProxyUrl) {
    configureVpnProxy(session.defaultSession, defaults.vpnProxyUrl);
  }

  // Create native Chromium BrowserView for live tabs
  activeView = new BrowserView({
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.setBrowserView(activeView);

  const layoutView = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const [w, h] = mainWindow.getContentSize();
    activeView.setBounds({ x: 0, y: 118, width: w, height: Math.max(0, h - 118) });
    activeView.setAutoResize({ width: true, height: true });
  };
  layoutView();
  mainWindow.on('resize', layoutView);

  const initialUrl = defaults.homePage && defaults.homePage.startsWith('http')
    ? defaults.homePage
    : 'https://duckduckgo.com';
  activeView.webContents.loadURL(initialUrl);

  // IPC Handlers for NetCom Toolbar & Window Chrome
  ipcMain.on('netcom:navigate', (_e, url) => {
    if (/^https?:\\/\\//i.test(url)) {
      activeView.webContents.loadURL(url);
    }
  });
  ipcMain.on('netcom:back', () => activeView.webContents.canGoBack() && activeView.webContents.goBack());
  ipcMain.on('netcom:forward', () => activeView.webContents.canGoForward() && activeView.webContents.goForward());
  ipcMain.on('netcom:reload', () => activeView.webContents.reload());
  ipcMain.on('netcom:minimize', () => mainWindow.minimize());
  ipcMain.on('netcom:maximize', () => (mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()));
  ipcMain.on('netcom:close', () => mainWindow.close());
  ipcMain.handle('netcom:set-vpn', async (_e, { enabled, proxyUrl }) => {
    return configureVpnProxy(session.defaultSession, enabled ? proxyUrl : '');
  });
}

// High-speed Chromium performance switches
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('enable-quic');

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
`;

  const preloadJs = `const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('netcomDesktop', {
  navigate: (url) => ipcRenderer.send('netcom:navigate', url),
  back: () => ipcRenderer.send('netcom:back'),
  forward: () => ipcRenderer.send('netcom:forward'),
  reload: () => ipcRenderer.send('netcom:reload'),
  minimize: () => ipcRenderer.send('netcom:minimize'),
  maximize: () => ipcRenderer.send('netcom:maximize'),
  close: () => ipcRenderer.send('netcom:close'),
  setVpnProxy: (enabled, proxyUrl) => ipcRenderer.invoke('netcom:set-vpn', { enabled, proxyUrl }),
  onAdBlocked: (callback) => ipcRenderer.on('netcom:ad-blocked', (_e, data) => callback(data)),
});
`;

  const adblockerJs = `const BLOCKED_DOMAINS = ${JSON.stringify(
    [...AD_DOMAINS, ...TRACKER_DOMAINS, ...ANNOYANCE_DOMAINS, ...MINER_DOMAINS],
    null,
    2
  )};

function installAdBlocker(targetSession, options = {}) {
  let enabled = options.enabled !== false;
  const domainSet = [...BLOCKED_DOMAINS, ...(options.customBlockDomains || [])];

  targetSession.webRequest.onBeforeRequest({ urls: ['*://*/*'] }, (details, callback) => {
    if (!enabled) return callback({ cancel: false });
    const urlLower = details.url.toLowerCase();
    const matched = domainSet.find((domain) => urlLower.includes(domain));
    if (matched) {
      if (typeof options.onBlocked === 'function') {
        options.onBlocked({ url: details.url, rule: matched, timestamp: Date.now() });
      }
      return callback({ cancel: true });
    }
    return callback({ cancel: false });
  });

  return {
    setEnabled(next) {
      enabled = Boolean(next);
    },
  };
}

module.exports = { installAdBlocker };
`;

  const vpnManagerJs = `/**
 * NetCom Chromium Session VPN / Proxy Routing Manager
 * Supports SOCKS5, HTTPS Proxy, and WireGuard/OpenVPN local tunnel endpoints.
 */
async function configureVpnProxy(targetSession, proxyRules) {
  if (!proxyRules || !proxyRules.trim()) {
    await targetSession.setProxy({ mode: 'direct' });
    return { active: false, mode: 'direct' };
  }

  // Enforce strict proxy rules (e.g. "socks5://127.0.0.1:1080" or "https://vpn-gateway.example:443")
  await targetSession.setProxy({
    proxyRules: proxyRules.trim(),
    proxyBypassRules: '<local>',
  });
  return { active: true, mode: 'fixed_servers', proxyRules: proxyRules.trim() };
}

module.exports = { configureVpnProxy };
`;

  const electronBuilderYml = `appId: com.netcom.browser
productName: NetCom
copyright: Copyright © 2026 NetCom Browser
directories:
  output: dist-win
files:
  - electron/**/*
  - renderer/**/*
  - netcom-defaults.json
  - package.json
win:
  target:
    - target: nsis
      arch:
        - x64
    - target: portable
      arch:
        - x64
  artifactName: "NetCom-\${version}-\${arch}.\${ext}"
nsis:
  oneClick: false
  allowToChangeInstallationDirectory: true
  createDesktopShortcut: true
  createStartMenuShortcut: true
  shortcutName: NetCom Browser
`;

  const packageJson = `{
  "name": "netcom-browser-windows",
  "version": "1.0.0",
  "description": "NetCom Chromium-based Windows Browser with CyberCyan sharp transparent aesthetics, 5 themes, AdBlocker, and VPN proxy integration",
  "main": "electron/main.js",
  "scripts": {
    "start": "electron .",
    "build:exe": "electron-builder --win nsis portable"
  },
  "devDependencies": {
    "electron": "^33.2.0",
    "electron-builder": "^25.1.8"
  }
}
`;

  const buildBat = `@echo off
echo ============================================================
echo   NetCom Browser - Windows .EXE Chromium Builder
echo ============================================================
echo.
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js 20+ is required. Download from https://nodejs.org
  pause
  exit /b 1
)
echo [1/2] Installing Chromium Electron runtime and Windows packager...
call npm install
if %errorlevel% neq 0 (
  echo [ERROR] npm install failed.
  pause
  exit /b 1
)
echo [2/2] Compiling NetCom-1.0.0-x64.exe (Installer + Portable)...
call npm run build:exe
if %errorlevel% neq 0 (
  echo [ERROR] electron-builder failed.
  pause
  exit /b 1
)
echo.
echo [SUCCESS] Your Windows .exe files are ready inside the dist-win folder!
explorer dist-win
pause
`;

  const rendererHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>NetCom Browser</title>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', system-ui, sans-serif; }
      body { background: rgba(6, 10, 14, 0.84); color: #fff; border: 1px solid rgba(0, 240, 255, 0.35); height: 118px; overflow: hidden; user-select: none; }
      .titlebar { display: flex; justify-content: space-between; align-items: center; height: 38px; padding: 0 12px; -webkit-app-region: drag; border-bottom: 1px solid rgba(255,255,255,0.08); }
      .brand { font-weight: 700; letter-spacing: 0.08em; color: #00F0FF; font-size: 13px; }
      .win-btns { display: flex; -webkit-app-region: no-drag; }
      .win-btns button { width: 42px; height: 38px; background: transparent; border: none; color: #d4d4d8; cursor: pointer; font-size: 14px; }
      .win-btns button:hover { background: rgba(0, 240, 255, 0.16); color: #fff; }
      .win-btns button.close:hover { background: #dc2626; }
      .toolbar { display: flex; align-items: center; gap: 8px; height: 48px; padding: 0 12px; border-bottom: 1px solid rgba(255,255,255,0.08); }
      .nav-btn { height: 32px; padding: 0 10px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12); color: #fff; cursor: pointer; }
      .nav-btn:hover { border-color: #00F0FF; color: #00F0FF; }
      .omnibox { flex: 1; height: 32px; background: rgba(0,0,0,0.55); border: 1px solid rgba(0,240,255,0.35); color: #fff; padding: 0 12px; font-family: monospace; outline: none; }
      .status { height: 32px; display: flex; align-items: center; justify-content: space-between; padding: 0 12px; font-size: 12px; color: #a1a1aa; }
      .cyan { color: #00F0FF; }
    </style>
  </head>
  <body>
    <div class="titlebar">
      <div class="brand">NETCOM CHROMIUM</div>
      <div class="win-btns">
        <button onclick="window.netcomDesktop.minimize()">&#8212;</button>
        <button onclick="window.netcomDesktop.maximize()">&#9633;</button>
        <button class="close" onclick="window.netcomDesktop.close()">&#10005;</button>
      </div>
    </div>
    <div class="toolbar">
      <button class="nav-btn" onclick="window.netcomDesktop.back()">Back</button>
      <button class="nav-btn" onclick="window.netcomDesktop.forward()">Forward</button>
      <button class="nav-btn" onclick="window.netcomDesktop.reload()">Reload</button>
      <input id="url" class="omnibox" value="https://duckduckgo.com" placeholder="Enter URL and press Enter..." />
    </div>
    <div class="status">
      <div>CyberCyan Sharp Transparent Frame</div>
      <div>Ads Blocked: <span id="blocked" class="cyan">0</span></div>
    </div>
    <script>
      const input = document.getElementById('url');
      const blockedEl = document.getElementById('blocked');
      let count = 0;
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          let val = input.value.trim();
          if (!/^https?:\\/\\//i.test(val)) val = 'https://' + val;
          window.netcomDesktop.navigate(val);
        }
      });
      window.netcomDesktop.onAdBlocked(() => {
        count += 1;
        blockedEl.textContent = String(count);
      });
    </script>
  </body>
</html>
`;

  const readmeMd = `# NetCom Browser — Windows Chromium (.exe) Build Kit

NetCom is a Chromium-based Windows desktop browser built on Electron with:
- **CyberCyan** sharp-cornered Windows Acrylic transparent frames (\`roundedCorners: false\`, \`backgroundMaterial: 'acrylic'\`)
- Native Chromium **AdBlocker** (\`session.webRequest.onBeforeRequest\`)
- Native Chromium **VPN / Proxy Manager** (\`session.setProxy\`) supporting SOCKS5, HTTPS Proxy, and local WireGuard/OpenVPN gateways
- Your exported **Home Page**, **Bookmarks**, **Theme**, and **Custom Blocklists** saved in \`netcom-defaults.json\`

## Build \`NetCom.exe\` on Windows (1 Click)
1. Install Node.js 20+ on Windows (\`https://nodejs.org\`).
2. Extract this ZIP archive to a folder (e.g. \`C:\\NetCom\`).
3. Double-click **\`build-netcom-exe.bat\`** (or run \`npm install && npm run build:exe\`).
4. Both **\`NetCom-1.0.0-x64.exe\`** (NSIS Installer) and the portable **\`.exe\`** will be generated inside \`dist-win/\`.
`;

  return {
    mainJs,
    preloadJs,
    adblockerJs,
    vpnManagerJs,
    electronBuilderYml,
    packageJson,
    buildBat,
    rendererHtml,
    readmeMd,
  };
}

export async function createElectronProjectZip(input: Partial<ExportProfileInput>): Promise<Buffer> {
  const safeProfile = sanitizeExportProfile(input);
  const files = getElectronSourceTemplates();

  const zip = new JSZip();
  zip.file('package.json', files.packageJson);
  zip.file('electron-builder.yml', files.electronBuilderYml);
  zip.file('build-netcom-exe.bat', files.buildBat);
  zip.file('README.md', files.readmeMd);
  zip.file('netcom-defaults.json', JSON.stringify(safeProfile, null, 2));
  zip.file('electron/main.js', files.mainJs);
  zip.file('electron/preload.js', files.preloadJs);
  zip.file('electron/adblocker.js', files.adblockerJs);
  zip.file('electron/vpnManager.js', files.vpnManagerJs);
  zip.file('renderer/index.html', files.rendererHtml);

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
