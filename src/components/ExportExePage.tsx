import React, { useEffect, useState } from 'react';
import { CheckCircle2, Code2, Download, HardDrive, Shield, Terminal } from 'lucide-react';
import type { AdBlockConfig, BookmarkItem, BrowserSettings, VpnConfig } from '../types/browser';

interface ExportExePageProps {
  settings: BrowserSettings;
  adblock: AdBlockConfig;
  vpn: VpnConfig;
  bookmarks: BookmarkItem[];
}

interface TemplateMap {
  mainJs: string;
  adblockerJs: string;
  vpnManagerJs: string;
  electronBuilderYml: string;
  buildBat: string;
}

export const ExportExePage: React.FC<ExportExePageProps> = ({
  settings,
  adblock,
  vpn,
  bookmarks,
}) => {
  const [templates, setTemplates] = useState<TemplateMap | null>(null);
  const [activeFile, setActiveFile] = useState<keyof TemplateMap>('mainJs');
  const [downloading, setDownloading] = useState(false);
  const [downloadDone, setDownloadDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const theme = settings.theme;
  const isCyber = theme === 'cybercyan';
  const isAero = theme === 'frutiger-aero';
  const isClassic = theme === 'classic';
  const radiusClass = isCyber || isClassic ? 'rounded-none' : 'rounded-md';

  const cardClass = isCyber
    ? 'bg-black/70 border border-zinc-800 rounded-none'
    : isAero
    ? 'bg-white/75 border border-white rounded-xl shadow-sm'
    : isClassic
    ? 'nc-classic-outset text-black rounded-none'
    : 'bg-white border border-zinc-200 rounded-lg';

  useEffect(() => {
    fetch('/api/export/templates')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setTemplates(data as TemplateMap);
      })
      .catch(() => {});
  }, []);

  const handleDownloadZip = async () => {
    setDownloading(true);
    setError(null);
    setDownloadDone(false);
    try {
      const res = await fetch('/api/export/electron-zip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theme: settings.theme,
          homePage: settings.homePage,
          windowOpacity: settings.windowOpacity,
          adblockEnabled: adblock.enabled,
          vpnEnabled: vpn.enabled,
          vpnRegion: vpn.regionId,
          vpnProxyUrl: vpn.customProxyUrl,
          bookmarks: bookmarks.map((b) => ({ title: b.title, url: b.url, folder: b.folder })),
          customBlockDomains: adblock.customBlockDomains,
        }),
      });
      if (!res.ok) {
        throw new Error('Could not generate the Windows .exe build kit.');
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'NetCom-Windows-Chromium-Exe-Kit.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
      setDownloadDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  const fileTabs: Array<{ key: keyof TemplateMap; label: string }> = [
    { key: 'mainJs', label: 'electron/main.js' },
    { key: 'adblockerJs', label: 'electron/adblocker.js' },
    { key: 'vpnManagerJs', label: 'electron/vpnManager.js' },
    { key: 'electronBuilderYml', label: 'electron-builder.yml' },
    { key: 'buildBat', label: 'build-netcom-exe.bat' },
  ];

  return (
    <div
      className={`h-full w-full overflow-y-auto px-5 sm:px-10 py-8 ${
        isCyber
          ? 'bg-zinc-950/75 text-white'
          : isAero
          ? 'bg-white/45 text-sky-950 backdrop-blur-md'
          : isClassic
          ? 'bg-[#dfdfdf] text-black'
          : 'bg-zinc-50 text-zinc-900'
      }`}
    >
      <div className="max-w-4xl mx-auto flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-current/15 pb-5">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2.5">
              <HardDrive className={`w-6 h-6 ${isCyber ? 'text-cyan-400' : 'text-sky-600'}`} />
              <span>NetCom Windows .EXE Builder</span>
            </h1>
            <p className="text-sm opacity-70 mt-1">
              Export your configured NetCom browser as a native Chromium Electron project ready to compile into <code className="font-mono">NetCom-1.0.0-x64.exe</code> on Windows.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={downloading}
            className={`px-5 py-2.5 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isClassic
                ? 'nc-classic-outset text-black'
                : isCyber
                ? 'bg-cyan-400 text-black hover:bg-white rounded-none'
                : 'bg-zinc-900 text-white hover:bg-zinc-700 rounded-md'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? 'Packaging Chromium Kit...' : 'Download Windows .EXE Kit (.zip)'}</span>
          </button>
        </div>

        {downloadDone && (
          <div className={`p-4 border flex items-center gap-2.5 text-xs ${isCyber ? 'bg-cyan-400/12 border-cyan-400 text-cyan-200' : 'bg-emerald-50 border-emerald-300 text-emerald-900'} ${radiusClass}`}>
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              <strong>NetCom-Windows-Chromium-Exe-Kit.zip</strong> downloaded! Extract on Windows and double-click <code className="font-mono">build-netcom-exe.bat</code> to compile both the NSIS Installer and Portable <code className="font-mono">.exe</code>.
            </span>
          </div>
        )}

        {error && (
          <div className="p-4 border border-red-500/50 bg-red-500/10 text-xs text-red-400">{error}</div>
        )}

        {/* Included Profile Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className={`${cardClass} p-4`}>
            <div className="text-xs opacity-65 mb-1">Chromium Window Engine</div>
            <div className="text-sm font-semibold">Electron + Acrylic Sharp Frame</div>
            <p className="text-xs opacity-65 mt-1">
              Uses <code className="font-mono">roundedCorners: false</code> &amp; Windows Acrylic translucency for CyberCyan.
            </p>
          </div>
          <div className={`${cardClass} p-4`}>
            <div className="text-xs opacity-65 mb-1">Native Privacy Modules</div>
            <div className="text-sm font-semibold flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-cyan-400" />
              <span>AdBlocker &amp; Proxy VPN</span>
            </div>
            <p className="text-xs opacity-65 mt-1">
              Hooks <code className="font-mono">webRequest.onBeforeRequest</code> &amp; <code className="font-mono">session.setProxy</code>.
            </p>
          </div>
          <div className={`${cardClass} p-4`}>
            <div className="text-xs opacity-65 mb-1">Bundled User Profile</div>
            <div className="text-sm font-semibold font-mono">{settings.theme}</div>
            <p className="text-xs opacity-65 mt-1">
              Includes {bookmarks.length} bookmarks, Home Page ({settings.homePage}), and {adblock.customBlockDomains.length} custom block rules.
            </p>
          </div>
        </div>

        {/* 3-Step Windows Build Instructions */}
        <div className={`${cardClass} p-5`}>
          <h2 className="font-display text-sm font-semibold flex items-center gap-2 mb-3">
            <Terminal className="w-4 h-4 opacity-75" />
            <span>How to Compile Your Windows .EXE</span>
          </h2>
          <ol className="text-xs space-y-2 opacity-85 list-decimal list-inside leading-relaxed">
            <li>Click <strong>Download Windows .EXE Kit (.zip)</strong> above and extract the folder on your Windows PC.</li>
            <li>Double-click <code className="font-mono">build-netcom-exe.bat</code> (requires Node.js 20+) or run <code className="font-mono">npm install &amp;&amp; npm run build:exe</code>.</li>
            <li>Find your compiled <strong>NetCom-1.0.0-x64.exe</strong> installer and portable executable in <code className="font-mono">dist-win\</code>.</li>
          </ol>
        </div>

        {/* Source Code Inspector */}
        <div className={`${cardClass} overflow-hidden`}>
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-current/15">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Code2 className="w-4 h-4 opacity-75" />
              <span>Generated Chromium Electron Source Preview</span>
            </div>
          </div>

          <div className="flex items-center gap-1 px-3 pt-2 border-b border-current/10 overflow-x-auto">
            {fileTabs.map((ft) => {
              const active = activeFile === ft.key;
              return (
                <button
                  key={ft.key}
                  type="button"
                  onClick={() => setActiveFile(ft.key)}
                  className={`px-3 py-1.5 text-xs font-mono cursor-pointer whitespace-nowrap transition-colors ${
                    active
                      ? isCyber
                        ? 'border-b-2 border-cyan-400 text-cyan-400 font-semibold'
                        : 'border-b-2 border-zinc-900 font-semibold'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                >
                  {ft.label}
                </button>
              );
            })}
          </div>

          <pre className="p-4 text-[11px] sm:text-xs font-mono overflow-x-auto max-h-[380px] overflow-y-auto leading-relaxed bg-black/30">
            {templates ? templates[activeFile] : 'Loading Chromium Electron source templates...'}
          </pre>
        </div>
      </div>
    </div>
  );
};
