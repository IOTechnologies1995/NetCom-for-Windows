import React, { useState } from 'react';
import { Plus, ShieldCheck, ShieldOff, Trash2 } from 'lucide-react';
import type { AdBlockConfig, BlockedLogEntry, ThemeId } from '../types/browser';

interface AdBlockerPageProps {
  theme: ThemeId;
  adblock: AdBlockConfig;
  blockedLog: BlockedLogEntry[];
  onUpdate: (next: AdBlockConfig) => void;
  onClearLog: () => void;
}

export const AdBlockerPage: React.FC<AdBlockerPageProps> = ({
  theme,
  adblock,
  blockedLog,
  onUpdate,
  onClearLog,
}) => {
  const [newBlockDomain, setNewBlockDomain] = useState('');
  const [newAllowDomain, setNewAllowDomain] = useState('');

  const isCyber = theme === 'cybercyan';
  const isAero = theme === 'frutiger-aero';
  const isClassic = theme === 'classic';

  const cardClass = isCyber
    ? 'bg-black/70 border border-zinc-800 rounded-none'
    : isAero
    ? 'bg-white/75 border border-white rounded-xl shadow-sm'
    : isClassic
    ? 'nc-classic-outset text-black rounded-none'
    : 'bg-white border border-zinc-200 rounded-lg';

  const radiusClass = isCyber || isClassic ? 'rounded-none' : 'rounded-md';

  const addDomain = (listKey: 'customBlockDomains' | 'allowlistDomains', value: string, reset: () => void) => {
    const cleaned = value
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');
    if (!cleaned || !/^[a-z0-9.-]{2,120}$/.test(cleaned)) return;
    if (adblock[listKey].includes(cleaned)) {
      reset();
      return;
    }
    onUpdate({
      ...adblock,
      [listKey]: [...adblock[listKey], cleaned],
    });
    reset();
  };

  const removeDomain = (listKey: 'customBlockDomains' | 'allowlistDomains', domain: string) => {
    onUpdate({
      ...adblock,
      [listKey]: adblock[listKey].filter((d) => d !== domain),
    });
  };

  const toggles: Array<{ key: keyof AdBlockConfig; title: string; desc: string }> = [
    {
      key: 'blockAds',
      title: 'Advertising Networks',
      desc: 'Blocks ad servers including DoubleClick, Google Syndication, Taboola, Outbrain, and banner frames.',
    },
    {
      key: 'blockTrackers',
      title: 'Analytics & Tracking Pixels',
      desc: 'Strips analytics scripts, behavioral telemetry beacons, and hidden 1x1 tracking pixels.',
    },
    {
      key: 'blockAnnoyances',
      title: 'Cookie Walls & Pop-up Widgets',
      desc: 'Blocks intrusive consent overlays, push notification prompts, and floating chat widgets.',
    },
    {
      key: 'blockMiners',
      title: 'Browser Crypto Miners',
      desc: 'Prevents unauthorized background WebAssembly and JavaScript cryptocurrency mining scripts.',
    },
    {
      key: 'cosmeticFiltering',
      title: 'Cosmetic Ad-Slot Collapsing',
      desc: 'Hides leftover empty ad placeholders and sponsored containers cleanly inside rendered pages.',
    },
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
              {adblock.enabled ? (
                <ShieldCheck className={`w-6 h-6 ${isCyber ? 'text-cyan-400' : 'text-emerald-600'}`} />
              ) : (
                <ShieldOff className="w-6 h-6 opacity-50" />
              )}
              <span>NetCom AdBlocker</span>
            </h1>
            <p className="text-sm opacity-70 mt-1">
              Built-in network and cosmetic filtering active across web pages and exported to Chromium .exe builds.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onUpdate({ ...adblock, enabled: !adblock.enabled })}
            className={`px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isClassic
                ? 'nc-classic-outset text-black'
                : adblock.enabled
                ? isCyber
                  ? 'bg-cyan-400 text-black hover:bg-white rounded-none'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700 rounded-md'
                : isCyber
                ? 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700 rounded-none'
                : 'bg-zinc-200 text-zinc-800 hover:bg-zinc-300 rounded-md'
            }`}
          >
            {adblock.enabled ? 'Protection Enabled' : 'Protection Paused — Enable'}
          </button>
        </div>

        {/* Summary Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className={`${cardClass} p-4`}>
            <div className="text-xs opacity-65">Total Blocked This Profile</div>
            <div className={`font-mono tabular-nums text-2xl font-semibold mt-1 ${isCyber ? 'text-cyan-400' : ''}`}>
              {adblock.totalBlockedLifetime}
            </div>
          </div>
          <div className={`${cardClass} p-4`}>
            <div className="text-xs opacity-65">Active Filter Modules</div>
            <div className="font-mono tabular-nums text-2xl font-semibold mt-1">
              {[adblock.blockAds, adblock.blockTrackers, adblock.blockAnnoyances, adblock.blockMiners, adblock.cosmeticFiltering].filter(Boolean).length} / 5
            </div>
          </div>
          <div className={`${cardClass} p-4`}>
            <div className="text-xs opacity-65">Custom Rules &amp; Allowlist</div>
            <div className="font-mono tabular-nums text-2xl font-semibold mt-1">
              {adblock.customBlockDomains.length} / {adblock.allowlistDomains.length}
            </div>
          </div>
        </div>

        {/* Filter Lists */}
        <div className={`${cardClass} p-5`}>
          <h2 className="font-display text-base font-semibold mb-4">Filter Categories</h2>
          <div className="divide-y divide-current/10">
            {toggles.map((item) => {
              const checked = Boolean(adblock[item.key]);
              return (
                <label key={item.key} className="flex items-start justify-between gap-4 py-3.5 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium">{item.title}</div>
                    <div className="text-xs opacity-65 mt-0.5">{item.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!adblock.enabled}
                    onChange={(e) => onUpdate({ ...adblock, [item.key]: e.target.checked })}
                    className="mt-1 h-4 w-4 accent-cyan-400 cursor-pointer shrink-0"
                  />
                </label>
              );
            })}
          </div>
        </div>

        {/* Custom Blocklist & Allowlist */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`${cardClass} p-5`}>
            <h2 className="font-display text-sm font-semibold mb-3">Custom Blocked Domains</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addDomain('customBlockDomains', newBlockDomain, () => setNewBlockDomain(''));
              }}
              className="flex gap-2 mb-3"
            >
              <input
                type="text"
                value={newBlockDomain}
                onChange={(e) => setNewBlockDomain(e.target.value)}
                placeholder="e.g. ads.example.com"
                className={`flex-1 px-3 py-1.5 text-xs font-mono bg-transparent border border-current/25 outline-none focus:border-cyan-400 ${radiusClass}`}
              />
              <button
                type="submit"
                className={`px-3 py-1.5 text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                  isCyber
                    ? 'bg-cyan-400 text-black hover:bg-white'
                    : isClassic
                    ? 'nc-classic-outset text-black'
                    : 'bg-zinc-900 text-white hover:bg-zinc-700'
                } ${radiusClass}`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Block</span>
              </button>
            </form>
            {adblock.customBlockDomains.length === 0 ? (
              <p className="text-xs opacity-60">No custom blocked domains added yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {adblock.customBlockDomains.map((domain) => (
                  <li key={domain} className="flex items-center justify-between text-xs font-mono py-1 border-b border-current/10">
                    <span className="truncate">{domain}</span>
                    <button
                      type="button"
                      onClick={() => removeDomain('customBlockDomains', domain)}
                      aria-label={`Remove ${domain}`}
                      className="p-1 opacity-65 hover:opacity-100 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className={`${cardClass} p-5`}>
            <h2 className="font-display text-sm font-semibold mb-3">Site Allowlist (Pause AdBlocker)</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addDomain('allowlistDomains', newAllowDomain, () => setNewAllowDomain(''));
              }}
              className="flex gap-2 mb-3"
            >
              <input
                type="text"
                value={newAllowDomain}
                onChange={(e) => setNewAllowDomain(e.target.value)}
                placeholder="e.g. trusted-site.org"
                className={`flex-1 px-3 py-1.5 text-xs font-mono bg-transparent border border-current/25 outline-none focus:border-cyan-400 ${radiusClass}`}
              />
              <button
                type="submit"
                className={`px-3 py-1.5 text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                  isCyber
                    ? 'bg-white text-black hover:bg-cyan-300'
                    : isClassic
                    ? 'nc-classic-outset text-black'
                    : 'bg-zinc-900 text-white hover:bg-zinc-700'
                } ${radiusClass}`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Allow</span>
              </button>
            </form>
            {adblock.allowlistDomains.length === 0 ? (
              <p className="text-xs opacity-60">All websites are currently protected.</p>
            ) : (
              <ul className="space-y-1.5">
                {adblock.allowlistDomains.map((domain) => (
                  <li key={domain} className="flex items-center justify-between text-xs font-mono py-1 border-b border-current/10">
                    <span className="truncate">{domain}</span>
                    <button
                      type="button"
                      onClick={() => removeDomain('allowlistDomains', domain)}
                      aria-label={`Remove ${domain}`}
                      className="p-1 opacity-65 hover:opacity-100 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Live Blocked Elements Log */}
        <div className={`${cardClass} p-5`}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-semibold">Recent Blocked Requests</h2>
            {blockedLog.length > 0 && (
              <button
                type="button"
                onClick={onClearLog}
                className="text-xs opacity-70 hover:opacity-100 underline cursor-pointer"
              >
                Clear Log
              </button>
            )}
          </div>
          {blockedLog.length === 0 ? (
            <p className="text-xs opacity-65">
              Visit any public webpage (for example, news or documentation sites) to see ad scripts and tracking pixels blocked in real time.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-current/15 opacity-65">
                    <th className="py-2 pr-3 font-medium">Category</th>
                    <th className="py-2 pr-3 font-medium">Blocked Rule / Source</th>
                    <th className="py-2 pr-3 font-medium">Visited Host</th>
                    <th className="py-2 text-right font-medium">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-current/10 font-mono">
                  {blockedLog.slice(0, 25).map((entry) => (
                    <tr key={entry.id}>
                      <td className={`py-2 pr-3 ${isCyber ? 'text-cyan-400' : 'font-semibold'}`}>{entry.category}</td>
                      <td className="py-2 pr-3 max-w-[260px] truncate">{entry.target}</td>
                      <td className="py-2 pr-3 opacity-75 truncate">{entry.pageHost}</td>
                      <td className="py-2 text-right opacity-65 tabular-nums">
                        {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
