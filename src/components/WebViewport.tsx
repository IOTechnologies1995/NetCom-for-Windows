import React, { useMemo } from 'react';
import { AlertTriangle, RotateCw, ShieldCheck } from 'lucide-react';
import type {
  AdBlockConfig,
  BlockedLogEntry,
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  ThemeId,
  VpnConfig,
} from '../types/browser';
import { AdBlockerPage } from './AdBlockerPage';
import { BookmarksPage } from './BookmarksPage';
import { ExportExePage } from './ExportExePage';
import { NewTabPage } from './NewTabPage';
import { SearchResultsPage } from './SearchResultsPage';
import { SettingsPage } from './SettingsPage';
import { VpnPage } from './VpnPage';

interface WebViewportProps {
  activeTab: BrowserTab;
  settings: BrowserSettings;
  bookmarks: BookmarkItem[];
  adblock: AdBlockConfig;
  vpn: VpnConfig;
  blockedLog: BlockedLogEntry[];
  lastWebUrl: string | null;
  onNavigate: (urlOrQuery: string) => void;
  onReload: () => void;
  onSelectTheme: (theme: ThemeId) => void;
  onUpdateSettings: (next: BrowserSettings) => void;
  onResetDefaults: () => void;
  onUpdateAdBlock: (next: AdBlockConfig) => void;
  onClearBlockedLog: () => void;
  onUpdateVpn: (next: VpnConfig) => void;
  onAddBookmark: (item: { title: string; url: string; folder: string }) => void;
  onDeleteBookmark: (id: string) => void;
}

export const WebViewport: React.FC<WebViewportProps> = ({
  activeTab,
  settings,
  bookmarks,
  adblock,
  vpn,
  blockedLog,
  lastWebUrl,
  onNavigate,
  onReload,
  onSelectTheme,
  onUpdateSettings,
  onResetDefaults,
  onUpdateAdBlock,
  onClearBlockedLog,
  onUpdateVpn,
  onAddBookmark,
  onDeleteBookmark,
}) => {
  const url = activeTab.url;
  const theme = settings.theme;
  const isCyber = theme === 'cybercyan';

  const frameSrc = useMemo(() => {
    if (!/^https?:\/\//i.test(url)) return '';
    const params = new URLSearchParams();
    params.set('url', url);
    if (!adblock.enabled) params.set('adblock', '0');
    if (!adblock.blockAds) params.set('ads', '0');
    if (!adblock.blockTrackers) params.set('trackers', '0');
    if (!adblock.blockAnnoyances) params.set('annoyances', '0');
    if (!adblock.blockMiners) params.set('miners', '0');
    if (!adblock.cosmeticFiltering) params.set('cosmetic', '0');
    if (vpn.enabled) params.set('vpn', '1');
    if (adblock.customBlockDomains.length) params.set('customBlock', adblock.customBlockDomains.join(','));
    if (adblock.allowlistDomains.length) params.set('allowlist', adblock.allowlistDomains.join(','));
    params.set('_r', String(activeTab.lastReloadKey));
    return `/api/browse-frame?${params.toString()}`;
  }, [url, adblock, vpn.enabled, activeTab.lastReloadKey]);

  if (url === 'netcom://home' || url === 'netcom://newtab') {
    return (
      <NewTabPage
        settings={settings}
        bookmarks={bookmarks}
        adblock={adblock}
        vpn={vpn}
        onNavigate={onNavigate}
        onSelectTheme={onSelectTheme}
      />
    );
  }

  if (url === 'netcom://adblocker') {
    return (
      <AdBlockerPage
        theme={theme}
        adblock={adblock}
        blockedLog={blockedLog}
        onUpdate={onUpdateAdBlock}
        onClearLog={onClearBlockedLog}
      />
    );
  }

  if (url === 'netcom://vpn') {
    return <VpnPage theme={theme} vpn={vpn} onUpdate={onUpdateVpn} />;
  }

  if (url === 'netcom://bookmarks') {
    return (
      <BookmarksPage
        theme={theme}
        bookmarks={bookmarks}
        onNavigate={onNavigate}
        onAddBookmark={onAddBookmark}
        onDeleteBookmark={onDeleteBookmark}
        onSetHomePage={(homePage) => onUpdateSettings({ ...settings, homePage })}
      />
    );
  }

  if (url === 'netcom://settings') {
    return (
      <SettingsPage
        settings={settings}
        lastWebUrl={lastWebUrl}
        onUpdate={onUpdateSettings}
        onResetDefaults={onResetDefaults}
      />
    );
  }

  if (url === 'netcom://export-exe') {
    return <ExportExePage settings={settings} adblock={adblock} vpn={vpn} bookmarks={bookmarks} />;
  }

  if (url.startsWith('netcom://search')) {
    const q = new URLSearchParams(url.split('?')[1] || '').get('q') || '';
    return <SearchResultsPage theme={theme} query={q} onNavigate={onNavigate} />;
  }

  if (activeTab.error) {
    return (
      <div
        className={`h-full w-full flex items-center justify-center p-6 ${
          isCyber ? 'bg-zinc-950/90 text-white' : 'bg-zinc-50 text-zinc-900'
        }`}
      >
        <div
          className={`max-w-lg w-full p-6 border ${
            isCyber ? 'bg-black border-cyan-400/40 rounded-none' : 'bg-white border-zinc-200 rounded-lg'
          }`}
        >
          <div className="flex items-center gap-2.5 text-base font-display font-semibold mb-2">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
            <span>Unable to load destination</span>
          </div>
          <p className="text-xs sm:text-sm opacity-75 leading-relaxed mb-4">{activeTab.error}</p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onReload}
              className={`px-4 py-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                isCyber ? 'bg-cyan-400 text-black hover:bg-white rounded-none' : 'bg-zinc-900 text-white rounded-md'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('netcom://home')}
              className="px-4 py-2 text-xs border border-current/25 hover:border-cyan-400 cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col bg-white relative">
      {/* Thin loading bar */}
      {activeTab.isLoading && (
        <div className="h-0.5 w-full bg-zinc-200 overflow-hidden shrink-0">
          <div className="h-full w-1/2 bg-cyan-400 animate-pulse" />
        </div>
      )}

      {/* Subtle page shield info bar */}
      <div
        className={`px-3 py-1 text-[11px] flex items-center justify-between gap-2 border-b shrink-0 ${
          isCyber
            ? 'bg-zinc-950 text-zinc-400 border-zinc-800'
            : 'bg-zinc-100 text-zinc-600 border-zinc-200'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          <ShieldCheck className={`w-3.5 h-3.5 shrink-0 ${isCyber ? 'text-cyan-400' : 'text-emerald-600'}`} />
          <span className="truncate">
            Sandboxed Ad-Free View ·{' '}
            <strong className="font-mono tabular-nums">{activeTab.blockedOnPage}</strong> ads/trackers stripped
            {activeTab.loadTimeMs ? ` · ${activeTab.loadTimeMs} ms` : ''}
            {vpn.enabled ? ' · VPN Privacy Relay Active' : ''}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('netcom://adblocker')}
          className={`shrink-0 hover:underline cursor-pointer ${isCyber ? 'text-cyan-400' : 'text-sky-700'}`}
        >
          Inspect Shield
        </button>
      </div>

      {/* Sandboxed CSP-locked live web page frame */}
      <iframe
        key={`${activeTab.id}-${frameSrc}`}
        src={frameSrc}
        title={activeTab.title || 'Web Page'}
        sandbox="allow-forms"
        referrerPolicy="no-referrer"
        className="flex-1 w-full h-full border-0 bg-white"
      />
    </div>
  );
};
