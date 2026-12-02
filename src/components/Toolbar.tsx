import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Compass,
  Download,
  Home,
  Lock,
  Palette,
  RotateCw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  ShieldOff,
  Star,
} from 'lucide-react';
import { THEME_LIST } from '../data/themes';
import type { AdBlockConfig, BrowserTab, ThemeId, VpnConfig } from '../types/browser';

interface ToolbarProps {
  theme: ThemeId;
  activeTab: BrowserTab;
  isBookmarked: boolean;
  adblock: AdBlockConfig;
  vpn: VpnConfig;
  addressInputRef: React.RefObject<HTMLInputElement | null>;
  onNavigate: (input: string) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onGoHome: () => void;
  onToggleBookmark: () => void;
  onToggleAdBlockQuick: () => void;
  onToggleVpnQuick: () => void;
  onSelectTheme: (theme: ThemeId) => void;
  onOpenInternal: (url: string) => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  theme,
  activeTab,
  isBookmarked,
  adblock,
  vpn,
  addressInputRef,
  onNavigate,
  onBack,
  onForward,
  onReload,
  onGoHome,
  onToggleBookmark,
  onToggleAdBlockQuick,
  onToggleVpnQuick,
  onSelectTheme,
  onOpenInternal,
}) => {
  const [urlValue, setUrlValue] = useState(activeTab.url);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setUrlValue(activeTab.url);
  }, [activeTab.id, activeTab.url]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.history.length - 1;

  const isCyber = theme === 'cybercyan';
  const isAero = theme === 'frutiger-aero';
  const isModern = theme === 'modern';
  const isClassic = theme === 'classic';
  const isMinimal = theme === 'minimalist';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (urlValue.trim()) {
      onNavigate(urlValue.trim());
    }
  };

  const navBtnClass = (disabled?: boolean) => {
    if (isClassic) {
      return `nc-classic-outset px-2 py-1 text-xs flex items-center gap-1 text-black cursor-pointer ${
        disabled ? 'opacity-45 pointer-events-none' : ''
      }`;
    }
    if (isCyber) {
      return `h-8 w-8 flex items-center justify-center transition-colors rounded-none border border-transparent ${
        disabled
          ? 'text-zinc-600 cursor-not-allowed'
          : 'text-zinc-300 hover:text-cyan-400 hover:bg-cyan-400/10 hover:border-cyan-400/35 cursor-pointer'
      }`;
    }
    if (isAero) {
      return `h-8 w-8 flex items-center justify-center rounded-full transition-all ${
        disabled
          ? 'text-sky-900/30 cursor-not-allowed'
          : 'nc-aero-btn text-sky-950 cursor-pointer'
      }`;
    }
    if (isModern) {
      return `h-8 w-8 flex items-center justify-center rounded-full transition-colors ${
        disabled
          ? 'text-neutral-300 cursor-not-allowed'
          : 'text-neutral-700 hover:bg-neutral-200/80 cursor-pointer'
      }`;
    }
    return `h-8 w-8 flex items-center justify-center rounded-md transition-colors ${
      disabled ? 'text-zinc-300 cursor-not-allowed' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer'
    }`;
  };

  return (
    <div
      className={`shrink-0 px-2.5 py-1.5 flex items-center gap-2 relative z-30 ${
        isCyber
          ? 'bg-zinc-950/88 border-b border-cyan-400/25 text-white'
          : isAero
          ? 'bg-white/65 border-b border-sky-200/80 text-sky-950 backdrop-blur-md'
          : isModern
          ? 'bg-white border-b border-neutral-200 text-neutral-900'
          : isClassic
          ? 'bg-[#c0c0c0] border-b-2 border-[#808080] text-black'
          : 'bg-white/95 border-b border-zinc-200 text-zinc-900'
      }`}
    >
      {/* Navigation controls */}
      <div className="hidden sm:flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onBack}
          disabled={!canGoBack}
          title="Back"
          aria-label="Back"
          className={navBtnClass(!canGoBack)}
        >
          <ArrowLeft className="w-4 h-4" />
          {isClassic && <span className="hidden lg:inline">Back</span>}
        </button>
        <button
          type="button"
          onClick={onForward}
          disabled={!canGoForward}
          title="Forward"
          aria-label="Forward"
          className={navBtnClass(!canGoForward)}
        >
          <ArrowRight className="w-4 h-4" />
          {isClassic && <span className="hidden lg:inline">Fwd</span>}
        </button>
        <button
          type="button"
          onClick={onReload}
          title="Reload"
          aria-label="Reload page"
          className={navBtnClass(false)}
        >
          <RotateCw className={`w-3.5 h-3.5 ${activeTab.isLoading ? 'animate-spin' : ''}`} />
          {isClassic && <span className="hidden lg:inline">Reload</span>}
        </button>
        <button
          type="button"
          onClick={onGoHome}
          title="Home Page"
          aria-label="Go to Home Page"
          className={navBtnClass(false)}
        >
          <Home className="w-4 h-4" />
          {isClassic && <span className="hidden lg:inline">Home</span>}
        </button>
      </div>

      {/* Omnibox / Location Bar */}
      <form onSubmit={handleSubmit} className="flex-1 flex items-center gap-1.5 min-w-0">
        {isClassic && (
          <span className="text-xs font-bold text-black shrink-0 hidden md:inline">Location:</span>
        )}
        <div
          className={`flex-1 flex items-center gap-2 px-2.5 h-9 min-w-0 transition-all ${
            isCyber
              ? 'bg-black/75 border border-zinc-700 focus-within:border-cyan-400 rounded-none'
              : isAero
              ? 'bg-white/90 border border-sky-300/90 focus-within:border-sky-500 rounded-full shadow-inner'
              : isModern
              ? 'bg-[#f1f3f4] border border-transparent focus-within:bg-white focus-within:border-blue-500 focus-within:shadow-sm rounded-full'
              : isClassic
              ? 'nc-classic-inset rounded-none h-7'
              : 'bg-zinc-100/80 border border-zinc-200 focus-within:bg-white focus-within:border-zinc-400 rounded-md'
          }`}
        >
          <span className="shrink-0 flex items-center" title={vpn.enabled ? 'Encrypted VPN Privacy Relay Active' : 'Standard HTTPS'}>
            {activeTab.url.startsWith('netcom://') ? (
              <Search className={`w-3.5 h-3.5 ${isCyber ? 'text-cyan-400' : 'text-neutral-500'}`} />
            ) : (
              <Lock
                className={`w-3.5 h-3.5 ${
                  vpn.enabled
                    ? isCyber
                      ? 'text-cyan-400'
                      : 'text-emerald-600'
                    : isCyber
                    ? 'text-zinc-400'
                    : 'text-neutral-500'
                }`}
              />
            )}
          </span>
          <input
            ref={addressInputRef}
            type="text"
            value={urlValue}
            onChange={(e) => setUrlValue(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            placeholder="Search the web or enter URL (e.g. wikipedia.org)..."
            aria-label="Address bar"
            className={`flex-1 bg-transparent outline-none text-xs sm:text-sm min-w-0 font-mono ${
              isCyber ? 'text-white placeholder:text-zinc-500' : 'text-neutral-900 placeholder:text-neutral-400'
            }`}
          />
          <button
            type="button"
            onClick={onToggleBookmark}
            title={isBookmarked ? 'Remove Bookmark' : 'Bookmark This Page'}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
            className={`p-1 transition-colors cursor-pointer shrink-0 ${
              isBookmarked
                ? isCyber
                  ? 'text-cyan-400'
                  : 'text-amber-500'
                : isCyber
                ? 'text-zinc-500 hover:text-zinc-200'
                : 'text-neutral-400 hover:text-neutral-700'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>
      </form>

      {/* Right Utility Controls: AdBlocker, VPN, Theme Switcher, .EXE Export, Settings */}
      <div className="flex items-center gap-1 shrink-0">
        {/* Built-in AdBlocker Button */}
        <button
          type="button"
          onClick={() => onOpenInternal('netcom://adblocker')}
          onContextMenu={(e) => {
            e.preventDefault();
            onToggleAdBlockQuick();
          }}
          title="AdBlocker Shield (Click to manage, right-click to toggle)"
          className={`h-8 px-2 flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            isClassic
              ? 'nc-classic-outset text-black'
              : isCyber
              ? adblock.enabled
                ? 'bg-cyan-400/12 border border-cyan-400/45 text-cyan-300 hover:bg-cyan-400/20 rounded-none'
                : 'bg-zinc-900 border border-zinc-700 text-zinc-400 hover:text-white rounded-none'
              : isAero
              ? 'nc-aero-btn rounded-full text-sky-950'
              : isModern
              ? adblock.enabled
                ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-full'
                : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200 rounded-full'
              : 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200 rounded-md'
          }`}
        >
          {adblock.enabled ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldOff className="w-3.5 h-3.5" />}
          <span className="font-mono tabular-nums text-[11px]">{activeTab.blockedOnPage}</span>
        </button>

        {/* Built-in VPN Integration Button */}
        <button
          type="button"
          onClick={() => onOpenInternal('netcom://vpn')}
          onContextMenu={(e) => {
            e.preventDefault();
            onToggleVpnQuick();
          }}
          title="NetCom VPN Privacy Shield (Click to configure, right-click to toggle)"
          className={`h-8 px-2 flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            isClassic
              ? 'nc-classic-outset text-black'
              : isCyber
              ? vpn.enabled
                ? 'bg-white text-black border border-white hover:bg-cyan-300 hover:border-cyan-300 rounded-none font-semibold'
                : 'bg-zinc-900 border border-zinc-700 text-zinc-400 hover:text-white rounded-none'
              : isAero
              ? vpn.enabled
                ? 'bg-emerald-500/85 text-white border border-white/70 rounded-full shadow-sm hover:bg-emerald-500'
                : 'nc-aero-btn rounded-full text-sky-950'
              : isModern
              ? vpn.enabled
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 rounded-full'
                : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 rounded-full'
              : vpn.enabled
              ? 'bg-zinc-900 text-white hover:bg-zinc-800 rounded-md'
              : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 rounded-md'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{vpn.enabled ? 'VPN On' : 'VPN Off'}</span>
        </button>

        {/* Theme Quick Picker */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setThemeMenuOpen((prev) => !prev)}
            title="Switch NetCom Theme"
            aria-label="Switch theme"
            className={navBtnClass(false)}
          >
            <Palette className="w-4 h-4" />
          </button>

          {themeMenuOpen && (
            <div
              className={`absolute right-0 mt-1.5 w-64 p-2 z-50 shadow-2xl ${
                isCyber
                  ? 'bg-zinc-950/95 border border-cyan-400/45 text-white rounded-none backdrop-blur-xl'
                  : isClassic
                  ? 'nc-classic-outset text-black rounded-none'
                  : 'bg-white border border-zinc-200 text-zinc-900 rounded-lg'
              }`}
            >
              <div className="px-2 py-1.5 text-xs font-semibold opacity-70 border-b border-current/10 mb-1">
                Select Browser Theme
              </div>
              {THEME_LIST.map((item) => {
                const selected = item.id === theme;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTheme(item.id);
                      setThemeMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                      isCyber
                        ? selected
                          ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/40'
                          : 'hover:bg-zinc-900 text-zinc-200'
                        : isClassic
                        ? selected
                          ? 'bg-[#000080] text-white'
                          : 'hover:bg-[#dfdfdf] text-black'
                        : selected
                        ? 'bg-sky-50 text-sky-900 font-semibold rounded-md'
                        : 'hover:bg-zinc-100 rounded-md'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{item.name}</div>
                      <div className="text-[11px] opacity-65 truncate">{item.tagline}</div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {item.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="w-2.5 h-2.5 border border-black/25 inline-block"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bookmarks Manager Shortcut (Desktop) */}
        <button
          type="button"
          onClick={() => onOpenInternal('netcom://bookmarks')}
          title="Bookmarks Manager"
          aria-label="Open Bookmarks Manager"
          className={`hidden lg:flex ${navBtnClass(false)}`}
        >
          <Bookmark className="w-4 h-4" />
        </button>

        {/* Windows .EXE Builder Shortcut (Desktop) */}
        <button
          type="button"
          onClick={() => onOpenInternal('netcom://export-exe')}
          title="Export NetCom Windows .EXE Build Kit"
          className={`hidden xl:flex h-8 px-2.5 items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            isClassic
              ? 'nc-classic-outset text-black'
              : isCyber
              ? 'bg-zinc-900/90 border border-zinc-700 hover:border-cyan-400 text-zinc-200 hover:text-cyan-300 rounded-none'
              : isAero
              ? 'nc-aero-btn rounded-full text-sky-950'
              : isModern
              ? 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-full'
              : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-md'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span>.EXE</span>
        </button>

        {/* Settings Button */}
        <button
          type="button"
          onClick={() => onOpenInternal('netcom://settings')}
          title="NetCom Settings"
          aria-label="Open Settings"
          className={navBtnClass(false)}
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Classic Netscape Navigator Throbber Emblem */}
        {isClassic && (
          <div
            title="NetCom Navigator Engine"
            className="hidden sm:flex w-8 h-8 bg-[#000040] border-2 border-[#808080] items-center justify-center text-cyan-300 shrink-0 ml-1"
          >
            <Compass className={`w-5 h-5 ${activeTab.isLoading ? 'animate-spin' : ''}`} />
          </div>
        )}
      </div>
    </div>
  );
};
