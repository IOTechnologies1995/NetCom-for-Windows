import React, { useState } from 'react';
import { Check, Cpu, Home, Layers, Palette, Settings } from 'lucide-react';
import { THEME_LIST } from '../data/themes';
import type { BrowserSettings, ThemeId } from '../types/browser';

interface SettingsPageProps {
  settings: BrowserSettings;
  lastWebUrl: string | null;
  onUpdate: (next: BrowserSettings) => void;
  onResetDefaults: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  lastWebUrl,
  onUpdate,
  onResetDefaults,
}) => {
  const [homeDraft, setHomeDraft] = useState(settings.homePage);
  const [savedHome, setSavedHome] = useState(false);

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

  const saveHomePage = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = homeDraft.trim();
    if (!cleaned) return;
    const finalUrl =
      cleaned === 'netcom://home' || cleaned.startsWith('http://') || cleaned.startsWith('https://')
        ? cleaned
        : `https://${cleaned}`;
    onUpdate({ ...settings, homePage: finalUrl });
    setHomeDraft(finalUrl);
    setSavedHome(true);
    setTimeout(() => setSavedHome(false), 2000);
  };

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
        <div className="flex items-center justify-between border-b border-current/15 pb-5">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2.5">
              <Settings className={`w-6 h-6 ${isCyber ? 'text-cyan-400' : 'text-sky-600'}`} />
              <span>NetCom Settings</span>
            </h1>
            <p className="text-sm opacity-70 mt-1">
              Customize themes, window transparency, Home Page URL, and Chromium speed optimizations.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDefaults}
            className={`px-3.5 py-2 text-xs border border-current/25 hover:border-cyan-400 cursor-pointer ${radiusClass}`}
          >
            Reset Defaults
          </button>
        </div>

        {/* Theme Studio */}
        <section className={`${cardClass} p-5`}>
          <h2 className="font-display text-base font-semibold flex items-center gap-2 mb-4">
            <Palette className="w-4 h-4 opacity-75" />
            <span>Appearance &amp; Built-in Themes</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
            {THEME_LIST.map((item) => {
              const selected = settings.theme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onUpdate({ ...settings, theme: item.id as ThemeId })}
                  className={`p-4 text-left border transition-all cursor-pointer ${
                    isCyber
                      ? selected
                        ? 'bg-cyan-400/15 border-cyan-400 text-white rounded-none'
                        : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-500 text-zinc-300 rounded-none'
                      : isClassic
                      ? selected
                        ? 'bg-[#000080] text-white border-2 border-white'
                        : 'nc-classic-outset text-black'
                      : selected
                      ? 'bg-zinc-900 text-white border-zinc-900 rounded-lg'
                      : 'border-zinc-200 hover:border-zinc-400 rounded-lg'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-1">
                      {item.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="w-4 h-3 border border-black/25 inline-block"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    {selected && <Check className="w-4 h-4 text-cyan-400" />}
                  </div>
                  <div className="font-display font-semibold text-sm">{item.name}</div>
                  <p className="text-xs opacity-70 mt-1 leading-relaxed">{item.description}</p>
                </button>
              );
            })}
          </div>

          {/* Window Transparency & Desktop Frame */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-current/15">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <span className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Transparent Window Opacity</span>
                </span>
                <span className="font-mono tabular-nums">{Math.round(settings.windowOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.62}
                max={1}
                step={0.02}
                value={settings.windowOpacity}
                onChange={(e) => onUpdate({ ...settings, windowOpacity: Number(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <p className="text-xs opacity-65 mt-1">
                Controls acrylic frosted transparency for CyberCyan, Frutiger Aero, and Minimalist themes.
              </p>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="text-sm font-medium">Floating Translucent Desktop Window</div>
                  <div className="text-xs opacity-65">Displays the Windows backdrop behind transparent glass edges.</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.windowedMode}
                  onChange={(e) => onUpdate({ ...settings, windowedMode: e.target.checked })}
                  className="h-4 w-4 accent-cyan-400 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="text-sm font-medium">Show Bookmarks Bar</div>
                  <div className="text-xs opacity-65">Keep quick bookmarks pinned below the address bar.</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showBookmarksBar}
                  onChange={(e) => onUpdate({ ...settings, showBookmarksBar: e.target.checked })}
                  className="h-4 w-4 accent-cyan-400 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </section>

        {/* Custom Home Page */}
        <section className={`${cardClass} p-5`}>
          <h2 className="font-display text-base font-semibold flex items-center gap-2 mb-3">
            <Home className="w-4 h-4 opacity-75" />
            <span>Custom Home Page</span>
          </h2>
          <form onSubmit={saveHomePage} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={homeDraft}
              onChange={(e) => setHomeDraft(e.target.value)}
              placeholder="netcom://home or https://en.wikipedia.org"
              className={`flex-1 px-3 py-2 text-xs font-mono bg-transparent border border-current/25 outline-none focus:border-cyan-400 ${radiusClass}`}
            />
            <button
              type="submit"
              className={`px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                isCyber
                  ? 'bg-cyan-400 text-black hover:bg-white'
                  : isClassic
                  ? 'nc-classic-outset text-black'
                  : 'bg-zinc-900 text-white hover:bg-zinc-700'
              } ${radiusClass}`}
            >
              {savedHome ? 'Home Page Saved' : 'Save Home Page'}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 mt-3">
            <button
              type="button"
              onClick={() => {
                setHomeDraft('netcom://home');
                onUpdate({ ...settings, homePage: 'netcom://home' });
              }}
              className={`px-2.5 py-1 text-xs border border-current/20 hover:border-cyan-400 cursor-pointer ${radiusClass}`}
            >
              Use NetCom Speed Dial
            </button>
            <button
              type="button"
              onClick={() => {
                setHomeDraft('https://lite.duckduckgo.com/lite/');
                onUpdate({ ...settings, homePage: 'https://lite.duckduckgo.com/lite/' });
              }}
              className={`px-2.5 py-1 text-xs border border-current/20 hover:border-cyan-400 cursor-pointer ${radiusClass}`}
            >
              Use DuckDuckGo Lite
            </button>
            {lastWebUrl && (
              <button
                type="button"
                onClick={() => {
                  setHomeDraft(lastWebUrl);
                  onUpdate({ ...settings, homePage: lastWebUrl });
                }}
                className={`px-2.5 py-1 text-xs border border-current/20 hover:border-cyan-400 cursor-pointer ${radiusClass}`}
              >
                Use Last Visited ({lastWebUrl.replace(/^https?:\/\//, '').slice(0, 32)})
              </button>
            )}
          </div>
        </section>

        {/* High-Speed Performance Settings */}
        <section className={`${cardClass} p-5`}>
          <h2 className="font-display text-base font-semibold flex items-center gap-2 mb-3">
            <Cpu className="w-4 h-4 opacity-75" />
            <span>Performance Optimization (Desktop &amp; Mobile)</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
            {(
              [
                { id: 'high-speed', label: 'High-Speed Mode', sub: 'GPU rasterization, QUIC/HTTP3, zero-copy tiles' },
                { id: 'balanced', label: 'Balanced', sub: 'Adaptive tab throttling for everyday laptops' },
                { id: 'low-memory', label: 'Low-Memory Mobile', sub: 'Aggressive background tab suspension' },
              ] as const
            ).map((mode) => {
              const active = settings.performanceMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onUpdate({ ...settings, performanceMode: mode.id })}
                  className={`p-3 text-left border cursor-pointer ${
                    isCyber
                      ? active
                        ? 'bg-cyan-400/15 border-cyan-400 text-white rounded-none'
                        : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-600 text-zinc-300 rounded-none'
                      : isClassic
                      ? active
                        ? 'bg-[#000080] text-white border-[#000080]'
                        : 'nc-classic-outset text-black'
                      : active
                      ? 'bg-zinc-900 text-white border-zinc-900 rounded-md'
                      : 'border-zinc-200 hover:border-zinc-400 rounded-md'
                  }`}
                >
                  <div className="text-xs font-semibold">{mode.label}</div>
                  <div className="text-[11px] opacity-70 mt-1">{mode.sub}</div>
                </button>
              );
            })}
          </div>

          <label className="flex items-center justify-between gap-4 pt-3 border-t border-current/15 cursor-pointer">
            <div>
              <div className="text-sm font-medium">Chromium GPU Hardware Acceleration</div>
              <div className="text-xs opacity-65">Enables zero-copy GPU compositing in Windows .exe builds.</div>
            </div>
            <input
              type="checkbox"
              checked={settings.hardwareAcceleration}
              onChange={(e) => onUpdate({ ...settings, hardwareAcceleration: e.target.checked })}
              className="h-4 w-4 accent-cyan-400 cursor-pointer"
            />
          </label>
        </section>
      </div>
    </div>
  );
};
