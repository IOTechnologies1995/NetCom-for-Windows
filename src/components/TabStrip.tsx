import React from 'react';
import { Globe, Maximize2, Minimize2, Minus, Plus, Shield, X } from 'lucide-react';
import { ASSETS } from '../data/themes';
import type { BrowserTab, ThemeId } from '../types/browser';

interface TabStripProps {
  theme: ThemeId;
  tabs: BrowserTab[];
  activeTabId: string;
  windowedMode: boolean;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  onToggleWindowed: () => void;
  onOpenInternal: (url: string) => void;
}

export const TabStrip: React.FC<TabStripProps> = ({
  theme,
  tabs,
  activeTabId,
  windowedMode,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onToggleWindowed,
  onOpenInternal,
}) => {
  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  const isCyber = theme === 'cybercyan';
  const isAero = theme === 'frutiger-aero';
  const isModern = theme === 'modern';
  const isClassic = theme === 'classic';
  const isMinimal = theme === 'minimalist';

  if (isClassic) {
    return (
      <div className="select-none shrink-0">
        {/* Classic Win98 / Netscape Title Bar */}
        <div className="nc-classic-titlebar flex items-center justify-between px-2 py-1 text-white">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={ASSETS.logoIcon}
              alt="NetCom"
              referrerPolicy="no-referrer"
              className="w-4 h-4 object-cover border border-white/40 shrink-0"
            />
            <span className="text-xs font-bold tracking-tight truncate">
              NetCom Navigator — [{activeTab?.title || 'Start Page'}]
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleWindowed}
              title={windowedMode ? 'Maximize Window' : 'Restore Window'}
              className="nc-classic-outset w-5 h-5 flex items-center justify-center text-black text-[10px] font-bold cursor-pointer"
            >
              {windowedMode ? <Maximize2 className="w-2.5 h-2.5" /> : <Minimize2 className="w-2.5 h-2.5" />}
            </button>
            <button
              type="button"
              onClick={() => onCloseTab(activeTabId)}
              title="Close Active Tab"
              className="nc-classic-outset w-5 h-5 flex items-center justify-center text-black text-[10px] font-bold cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Classic Netscape Menu Bar */}
        <div className="bg-[#c0c0c0] border-b border-[#808080] px-2 py-0.5 flex items-center justify-between text-xs text-black">
          <div className="flex items-center gap-3 overflow-x-auto">
            <button type="button" onClick={onNewTab} className="hover:bg-[#000080] hover:text-white px-1.5 py-0.5 cursor-pointer whitespace-nowrap">
              <span className="underline">F</span>ile
            </button>
            <button type="button" onClick={() => onOpenInternal('netcom://settings')} className="hover:bg-[#000080] hover:text-white px-1.5 py-0.5 cursor-pointer whitespace-nowrap">
              <span className="underline">E</span>dit
            </button>
            <button type="button" onClick={() => onOpenInternal('netcom://bookmarks')} className="hover:bg-[#000080] hover:text-white px-1.5 py-0.5 cursor-pointer whitespace-nowrap">
              <span className="underline">B</span>ookmarks
            </button>
            <button type="button" onClick={() => onOpenInternal('netcom://adblocker')} className="hover:bg-[#000080] hover:text-white px-1.5 py-0.5 cursor-pointer whitespace-nowrap">
              <span className="underline">S</span>ecurity
            </button>
            <button type="button" onClick={() => onOpenInternal('netcom://vpn')} className="hover:bg-[#000080] hover:text-white px-1.5 py-0.5 cursor-pointer whitespace-nowrap">
              <span className="underline">C</span>ommunicator
            </button>
            <button type="button" onClick={() => onOpenInternal('netcom://export-exe')} className="hover:bg-[#000080] hover:text-white px-1.5 py-0.5 cursor-pointer whitespace-nowrap">
              <span className="underline">H</span>elp &amp; .EXE
            </button>
          </div>
        </div>

        {/* Classic Tab Strip */}
        <div className="bg-[#c0c0c0] border-b border-[#808080] px-1.5 pt-1 flex items-end gap-1 overflow-x-auto">
          {tabs.map((tab) => {
            const active = tab.id === activeTabId;
            return (
              <div
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className={`group flex items-center gap-1.5 px-2.5 py-1 text-xs cursor-pointer max-w-[190px] min-w-[100px] ${
                  active
                    ? 'bg-[#dfdfdf] text-black font-semibold border-t-2 border-l-2 border-r-2 border-t-white border-l-white border-r-[#404040] -mb-px pb-1.5'
                    : 'bg-[#b2b2b2] text-neutral-800 border-t border-l border-r border-[#808080] hover:bg-[#c8c8c8]'
                }`}
              >
                <Globe className="w-3 h-3 shrink-0 text-[#000080]" />
                <span className="truncate flex-1">{tab.title}</span>
                {tabs.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(tab.id);
                    }}
                    className="p-0.5 hover:bg-[#000080] hover:text-white cursor-pointer"
                    aria-label={`Close ${tab.title}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={onNewTab}
            title="New Tab"
            className="nc-classic-outset px-2 py-0.5 mb-0.5 text-xs font-bold text-black cursor-pointer shrink-0"
          >
            +
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`select-none shrink-0 flex items-end justify-between gap-2 px-2 pt-1.5 ${
        isCyber
          ? 'bg-black/55 border-b border-cyan-400/25 text-zinc-200'
          : isAero
          ? 'bg-sky-200/35 border-b border-white/60 text-sky-950'
          : isModern
          ? 'bg-[#dee1e6] border-b border-neutral-300 text-neutral-800'
          : 'bg-white/75 border-b border-zinc-200 text-zinc-700'
      }`}
    >
      {/* Left: Brand emblem + Tabs */}
      <div className="flex items-end gap-1 min-w-0 flex-1 overflow-x-auto">
        {/* NetCom Emblem */}
        <button
          type="button"
          onClick={() => onOpenInternal('netcom://home')}
          title="NetCom Home"
          className={`flex items-center gap-2 px-2.5 pb-2 pt-1 shrink-0 cursor-pointer transition-colors ${
            isCyber
              ? 'text-cyan-400 hover:text-white'
              : isAero
              ? 'text-sky-900 hover:text-sky-700'
              : isModern
              ? 'text-neutral-700 hover:text-neutral-950'
              : 'text-zinc-800 hover:text-black'
          }`}
        >
          <img
            src={ASSETS.logoIcon}
            alt="NetCom"
            referrerPolicy="no-referrer"
            className={`w-5 h-5 object-cover shrink-0 ${
              isCyber ? 'rounded-none border border-cyan-400/50' : isAero ? 'rounded-full shadow-sm' : 'rounded-sm'
            }`}
          />
          <span className="font-display font-bold text-xs tracking-wider hidden sm:inline whitespace-nowrap">
            NetCom
          </span>
        </button>

        {/* Tabs */}
        <div className="flex items-end gap-1 min-w-0 flex-1 overflow-x-auto">
          {tabs.map((tab) => {
            const active = tab.id === activeTabId;
            return (
              <div
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                role="tab"
                aria-selected={active}
                className={`group relative flex items-center gap-2 px-3 py-2 text-xs cursor-pointer transition-all duration-150 min-w-[110px] max-w-[210px] shrink-0 ${
                  isCyber
                    ? active
                      ? 'bg-zinc-950/90 text-white border-t-2 border-t-cyan-400 border-x border-x-cyan-400/35 rounded-none'
                      : 'bg-zinc-900/45 text-zinc-400 border-t border-x border-zinc-800/80 hover:bg-zinc-900/75 hover:text-zinc-200 rounded-none'
                    : isAero
                    ? active
                      ? 'bg-white/85 text-sky-950 font-medium rounded-t-xl border-t border-x border-white shadow-sm'
                      : 'bg-white/35 text-sky-900/80 hover:bg-white/55 rounded-t-xl border-t border-x border-white/40'
                    : isModern
                    ? active
                      ? 'bg-white text-neutral-900 font-medium rounded-t-lg shadow-[0_-1px_2px_rgba(0,0,0,0.06)]'
                      : 'bg-transparent text-neutral-600 hover:bg-neutral-300/60 rounded-t-lg'
                    : isMinimal
                    ? active
                      ? 'bg-white text-zinc-950 font-medium border-t border-x border-zinc-200 rounded-t-md'
                      : 'bg-transparent text-zinc-500 hover:text-zinc-900 rounded-t-md'
                    : ''
                }`}
              >
                {tab.url.startsWith('netcom://') ? (
                  <Shield
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isCyber ? 'text-cyan-400' : isAero ? 'text-sky-600' : isModern ? 'text-blue-600' : 'text-zinc-600'
                    }`}
                  />
                ) : (
                  <Globe
                    className={`w-3.5 h-3.5 shrink-0 ${
                      tab.isLoading
                        ? 'animate-spin text-cyan-400'
                        : isCyber
                        ? 'text-zinc-400'
                        : 'text-neutral-500'
                    }`}
                  />
                )}
                <span className="truncate flex-1">{tab.title || 'New Tab'}</span>
                {tabs.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(tab.id);
                    }}
                    aria-label={`Close ${tab.title}`}
                    className={`p-0.5 transition-colors cursor-pointer shrink-0 ${
                      isCyber
                        ? 'hover:bg-cyan-400/20 hover:text-cyan-300 rounded-none'
                        : 'hover:bg-black/10 rounded-full'
                    }`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

          {/* New Tab Button */}
          <button
            type="button"
            onClick={onNewTab}
            title="New Tab (Alt+T)"
            aria-label="Open new tab"
            className={`mb-1.5 ml-0.5 p-1.5 transition-colors cursor-pointer shrink-0 ${
              isCyber
                ? 'text-zinc-400 hover:text-cyan-400 hover:bg-cyan-400/10 border border-transparent hover:border-cyan-400/30 rounded-none'
                : isAero
                ? 'nc-aero-btn rounded-full text-sky-900'
                : isModern
                ? 'text-neutral-600 hover:bg-neutral-300/70 rounded-full'
                : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 rounded-md'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Right: Windows Desktop Frame Controls (Desktop only) */}
      <div className="hidden md:flex items-center pb-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleWindowed}
          title={windowedMode ? 'Expand to Full Screen' : 'Show Transparent Desktop Frame'}
          aria-label="Toggle windowed frame"
          className={`h-7 px-2.5 flex items-center justify-center transition-colors cursor-pointer ${
            isCyber
              ? 'text-zinc-400 hover:text-white hover:bg-zinc-800/80 rounded-none'
              : isAero
              ? 'text-sky-900 hover:bg-white/60 rounded-md'
              : 'text-neutral-600 hover:bg-black/10 rounded-md'
          }`}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleWindowed}
          title={windowedMode ? 'Maximize' : 'Restore Window'}
          aria-label="Maximize or restore window"
          className={`h-7 px-2.5 flex items-center justify-center transition-colors cursor-pointer ${
            isCyber
              ? 'text-zinc-400 hover:text-cyan-400 hover:bg-zinc-800/80 rounded-none'
              : isAero
              ? 'text-sky-900 hover:bg-white/60 rounded-md'
              : 'text-neutral-600 hover:bg-black/10 rounded-md'
          }`}
        >
          {windowedMode ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => onCloseTab(activeTabId)}
          title="Close Active Tab"
          aria-label="Close active tab"
          className={`h-7 px-2.5 flex items-center justify-center transition-colors cursor-pointer ${
            isCyber
              ? 'text-zinc-400 hover:text-white hover:bg-red-600/85 rounded-none'
              : isAero
              ? 'text-sky-900 hover:text-white hover:bg-red-500/85 rounded-md'
              : 'text-neutral-600 hover:text-white hover:bg-red-500 rounded-md'
          }`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
