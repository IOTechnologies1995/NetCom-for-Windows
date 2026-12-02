import React, { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Download,
  Globe,
  Palette,
  Search,
  Settings,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { ASSETS, THEME_LIST, VPN_REGIONS } from '../data/themes';
import type { AdBlockConfig, BookmarkItem, BrowserSettings, ThemeId, VpnConfig } from '../types/browser';

interface NewTabPageProps {
  settings: BrowserSettings;
  bookmarks: BookmarkItem[];
  adblock: AdBlockConfig;
  vpn: VpnConfig;
  onNavigate: (urlOrQuery: string) => void;
  onSelectTheme: (theme: ThemeId) => void;
}

export const NewTabPage: React.FC<NewTabPageProps> = ({
  settings,
  bookmarks,
  adblock,
  vpn,
  onNavigate,
  onSelectTheme,
}) => {
  const [query, setQuery] = useState('');
  const theme = settings.theme;
  const isCyber = theme === 'cybercyan';
  const isAero = theme === 'frutiger-aero';
  const isModern = theme === 'modern';
  const isClassic = theme === 'classic';
  const isMinimal = theme === 'minimalist';

  const activeRegion = VPN_REGIONS.find((r) => r.id === vpn.regionId) ?? VPN_REGIONS[0];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onNavigate(query.trim());
    }
  };

  const quickBookmarks = bookmarks.slice(0, 6);

  return (
    <div
      className={`h-full w-full overflow-y-auto px-5 sm:px-10 py-8 sm:py-12 ${
        isCyber
          ? 'bg-zinc-950/62 text-white nc-cyber-grid'
          : isAero
          ? 'bg-white/38 text-sky-950 backdrop-blur-md'
          : isModern
          ? 'bg-white text-neutral-900'
          : isClassic
          ? 'bg-[#e6e6e6] text-black'
          : 'bg-white/80 text-zinc-900 backdrop-blur-sm'
      }`}
    >
      <div className="max-w-4xl mx-auto flex flex-col gap-10">
        {/* Hero Brand & Search Anchor */}
        <section className="flex flex-col items-center text-center pt-2 sm:pt-6">
          <div className="flex items-center gap-3.5 mb-5">
            <img
              src={ASSETS.logoIcon}
              alt="NetCom Emblem"
              referrerPolicy="no-referrer"
              className={`w-12 h-12 object-cover ${
                isCyber
                  ? 'rounded-none border border-cyan-400/60'
                  : isAero
                  ? 'rounded-2xl shadow-md border-2 border-white'
                  : isClassic
                  ? 'border-2 border-[#808080]'
                  : 'rounded-lg'
              }`}
            />
            <div className="text-left">
              <h1
                className={`font-display text-3xl sm:text-4xl font-bold tracking-tight ${
                  isCyber ? 'text-white' : isAero ? 'text-sky-950' : isClassic ? 'text-[#000080]' : 'text-neutral-900'
                }`}
              >
                NetCom
              </h1>
              <p
                className={`text-xs sm:text-sm ${
                  isCyber ? 'text-zinc-400' : isAero ? 'text-sky-900/80' : 'text-neutral-500'
                }`}
              >
                Chromium-based Windows &amp; mobile browser
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="w-full max-w-2xl">
            <div
              className={`flex items-center gap-3 px-4 h-13 transition-all ${
                isCyber
                  ? 'bg-black/80 border border-cyan-400/45 focus-within:border-cyan-400 rounded-none'
                  : isAero
                  ? 'bg-white/90 border-2 border-white shadow-lg focus-within:border-sky-400 rounded-full'
                  : isModern
                  ? 'bg-white border border-neutral-300 shadow-sm focus-within:border-blue-500 rounded-full'
                  : isClassic
                  ? 'nc-classic-inset rounded-none h-11'
                  : 'bg-white border border-zinc-300 focus-within:border-zinc-900 rounded-md'
              }`}
            >
              <Search className={`w-4 h-4 shrink-0 ${isCyber ? 'text-cyan-400' : 'text-neutral-400'}`} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search the web or enter a URL like wikipedia.org or news.ycombinator.com"
                className={`flex-1 bg-transparent outline-none text-sm sm:text-base min-w-0 ${
                  isCyber ? 'text-white placeholder:text-zinc-500' : 'text-neutral-900 placeholder:text-neutral-400'
                }`}
              />
              <button
                type="submit"
                className={`px-4 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isCyber
                    ? 'bg-cyan-400 text-black hover:bg-white rounded-none'
                    : isAero
                    ? 'bg-sky-600 text-white hover:bg-sky-700 rounded-full'
                    : isModern
                    ? 'bg-blue-600 text-white hover:bg-blue-700 rounded-full'
                    : isClassic
                    ? 'nc-classic-outset text-black'
                    : 'bg-zinc-900 text-white hover:bg-zinc-700 rounded-md'
                }`}
              >
                <span>Go</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>

          {/* Quiet Privacy Summary Line (Zero-Pill discipline) */}
          <div
            className={`mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs ${
              isCyber ? 'text-zinc-400' : isAero ? 'text-sky-950/80' : 'text-neutral-500'
            }`}
          >
            <span>
              AdBlocker:{' '}
              <strong className={isCyber ? 'text-cyan-400 font-mono tabular-nums' : 'font-mono tabular-nums'}>
                {adblock.enabled ? `Active (${adblock.totalBlockedLifetime} blocked)` : 'Paused'}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              VPN Shield:{' '}
              <strong className={isCyber ? 'text-white' : ''}>
                {vpn.enabled ? `Protected (${activeRegion.city})` : 'Direct'}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Home Page: <strong className="font-mono">{settings.homePage}</strong>
            </span>
          </div>
        </section>

        {/* Speed Dial Bookmarks */}
        <section>
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-display text-sm font-semibold tracking-tight">Speed Dial &amp; Bookmarks</h2>
            <button
              type="button"
              onClick={() => onNavigate('netcom://bookmarks')}
              className={`text-xs font-medium cursor-pointer transition-colors ${
                isCyber ? 'text-cyan-400 hover:text-white' : 'text-sky-700 hover:underline'
              }`}
            >
              Manage Bookmarks
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {quickBookmarks.map((bm) => (
              <button
                key={bm.id}
                type="button"
                onClick={() => onNavigate(bm.url)}
                className={`group text-left p-4 transition-all cursor-pointer flex items-start gap-3 ${
                  isCyber
                    ? 'bg-black/65 border border-zinc-800 hover:border-cyan-400/70 rounded-none'
                    : isAero
                    ? 'bg-white/75 border border-white hover:bg-white/95 rounded-xl shadow-sm'
                    : isModern
                    ? 'bg-neutral-50 border border-neutral-200 hover:bg-neutral-100 rounded-xl'
                    : isClassic
                    ? 'nc-classic-outset text-black'
                    : 'bg-white border border-zinc-200 hover:border-zinc-400 rounded-md'
                }`}
              >
                <div
                  className={`w-8 h-8 flex items-center justify-center shrink-0 ${
                    isCyber
                      ? 'bg-zinc-900 border border-zinc-700 group-hover:border-cyan-400 text-cyan-400 rounded-none'
                      : isAero
                      ? 'bg-sky-100 text-sky-700 rounded-lg'
                      : isClassic
                      ? 'bg-[#000080] text-white'
                      : 'bg-zinc-100 text-zinc-700 rounded-md'
                  }`}
                >
                  {bm.url === 'netcom://export-exe' ? (
                    <Download className="w-4 h-4" />
                  ) : (
                    <Globe className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">{bm.title}</div>
                  <div className="text-xs opacity-60 truncate font-mono mt-0.5">{bm.url.replace(/^https?:\/\//, '')}</div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Instant 5-Theme Switcher Strip */}
        <section>
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-display text-sm font-semibold tracking-tight flex items-center gap-2">
              <Palette className="w-4 h-4 opacity-75" />
              <span>Browser Themes</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('netcom://settings')}
              className={`text-xs font-medium cursor-pointer transition-colors ${
                isCyber ? 'text-cyan-400 hover:text-white' : 'text-sky-700 hover:underline'
              }`}
            >
              Transparency &amp; Home Settings
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {THEME_LIST.map((item) => {
              const selected = item.id === theme;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTheme(item.id)}
                  className={`p-3 text-left transition-all cursor-pointer ${
                    isCyber
                      ? selected
                        ? 'bg-cyan-400/15 border border-cyan-400 text-white rounded-none'
                        : 'bg-black/60 border border-zinc-800 hover:border-zinc-500 text-zinc-300 rounded-none'
                      : isAero
                      ? selected
                        ? 'bg-white border-2 border-sky-500 rounded-xl shadow-md'
                        : 'bg-white/65 border border-white hover:bg-white/90 rounded-xl'
                      : isClassic
                      ? selected
                        ? 'bg-[#000080] text-white border-2 border-white'
                        : 'nc-classic-outset text-black'
                      : selected
                      ? 'bg-zinc-900 text-white border border-zinc-900 rounded-lg'
                      : 'bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg'
                  }`}
                >
                  <div className="flex items-center gap-1 mb-2">
                    {item.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-2.5 flex-1 border border-black/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="text-xs font-semibold truncate">{item.name}</div>
                  <div className="text-[11px] opacity-65 truncate mt-0.5">{item.sharpCorners ? 'Sharp' : 'Rounded'}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Core NetCom Tools Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-4">
          <button
            type="button"
            onClick={() => onNavigate('netcom://adblocker')}
            className={`p-4 text-left transition-all cursor-pointer ${
              isCyber
                ? 'bg-black/65 border border-zinc-800 hover:border-cyan-400/60 rounded-none'
                : isAero
                ? 'bg-white/75 border border-white hover:bg-white/95 rounded-xl'
                : isClassic
                ? 'nc-classic-outset text-black'
                : 'bg-zinc-50 border border-zinc-200 hover:border-zinc-400 rounded-lg'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold mb-1">
              <ShieldCheck className={`w-4 h-4 ${isCyber ? 'text-cyan-400' : 'text-emerald-600'}`} />
              <span>Built-in AdBlocker</span>
            </div>
            <p className="text-xs opacity-70 leading-relaxed">
              Manage EasyList ad, tracker, and crypto-miner filters plus site allowlists.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('netcom://vpn')}
            className={`p-4 text-left transition-all cursor-pointer ${
              isCyber
                ? 'bg-black/65 border border-zinc-800 hover:border-cyan-400/60 rounded-none'
                : isAero
                ? 'bg-white/75 border border-white hover:bg-white/95 rounded-xl'
                : isClassic
                ? 'nc-classic-outset text-black'
                : 'bg-zinc-50 border border-zinc-200 hover:border-zinc-400 rounded-lg'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold mb-1">
              <Shield className={`w-4 h-4 ${isCyber ? 'text-cyan-400' : 'text-sky-600'}`} />
              <span>VPN &amp; Privacy Relay</span>
            </div>
            <p className="text-xs opacity-70 leading-relaxed">
              Configure privacy relay, custom SOCKS5/HTTPS proxy, or WireGuard .conf files.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('netcom://export-exe')}
            className={`p-4 text-left transition-all cursor-pointer ${
              isCyber
                ? 'bg-cyan-400/10 border border-cyan-400/50 hover:bg-cyan-400/20 rounded-none'
                : isAero
                ? 'bg-sky-50/90 border border-sky-300 hover:bg-white rounded-xl'
                : isClassic
                ? 'nc-classic-outset text-black'
                : 'bg-zinc-900 text-white hover:bg-zinc-800 rounded-lg'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold mb-1">
              <Download className={`w-4 h-4 ${isCyber ? 'text-cyan-400' : ''}`} />
              <span>Windows .EXE Kit</span>
            </div>
            <p className="text-xs opacity-75 leading-relaxed">
              Export NetCom as a real Chromium Electron project with 1-click Windows .exe build.
            </p>
          </button>
        </section>

        {/* Quiet minimal footer shortcuts */}
        {!isMinimal && (
          <div className="flex items-center justify-between text-xs opacity-60 pt-2 border-t border-current/10">
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => onNavigate('netcom://bookmarks')} className="hover:opacity-100 flex items-center gap-1 cursor-pointer">
                <Bookmark className="w-3.5 h-3.5" />
                <span>Bookmarks</span>
              </button>
              <button type="button" onClick={() => onNavigate('netcom://settings')} className="hover:opacity-100 flex items-center gap-1 cursor-pointer">
                <Settings className="w-3.5 h-3.5" />
                <span>Settings</span>
              </button>
            </div>
            <span>NetCom Chromium Workspace</span>
          </div>
        )}
      </div>
    </div>
  );
};
