import { ExperiencePanel } from './components/ExperiencePanel';
import { VaultPanel } from './components/VaultPanel';
import { NativePage } from './components/NativePage';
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

  THEMES,
} from './data/themes';
import type {
  AdBlockConfig,
  BlockedLogEntry,
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  ThemeId,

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
  if(url==='netcom://themes')return 'Theme Studio';
  if(url==='netcom://passwords')return 'Passwords';
  if(url==='netcom://history')return 'History';if(url==='netcom://downloads')return 'Downloads';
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
  if (input.startsWith('netcom://')) return ['netcom://home','netcom://newtab','netcom://settings','netcom://bookmarks','netcom://adblocker','netcom://history','netcom://downloads','netcom://passwords','netcom://themes'].includes(input) ? input : 'netcom://home';
  if (/^https?:\/\//i.test(input)) return input;
  // Detect domain-like inputs (no spaces and has a dot TLD)
  if (!/\s/.test(input) && /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(input)) {
    return `https://${input}`;
  }
  return `https://www.google.com/search?q=${encodeURIComponent(input)}`;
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
    loadStoredArray(STORAGE_KEYS.bookmarks, DEFAULT_BOOKMARKS).filter(b => !['netcom://vpn','netcom://export-exe'].includes(b.url))
  );
  const [adblock, setAdblock] = useState<AdBlockConfig>(() =>
    loadStored(STORAGE_KEYS.adblock, DEFAULT_ADBLOCK)
  );

  const [blockedLog, setBlockedLog] = useState<BlockedLogEntry[]>([]);

  const [tabs, setTabs] = useState<BrowserTab[]>(() => [createInitialTab(settings.homePage)]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0].id);
  const [lastWebUrl, setLastWebUrl] = useState<string | null>(null);
  const [mobileTabsOpen, setMobileTabsOpen] = useState(false);

  const [setup,setSetup]=useState(()=>!localStorage.getItem('netcom_setup_v1')&&!localStorage.getItem(STORAGE_KEYS.settings));
  const [boot,setBoot]=useState(true);
  useEffect(()=>{const frame=requestAnimationFrame(()=>setBoot(false));return()=>cancelAnimationFrame(frame)},[]);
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



  const bridge = (window as any).netcom;
  useEffect(() => { bridge?.blocking(adblock); }, [adblock]);
  useEffect(() => { bridge?.appearance(settings); }, [settings]);
  useEffect(() => { return bridge?.onBlocked((entry: BlockedLogEntry) => { setBlockedLog(p => [entry,...p].slice(0,100)); setAdblock(p => ({...p,totalBlockedLifetime:p.totalBlockedLifetime+1})); }); }, []);
  useEffect(() => { return bridge?.onNewTab((url: string) => { const tab=createInitialTab(url); setTabs(p=>[...p,tab]); setActiveTabId(tab.id); }); }, []);
  const [visits,setVisits]=useState<{url:string;title:string;time:number}[]>(()=>loadStoredArray('netcom_history_v1',[]));
  const [downloads,setDownloads]=useState<any[]>([]);
  const [historyQuery,setHistoryQuery]=useState('');
  useEffect(()=>{localStorage.setItem('netcom_history_v1',JSON.stringify(visits))},[visits]);
  useEffect(()=>{bridge?.downloads().then(setDownloads);return bridge?.onDownload((d:any)=>setDownloads(prev=>[d,...prev.filter(x=>x.id!==d.id)]))},[]);
  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  useEffect(()=>{if(/^https?:/i.test(activeTab.url)&&!activeTab.isLoading)setVisits(prev=>[{url:activeTab.url,title:activeTab.title,time:Date.now()},...prev.filter(x=>x.url!==activeTab.url)].slice(0,2000))},[activeTab.url,activeTab.title,activeTab.isLoading]);
  const themeDef = THEMES[settings.theme];

  const fetchPageMetadata = useCallback((_id: string, url: string) => setLastWebUrl(url), []);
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
      if(e.isComposing || (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable=true]')))return;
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

  const custom=settings.themeColors?.[settings.theme];
  const customStyle=custom&&custom.every(c=>/^#[0-9a-f]{6}$/i.test(c))?{'--nc-bg':custom[0],'--nc-accent':custom[1],'--nc-text':custom[2],'--nc-toolbar':custom[3]} as React.CSSProperties:undefined;
  return (
    <div
      style={customStyle}
      className={`${customStyle?'nc-custom':''} h-screen w-screen overflow-hidden relative flex items-center justify-center ${
        'p-0'
      } ${isClassic ? 'bg-[#008080]' : isModern ? 'bg-neutral-200' : 'bg-transparent'}`}
    >
      {/* Desktop Wallpaper Layer behind transparent browser window */}
      {settings.windowedMode && themeDef.wallpaper && (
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
        className={`${isCyber?'nc-future':''} relative z-10 w-full h-full flex flex-col overflow-hidden transition-all duration-200 ${
          isCyber
            ? 'nc-cyber-glass rounded-none border border-cyan-400/45 shadow-[0_0_50px_rgba(0,240,255,0.14)]'
            : isAero
            ? 'nc-aero-glass rounded-none border border-white/80'
            : isModern
            ? 'bg-white rounded-none border border-neutral-300 shadow-2xl'
            : isClassic
            ? 'nc-classic-outset rounded-none shadow-2xl'
            : isMinimal
            ? 'nc-cyber-glass rounded-none border border-zinc-300/80 shadow-xl'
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

          onSelectTheme={(nextTheme: ThemeId) =>
            setSettings((prev) => ({ ...prev, theme: nextTheme }))
          }
          onOpenInternal={handleNavigateActive}
        />

        <div className="nc-manager-links" style={{color:isCyber?'#67e8f9':'#334155',background:isCyber?'#080e15':'#e5e7eb'}}><button onClick={()=>handleNavigateActive('netcom://passwords')}>Passwords</button>{activeTab.url.startsWith('https://')&&<button onClick={async()=>{const result=await bridge?.vaultList();const entries=(result?.entries||[]).filter((r:any)=>r.site===new URL(activeTab.url).origin);if(!entries.length){alert('No saved credentials for this website. Add them in Passwords.');return}const selected=entries.length===1?'0':prompt(entries.map((r:any,i:number)=>i+': '+r.username).join('\n'),'0');if(selected===null||!selected.trim())return;const choice=Number(selected);if(!Number.isInteger(choice)||!entries[choice])return;const guest=Array.from(document.querySelectorAll('webview')).find(v=>v.parentElement?.style.display==='flex') as any;if(!guest)return;const response=await bridge.vaultFill(entries[choice].id,guest.getWebContentsId());if(response?.error)alert(response.error)}}>Fill login</button>}<label style={{cursor:'pointer'}}>Import bookmarks<input hidden type="file" accept=".html,.htm" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f||f.size>10000000)return;const doc=new DOMParser().parseFromString(await f.text(),'text/html');const items=Array.from(doc.querySelectorAll('a[href]')).flatMap(a=>{try{const u=new URL(a.getAttribute('href')||'');if(!['https:','http:'].includes(u.protocol))return [];return [{id:crypto.randomUUID(),url:u.href,title:a.textContent||u.href,folder:'Imported',createdAt:Date.now()}]}catch{return []}});setBookmarks(prev=>{const seen=new Set(prev.map(b=>b.url));return [...prev,...items.filter(b=>{if(seen.has(b.url))return false;seen.add(b.url);return true})]})}}/></label><button onClick={()=>handleNavigateActive('netcom://history')}>History</button><button onClick={()=>handleNavigateActive('netcom://downloads')}>Downloads</button></div>
        {activeTab.isLoading&&<div className="nc-load-track"><div/></div>}
        <div className="nc-manager-links"><button onClick={()=>handleNavigateActive('netcom://themes')}>Theme Studio</button><button onClick={()=>setSetup(true)}>Setup</button></div>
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
        <div className="nc-content-region flex-1 min-h-0 overflow-hidden relative">
          {tabs.map(tab => <NativePage key={tab.id} tab={tab} visible={!setup&&tab.id===activeTab.id && /^https?:/i.test(tab.url)} onUpdate={(patch, navigated) => setTabs(prev => prev.map(t => { if(t.id!==tab.id || !/^https?:/i.test(t.url)) return t; if(navigated && patch.url && patch.url!==t.url) { const history=[...t.history.slice(0,t.historyIndex+1),patch.url]; return {...t,...patch,history,historyIndex:history.length-1}; } return {...t,...patch}; }))}/>)}
          {(setup||activeTab.url==='netcom://themes')&&<div className="absolute inset-0 z-30"><ExperiencePanel settings={settings} update={setSettings} setup={setup} finish={()=>{localStorage.setItem('netcom_setup_v1','1');setSetup(false)}} adEnabled={adblock.enabled} setAdEnabled={enabled=>setAdblock(p=>({...p,enabled}))}/></div>}
          {activeTab.url==='netcom://passwords'&&<VaultPanel/>}
          {activeTab.url==='netcom://history'&&<section className="nc-manager nc-enter"><h1>Browsing history</h1><input placeholder="Search history" value={historyQuery} onChange={e=>setHistoryQuery(e.target.value)}/><button onClick={()=>{if(confirm('Clear browsing history?'))setVisits([])}}>Clear history</button>{visits.filter(v=>(v.title+' '+v.url).toLowerCase().includes(historyQuery.toLowerCase())).map(v=><div className="nc-manager-row" key={v.url}><button onClick={()=>handleNavigateActive(v.url)}>{v.title}<small>{v.url}</small></button><span>{new Date(v.time).toLocaleString()}</span><button onClick={()=>setVisits(p=>p.filter(x=>x.url!==v.url))}>Remove</button></div>)}</section>}
          {activeTab.url==='netcom://downloads'&&<section className="nc-manager nc-enter"><h1>Downloads</h1>{!downloads.length&&<p>No downloads this session.</p>}{downloads.map(d=><div className="nc-manager-row" key={d.id}><div>{d.name}<small>{d.state} · {Math.round(d.received/1024)} KB</small>{d.total>0&&<progress value={d.received} max={d.total}/>}</div>{d.state==='progressing'&&<button onClick={()=>bridge?.downloadAction(d.id,'cancel')}>Cancel</button>}{d.state==='completed'&&<button onClick={()=>bridge?.downloadAction(d.id,'show')}>Show in folder</button>}</div>)}</section>}
          {activeTab.url.startsWith('netcom://') && !['netcom://history','netcom://downloads','netcom://passwords','netcom://themes'].includes(activeTab.url) && <div key={activeTab.id+activeTab.url} className="nc-enter h-full"><WebViewport
            activeTab={activeTab}
            settings={settings}
            bookmarks={bookmarks}
            adblock={adblock}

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

            }}
            onUpdateAdBlock={setAdblock}
            onClearBlockedLog={() => setBlockedLog([])}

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
          /></div>}
        </div>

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
      {boot&&<div className="nc-boot"><div className="nc-boot-brand">NetCom</div><p>Initializing browser engine</p><div className="nc-load-track"><div/></div><small>IO TechTronix © 2026</small></div>}
    </div>
  );
}
