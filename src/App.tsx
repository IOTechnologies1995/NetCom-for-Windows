import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Globe, Plus, X } from 'lucide-react';
import { BookmarksBar } from './components/BookmarksBar';
import { MobileBottomBar } from './components/MobileBottomBar';
import { TabStrip } from './components/TabStrip';
import { Toolbar } from './components/Toolbar';
import { WebViewport } from './components/WebViewport';
import {
  DEFAULT_ADBLOCK,
  DEFAULT_BOOKMARKS,
  DEFAULT_SETTINGS,
  DEFAULT_VPN,
  THEMES,
} from './data/themes';
import type {
  AdBlockConfig,
  BlockedLogEntry,
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  ThemeId,
  VpnConfig,
} from './types/browser';

const STORAGE_KEYS = {
  settings: 'netcom_settings_v1',
  bookmarks: 'netcom_bookmarks_v1',
  adblock: 'netcom_adblock_v1',
  vpn: 'netcom_vpn_v1',
} as const;

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    return fallback;
  }
}

function loadStoredArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function getInternalTitle(url: string): string {
  if (url === 'netcom://home' || url === 'netcom://newtab') return 'New Tab';
  if (url === 'netcom://adblocker') return 'AdBlocker Shield';
  if (url === 'netcom://vpn') return 'VPN Privacy Shield';
  if (url === 'netcom://bookmarks') return 'Bookmarks';
  if (url === 'netcom://settings') return 'Settings';
  if (url === 'netcom://export-exe') return 'Windows .EXE Builder';
  if (url.startsWith('netcom://search')) {
    const q = new URLSearchParams(url.split('?')[1] || '').get('q') || '';
    return q ? `${q} — Search` : 'NetCom Search';
  }
  return url;
}

function normalizeOmniboxInput(rawInput: string): string {
  const input = rawInput.trim();
  if (!input) return 'netcom://home';
  if (input.startsWith('netcom://')) return input;
  if (/^https?:\/\//i.test(input)) return input;
  // Detect domain-like inputs (no spaces and has a dot TLD)
  if (!/\s/.test(input) && /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(input)) {
    return `https://${input}`;
  }
  return `netcom://search?q=${encodeURIComponent(input)}`;
}

function createInitialTab(homePage: string): BrowserTab {
  const initialUrl = homePage || 'netcom://home';
  return {
    id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: initialUrl.startsWith('netcom://') ? getInternalTitle(initialUrl) : initialUrl,
    url: initialUrl,
    history: [initialUrl],
    historyIndex: 0,
    isLoading: false,
    blockedOnPage: 0,
    error: null,
    lastReloadKey: 1,
  };
}

export default function App() {
  const [settings, setSettings] = useState<BrowserSettings>(() =>
    loadStored(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  );
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    loadStoredArray(STORAGE_KEYS.bookmarks, DEFAULT_BOOKMARKS)
  );
  const [adblock, setAdblock] = useState<AdBlockConfig>(() =>
    loadStored(STORAGE_KEYS.adblock, DEFAULT_ADBLOCK)
  );
  const [vpn, setVpn] = useState<VpnConfig>(() => loadStored(STORAGE_KEYS.vpn, DEFAULT_VPN));
  const [blockedLog, setBlockedLog] = useState<BlockedLogEntry[]>([]);

  const [tabs, setTabs] = useState<BrowserTab[]>(() => [createInitialTab(settings.homePage)]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0].id);
  const [lastWebUrl, setLastWebUrl] = useState<string | null>(null);
  const [mobileTabsOpen, setMobileTabsOpen] = useState(false);

  const addressInputRef = useRef<HTMLInputElement | null>(null);

  // Persist user data
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch {}
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.adblock, JSON.stringify(adblock));
    } catch {}
  }, [adblock]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.vpn, JSON.stringify(vpn));
    } catch {}
  }, [vpn]);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const themeDef = THEMES[settings.theme];

  // Fetch metadata & ad-block report for live HTTP(S) destinations
  const fetchPageMetadata = useCallback(
    async (tabId: string, targetUrl: string) => {
      if (!/^https?:\/\//i.test(targetUrl)) return;
      setLastWebUrl(targetUrl);

      setTabs((prev) =>
        prev.map((t) =>
          t.id === tabId
            ? { ...t, isLoading: true, error: null, blockedOnPage: 0 }
            : t
        )
      );

      try {
        const params = new URLSearchParams();
        params.set('url', targetUrl);
        if (!adblock.enabled) params.set('adblock', '0');
        if (!adblock.blockAds) params.set('ads', '0');
        if (!adblock.blockTrackers) params.set('trackers', '0');
        if (!adblock.blockAnnoyances) params.set('annoyances', '0');
        if (!adblock.blockMiners) params.set('miners', '0');
        if (!adblock.cosmeticFiltering) params.set('cosmetic', '0');
        if (vpn.enabled) params.set('vpn', '1');
        if (adblock.customBlockDomains.length) params.set('customBlock', adblock.customBlockDomains.join(','));
        if (adblock.allowlistDomains.length) params.set('allowlist', adblock.allowlistDomains.join(','));

        const res = await fetch(`/api/browse?${params.toString()}`);
        const data = (await res.json()) as {
          error?: string;
          finalUrl?: string;
          title?: string;
          statusCode?: number;
          loadTimeMs?: number;
          blockedCount?: number;
          blockedItems?: Array<{ category: BlockedLogEntry['category']; target: string }>;
        };

        if (!res.ok || data.error) {
          setTabs((prev) =>
            prev.map((t) =>
              t.id === tabId
                ? {
                    ...t,
                    isLoading: false,
                    error: data.error || 'Could not reach website.',
                    title: 'Connection Error',
                  }
                : t
            )
          );
          return;
        }

        const blockedCount = data.blockedCount ?? 0;
        const pageHost = (() => {
          try {
            return new URL(data.finalUrl || targetUrl).hostname;
          } catch {
            return targetUrl;
          }
        })();

        setTabs((prev) =>
          prev.map((t) =>
            t.id === tabId
              ? {
                  ...t,
                  title: data.title || pageHost,
                  url: data.finalUrl || targetUrl,
                  isLoading: false,
                  blockedOnPage: blockedCount,
                  loadTimeMs: data.loadTimeMs,
                  statusCode: data.statusCode,
                  error: null,
                }
              : t
          )
        );

        if (blockedCount > 0) {
          setAdblock((prev) => ({
            ...prev,
            totalBlockedLifetime: prev.totalBlockedLifetime + blockedCount,
          }));
          if (Array.isArray(data.blockedItems) && data.blockedItems.length > 0) {
            const now = Date.now();
            const entries: BlockedLogEntry[] = data.blockedItems.map((item, idx) => ({
              id: `${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
              category: item.category,
              target: item.target,
              pageHost,
              timestamp: now,
            }));
            setBlockedLog((prev) => [...entries, ...prev].slice(0, 100));
          }
        }
      } catch {
        setTabs((prev) =>
          prev.map((t) =>
            t.id === tabId
              ? {
                  ...t,
                  isLoading: false,
                  error: 'Network error while fetching the requested page.',
                  title: 'Network Error',
                }
              : t
          )
        );
      }
    },
    [adblock, vpn.enabled]
  );

  // If the user's custom home page is an external HTTP URL on first load, fetch its metadata
  useEffect(() => {
    if (tabs[0] && /^https?:\/\//i.test(tabs[0].url)) {
      fetchPageMetadata(tabs[0].id, tabs[0].url);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigateTab = useCallback(
    (tabId: string, rawInput: string, pushHistory = true) => {
      const normalized = normalizeOmniboxInput(rawInput);
      const isInternal = normalized.startsWith('netcom://');

      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== tabId) return t;
          const nextHistory = pushHistory
            ? [...t.history.slice(0, t.historyIndex + 1), normalized]
            : t.history;
          const nextIndex = pushHistory ? nextHistory.length - 1 : t.historyIndex;
          return {
            ...t,
            url: normalized,
            title: isInternal ? getInternalTitle(normalized) : normalized.replace(/^https?:\/\//, ''),
            history: nextHistory,
            historyIndex: nextIndex,
            isLoading: !isInternal,
            blockedOnPage: 0,
            error: null,
            lastReloadKey: t.lastReloadKey + 1,
          };
        })
      );

      if (!isInternal) {
        fetchPageMetadata(tabId, normalized);
      }
    },
    [fetchPageMetadata]
  );

  const handleNavigateActive = useCallback(
    (rawInput: string) => {
      navigateTab(activeTab.id, rawInput, true);
    },
    [activeTab.id, navigateTab]
  );

  const handleNewTab = useCallback(() => {
    const tab = createInitialTab('netcom://home');
    setTabs((prev) => [...prev, tab]);
    setActiveTabId(tab.id);
    setMobileTabsOpen(false);
  }, []);

  const handleCloseTab = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        if (prev.length === 1) {
          const fresh = createInitialTab(settings.homePage);
          setActiveTabId(fresh.id);
          return [fresh];
        }
        const idx = prev.findIndex((t) => t.id === tabId);
        const remaining = prev.filter((t) => t.id !== tabId);
        if (tabId === activeTabId) {
          const nextTab = remaining[Math.max(0, idx - 1)] ?? remaining[0];
          setActiveTabId(nextTab.id);
        }
        return remaining;
      });
    },
    [activeTabId, settings.homePage]
  );

  const handleBack = useCallback(() => {
    if (activeTab.historyIndex <= 0) return;
    const prevIdx = activeTab.historyIndex - 1;
    const prevUrl = activeTab.history[prevIdx];
    const isInternal = prevUrl.startsWith('netcom://');

    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? {
              ...t,
              historyIndex: prevIdx,
              url: prevUrl,
              title: isInternal ? getInternalTitle(prevUrl) : prevUrl.replace(/^https?:\/\//, ''),
              isLoading: !isInternal,
              error: null,
              lastReloadKey: t.lastReloadKey + 1,
            }
          : t
      )
    );
    if (!isInternal) fetchPageMetadata(activeTab.id, prevUrl);
  }, [activeTab, fetchPageMetadata]);

  const handleForward = useCallback(() => {
    if (activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.historyIndex + 1;
    const nextUrl = activeTab.history[nextIdx];
    const isInternal = nextUrl.startsWith('netcom://');

    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? {
              ...t,
              historyIndex: nextIdx,
              url: nextUrl,
              title: isInternal ? getInternalTitle(nextUrl) : nextUrl.replace(/^https?:\/\//, ''),
              isLoading: !isInternal,
              error: null,
              lastReloadKey: t.lastReloadKey + 1,
            }
          : t
      )
    );
    if (!isInternal) fetchPageMetadata(activeTab.id, nextUrl);
  }, [activeTab, fetchPageMetadata]);

  const handleReload = useCallback(() => {
    if (activeTab.url.startsWith('netcom://')) return;
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id ? { ...t, lastReloadKey: t.lastReloadKey + 1 } : t
      )
    );
    fetchPageMetadata(activeTab.id, activeTab.url);
  }, [activeTab, fetchPageMetadata]);

  const handleGoHome = useCallback(() => {
    handleNavigateActive(settings.homePage || 'netcom://home');
  }, [handleNavigateActive, settings.homePage]);

  const isCurrentBookmarked = bookmarks.some((b) => b.url === activeTab.url);

  const handleToggleBookmark = useCallback(() => {
    if (isCurrentBookmarked) {
      setBookmarks((prev) => prev.filter((b) => b.url !== activeTab.url));
    } else {
      const nextItem: BookmarkItem = {
        id: `bm-${Date.now()}`,
        title: activeTab.title || activeTab.url,
        url: activeTab.url,
        folder: 'Bookmarks Bar',
        createdAt: Date.now(),
      };
      setBookmarks((prev) => [nextItem, ...prev]);
    }
  }, [activeTab.title, activeTab.url, isCurrentBookmarked]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        addressInputRef.current?.focus();
        addressInputRef.current?.select();
      } else if (e.altKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        handleNewTab();
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        handleBack();
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        handleForward();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBack, handleForward, handleNewTab]);

  const isCyber = settings.theme === 'cybercyan';
  const isAero = settings.theme === 'frutiger-aero';
  const isModern = settings.theme === 'modern';
  const isClassic = settings.theme === 'classic';
  const isMinimal = settings.theme === 'minimalist';

  // Compute translucent window container background so the desktop wallpaper visibly shines through transparent windows
  const windowInlineOpacityStyle = themeDef.supportsTransparency
    ? {
        backgroundColor: isCyber
          ? `rgba(6, 9, 13, ${settings.windowOpacity})`
          : isAero
          ? `rgba(232, 248, 255, ${Math.min(0.86, settings.windowOpacity)})`
          : `rgba(250, 250, 250, ${Math.max(0.78, settings.windowOpacity)})`,
      }
    : undefined;

  return (
    <div
      className={`h-screen w-screen overflow-hidden relative flex items-center justify-center ${
        settings.windowedMode ? 'md:p-3.5 lg:p-5' : 'p-0'
      } ${isClassic ? 'bg-[#008080]' : isModern ? 'bg-neutral-200' : 'bg-black'}`}
    >
      {/* Desktop Wallpaper Layer behind transparent browser window */}
      {themeDef.wallpaper && (
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <img
            src={themeDef.wallpaper}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-105"
          />
          <div
            className={`absolute inset-0 ${
              isCyber
                ? 'bg-black/25'
                : isAero
                ? 'bg-sky-400/10'
                : 'bg-white/20'
            }`}
          />
        </div>
      )}

      {/* Main NetCom Browser Window */}
      <main
        style={windowInlineOpacityStyle}
        className={`relative z-10 w-full h-full flex flex-col overflow-hidden transition-all duration-200 ${
          isCyber
            ? 'nc-cyber-glass rounded-none border border-cyan-400/45 shadow-[0_0_50px_rgba(0,240,255,0.14)]'
            : isAero
            ? 'nc-aero-glass md:rounded-2xl border border-white/80'
            : isModern
            ? 'bg-white md:rounded-xl border border-neutral-300 shadow-2xl'
            : isClassic
            ? 'nc-classic-outset rounded-none shadow-2xl'
            : isMinimal
            ? 'nc-cyber-glass md:rounded-lg border border-zinc-300/80 shadow-xl'
            : ''
        }`}
      >
        {/* Tab Strip + Window Chrome */}
        <TabStrip
          theme={settings.theme}
          tabs={tabs}
          activeTabId={activeTab.id}
          windowedMode={settings.windowedMode}
          onSelectTab={setActiveTabId}
          onCloseTab={handleCloseTab}
          onNewTab={handleNewTab}
          onToggleWindowed={() =>
            setSettings((prev) => ({ ...prev, windowedMode: !prev.windowedMode }))
          }
          onOpenInternal={handleNavigateActive}
        />

        {/* Omnibox & Controls Toolbar */}
        <Toolbar
          theme={settings.theme}
          activeTab={activeTab}
          isBookmarked={isCurrentBookmarked}
          adblock={adblock}
          vpn={vpn}
          addressInputRef={addressInputRef}
          onNavigate={handleNavigateActive}
          onBack={handleBack}
          onForward={handleForward}
          onReload={handleReload}
          onGoHome={handleGoHome}
          onToggleBookmark={handleToggleBookmark}
          onToggleAdBlockQuick={() =>
            setAdblock((prev) => ({ ...prev, enabled: !prev.enabled }))
          }
          onToggleVpnQuick={() =>
            setVpn((prev) => ({ ...prev, enabled: !prev.enabled }))
          }
          onSelectTheme={(nextTheme: ThemeId) =>
            setSettings((prev) => ({ ...prev, theme: nextTheme }))
          }
          onOpenInternal={handleNavigateActive}
        />

        {/* Optional Bookmarks Bar */}
        {settings.showBookmarksBar && !isMinimal && (
          <BookmarksBar
            theme={settings.theme}
            bookmarks={bookmarks}
            onNavigate={handleNavigateActive}
            onOpenManager={() => handleNavigateActive('netcom://bookmarks')}
          />
        )}

        {/* Active Viewport Content */}
        <div className="flex-1 min-h-0 overflow-hidden relative">
          <WebViewport
            activeTab={activeTab}
            settings={settings}
            bookmarks={bookmarks}
            adblock={adblock}
            vpn={vpn}
            blockedLog={blockedLog}
            lastWebUrl={lastWebUrl}
            onNavigate={handleNavigateActive}
            onReload={handleReload}
            onSelectTheme={(nextTheme) =>
              setSettings((prev) => ({ ...prev, theme: nextTheme }))
            }
            onUpdateSettings={setSettings}
            onResetDefaults={() => {
              setSettings(DEFAULT_SETTINGS);
              setAdblock(DEFAULT_ADBLOCK);
              setVpn(DEFAULT_VPN);
            }}
            onUpdateAdBlock={setAdblock}
            onClearBlockedLog={() => setBlockedLog([])}
            onUpdateVpn={setVpn}
            onAddBookmark={(item) =>
              setBookmarks((prev) => [
                {
                  id: `bm-${Date.now()}`,
                  title: item.title,
                  url: item.url,
                  folder: item.folder,
                  createdAt: Date.now(),
                },
                ...prev,
              ])
            }
            onDeleteBookmark={(id) =>
              setBookmarks((prev) => prev.filter((b) => b.id !== id))
            }
          />
        </div>

        {/* Mobile Bottom Bar */}
        <MobileBottomBar
          theme={settings.theme}
          canGoBack={activeTab.historyIndex > 0}
          canGoForward={activeTab.historyIndex < activeTab.history.length - 1}
          tabCount={tabs.length}
          vpnEnabled={vpn.enabled}
          onBack={handleBack}
          onForward={handleForward}
          onGoHome={handleGoHome}
          onOpenTabsDrawer={() => setMobileTabsOpen(true)}
          onOpenVpn={() => handleNavigateActive('netcom://vpn')}
        />

        {/* Mobile Tabs Overview Drawer */}
        {mobileTabsOpen && (
          <div className="sm:hidden absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col p-4 text-white">
            <div className="flex items-center justify-between pb-3 border-b border-white/15">
              <h2 className="font-display text-base font-semibold">Open Tabs ({tabs.length})</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleNewTab}
                  className="px-3 py-1.5 text-xs font-semibold bg-cyan-400 text-black flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Tab</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTabsOpen(false)}
                  aria-label="Close tabs drawer"
                  className="p-2 text-zinc-300 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto py-3 space-y-2">
              {tabs.map((tab) => {
                const active = tab.id === activeTab.id;
                return (
                  <div
                    key={tab.id}
                    onClick={() => {
                      setActiveTabId(tab.id);
                      setMobileTabsOpen(false);
                    }}
                    className={`p-3 flex items-center justify-between gap-3 border cursor-pointer ${
                      active
                        ? 'bg-cyan-400/15 border-cyan-400 text-white'
                        : 'bg-zinc-900/90 border-zinc-800 text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{tab.title}</div>
                        <div className="text-[11px] font-mono opacity-60 truncate">{tab.url}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCloseTab(tab.id);
                      }}
                      aria-label={`Close ${tab.title}`}
                      className="p-1.5 text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
