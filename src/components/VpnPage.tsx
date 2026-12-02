import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, FileUp, Globe, Lock, RefreshCw, Shield, Trash2 } from 'lucide-react';
import { VPN_REGIONS } from '../data/themes';
import type { ImportedVpnProfile, ThemeId, VpnConfig } from '../types/browser';

interface VpnPageProps {
  theme: ThemeId;
  vpn: VpnConfig;
  onUpdate: (next: VpnConfig) => void;
}

interface VpnStatusResponse {
  enabled: boolean;
  region: string;
  exitIp: string;
  protocol: string;
  dnsOverHttps: boolean;
  webrtcProtected: boolean;
  headerSanitization: boolean;
  checkedAt: string;
}

export const VpnPage: React.FC<VpnPageProps> = ({ theme, vpn, onUpdate }) => {
  const [status, setStatus] = useState<VpnStatusResponse | null>(null);
  const [checking, setChecking] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const verifyConnection = async () => {
    setChecking(true);
    try {
      const res = await fetch(`/api/vpn/status?enabled=${vpn.enabled ? '1' : '0'}&region=${encodeURIComponent(vpn.regionId)}`);
      if (res.ok) {
        const data = (await res.json()) as VpnStatusResponse;
        setStatus(data);
      }
    } catch {
      // Keep previous status if offline
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    verifyConnection();
  }, [vpn.enabled, vpn.regionId]);

  const handleImportConfig = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 128 * 1024) {
      setUploadError('Configuration file must be under 128 KB.');
      return;
    }
    const text = await file.text();
    const isWireGuard = /\[Interface\]/i.test(text) || file.name.toLowerCase().endsWith('.conf');
    const isOpenVpn = /\bremote\s+/i.test(text) || file.name.toLowerCase().endsWith('.ovpn');

    if (!isWireGuard && !isOpenVpn) {
      setUploadError('Unrecognized file format. Please upload a WireGuard (.conf) or OpenVPN (.ovpn) profile.');
      return;
    }

    const endpointMatch = isWireGuard
      ? text.match(/Endpoint\s*=\s*([^\r\n]+)/i)
      : text.match(/^\s*remote\s+([^\r\n]+)/im);
    const dnsMatch = text.match(/DNS\s*=\s*([^\r\n]+)/i);

    const parsedProfile: ImportedVpnProfile = {
      fileName: file.name,
      type: isWireGuard ? 'WireGuard' : 'OpenVPN',
      endpoint: endpointMatch ? endpointMatch[1].trim() : 'Custom Tunnel Endpoint',
      dns: dnsMatch ? dnsMatch[1].trim() : undefined,
      rawPreview: text
        .split('\n')
        .filter((line) => !/PrivateKey|PresharedKey|<key>/i.test(line))
        .slice(0, 8)
        .join('\n'),
    };

    onUpdate({
      ...vpn,
      mode: 'config-file',
      enabled: true,
      importedProfile: parsedProfile,
    });
    e.target.value = '';
  };

  const selectedRegion = VPN_REGIONS.find((r) => r.id === vpn.regionId) ?? VPN_REGIONS[0];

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
              <Shield className={`w-6 h-6 ${vpn.enabled ? (isCyber ? 'text-cyan-400' : 'text-emerald-600') : 'opacity-50'}`} />
              <span>NetCom VPN &amp; Privacy Shield</span>
            </h1>
            <p className="text-sm opacity-70 mt-1">
              Routes NetCom web requests through privacy relay header-stripping in browser preview and configures Chromium native proxy/VPN routing in Windows .exe builds.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdate({ ...vpn, enabled: !vpn.enabled })}
            className={`px-5 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isClassic
                ? 'nc-classic-outset text-black'
                : vpn.enabled
                ? isCyber
                  ? 'bg-cyan-400 text-black hover:bg-white rounded-none'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700 rounded-md'
                : isCyber
                ? 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700 rounded-none'
                : 'bg-zinc-900 text-white hover:bg-zinc-700 rounded-md'
            }`}
          >
            {vpn.enabled ? 'Disconnect VPN Shield' : 'Connect VPN Shield'}
          </button>
        </div>

        {/* Live Connection Verification Card */}
        <div className={`${cardClass} p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
          <div className="space-y-1">
            <div className="text-xs opacity-65">Connection Routing Status</div>
            <div className="flex items-center gap-2 text-base font-semibold">
              {vpn.enabled ? (
                <>
                  <CheckCircle2 className={`w-4 h-4 ${isCyber ? 'text-cyan-400' : 'text-emerald-600'}`} />
                  <span>
                    Protected via {vpn.mode === 'custom-proxy' && vpn.customProxyUrl ? vpn.customProxyUrl : vpn.mode === 'config-file' && vpn.importedProfile ? `${vpn.importedProfile.type} (${vpn.importedProfile.endpoint})` : `${selectedRegion.city}, ${selectedRegion.country}`}
                  </span>
                </>
              ) : (
                <span>Direct Unprotected Connection</span>
              )}
            </div>
            <div className="text-xs font-mono opacity-75 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>Exit IP: {status?.exitIp || 'Checking...'}</span>
              <span>·</span>
              <span>Node: {selectedRegion.exitLabel}</span>
              <span>·</span>
              <span>DNS-over-HTTPS: {vpn.dnsOverHttps && vpn.enabled ? 'Active' : 'Off'}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={verifyConnection}
            disabled={checking}
            className={`px-3.5 py-2 text-xs font-medium flex items-center gap-1.5 border border-current/20 hover:border-cyan-400 cursor-pointer whitespace-nowrap shrink-0 ${radiusClass}`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
            <span>Verify Exit IP</span>
          </button>
        </div>

        {/* Routing Mode Selector */}
        <div className={`${cardClass} p-5`}>
          <h2 className="font-display text-base font-semibold mb-3">Tunnel &amp; Proxy Mode</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-5">
            {(
              [
                { id: 'privacy-relay', label: 'Built-in Privacy Relay', sub: 'Server-routed header stripping & IP masking' },
                { id: 'custom-proxy', label: 'SOCKS5 / HTTPS Proxy', sub: 'Native Chromium session.setProxy endpoint' },
                { id: 'config-file', label: 'WireGuard / OpenVPN', sub: 'Import .conf or .ovpn profile for .exe' },
              ] as const
            ).map((m) => {
              const active = vpn.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdate({ ...vpn, mode: m.id })}
                  className={`p-3.5 text-left border transition-colors cursor-pointer ${
                    isCyber
                      ? active
                        ? 'bg-cyan-400/15 border-cyan-400 text-white rounded-none'
                        : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-600 text-zinc-300 rounded-none'
                      : isClassic
                      ? active
                        ? 'bg-[#000080] text-white border-[#000080]'
                        : 'nc-classic-outset text-black'
                      : active
                      ? 'bg-sky-50 border-sky-500 text-sky-950 rounded-lg'
                      : 'border-zinc-200 hover:border-zinc-400 rounded-lg'
                  }`}
                >
                  <div className="text-xs font-semibold">{m.label}</div>
                  <div className="text-[11px] opacity-70 mt-1">{m.sub}</div>
                </button>
              );
            })}
          </div>

          {vpn.mode === 'privacy-relay' && (
            <div>
              <div className="text-xs font-semibold opacity-75 mb-2.5">Select Exit Region Profile</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {VPN_REGIONS.map((region) => {
                  const selected = vpn.regionId === region.id;
                  return (
                    <button
                      key={region.id}
                      type="button"
                      onClick={() => onUpdate({ ...vpn, regionId: region.id, enabled: true })}
                      className={`p-3 text-left border transition-colors cursor-pointer ${
                        isCyber
                          ? selected
                            ? 'bg-cyan-400/15 border-cyan-400 text-white rounded-none'
                            : 'bg-zinc-950/50 border-zinc-800 hover:border-zinc-600 text-zinc-300 rounded-none'
                          : isClassic
                          ? selected
                            ? 'bg-[#000080] text-white border-[#000080]'
                            : 'nc-classic-outset text-black'
                          : selected
                          ? 'bg-zinc-900 text-white border-zinc-900 rounded-md'
                          : 'border-zinc-200 hover:border-zinc-400 rounded-md'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">{region.city}</span>
                        <Globe className="w-3.5 h-3.5 opacity-60" />
                      </div>
                      <div className="text-[11px] opacity-70 mt-0.5">
                        {region.country} · <span className="font-mono">{region.exitLabel}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {vpn.mode === 'custom-proxy' && (
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold opacity-80">
                Proxy Server URI (applied directly to Chromium <code className="font-mono">session.setProxy</code> in NetCom .exe)
              </label>
              <input
                type="text"
                value={vpn.customProxyUrl}
                onChange={(e) => onUpdate({ ...vpn, customProxyUrl: e.target.value })}
                placeholder="socks5://127.0.0.1:1080 or https://proxy.example.com:443"
                className={`w-full px-3 py-2 text-xs font-mono bg-transparent border border-current/25 outline-none focus:border-cyan-400 ${radiusClass}`}
              />
              <p className="text-xs opacity-65">
                When exported via the Windows .exe Builder, NetCom locks all Chromium BrowserView traffic to this proxy server with local bypass rules.
              </p>
            </div>
          )}

          {vpn.mode === 'config-file' && (
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".conf,.ovpn,.txt"
                onChange={handleImportConfig}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`px-4 py-2 text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                  isCyber
                    ? 'bg-cyan-400 text-black hover:bg-white rounded-none'
                    : isClassic
                    ? 'nc-classic-outset text-black'
                    : 'bg-zinc-900 text-white hover:bg-zinc-700 rounded-md'
                }`}
              >
                <FileUp className="w-4 h-4" />
                <span>Import WireGuard (.conf) or OpenVPN (.ovpn) File</span>
              </button>

              {uploadError && <p className="text-xs text-red-500">{uploadError}</p>}

              {vpn.importedProfile ? (
                <div className="border border-current/20 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-cyan-400" />
                      <span>
                        {vpn.importedProfile.fileName} ({vpn.importedProfile.type})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUpdate({ ...vpn, importedProfile: null })}
                      className="text-xs opacity-70 hover:text-red-500 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                  <div className="text-xs font-mono opacity-80">
                    Endpoint: {vpn.importedProfile.endpoint}
                    {vpn.importedProfile.dns ? ` · DNS: ${vpn.importedProfile.dns}` : ''}
                  </div>
                  <pre className="text-[11px] font-mono opacity-70 overflow-x-auto bg-black/20 p-2">
                    {vpn.importedProfile.rawPreview}
                  </pre>
                </div>
              ) : (
                <p className="text-xs opacity-65">
                  Private keys are automatically stripped from the preview. Imported endpoints are bundled cleanly into your Windows .exe configuration.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Security Hardening Toggles */}
        <div className={`${cardClass} p-5`}>
          <h2 className="font-display text-base font-semibold mb-3">Privacy Hardening</h2>
          <div className="divide-y divide-current/10">
            {(
              [
                {
                  key: 'killSwitch',
                  title: 'Network Kill Switch',
                  desc: 'Halts outbound tab connections if the active VPN tunnel drops unexpectedly.',
                },
                {
                  key: 'dnsOverHttps',
                  title: 'DNS-over-HTTPS (DoH)',
                  desc: 'Prevents ISP domain snooping by encrypting DNS resolution queries.',
                },
                {
                  key: 'webrtcProtection',
                  title: 'WebRTC IP Leak Prevention',
                  desc: 'Disables non-proxied WebRTC peer-to-peer local IP discovery.',
                },
                {
                  key: 'stripTrackingHeaders',
                  title: 'Header Fingerprint Normalization',
                  desc: 'Sends strict DNT + Sec-GPC headers and normalizes Referer/User-Agent strings.',
                },
              ] as const
            ).map((item) => (
              <label key={item.key} className="flex items-start justify-between gap-4 py-3 cursor-pointer">
                <div>
                  <div className="text-sm font-medium">{item.title}</div>
                  <div className="text-xs opacity-65 mt-0.5">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={vpn[item.key]}
                  onChange={(e) => onUpdate({ ...vpn, [item.key]: e.target.checked })}
                  className="mt-1 h-4 w-4 accent-cyan-400 cursor-pointer shrink-0"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
