import React from 'react';
import { ArrowLeft, ArrowRight, Home, Layers, Shield } from 'lucide-react';
import type { ThemeId } from '../types/browser';

interface MobileBottomBarProps {
  theme: ThemeId;
  canGoBack: boolean;
  canGoForward: boolean;
  tabCount: number;
  vpnEnabled: boolean;
  onBack: () => void;
  onForward: () => void;
  onGoHome: () => void;
  onOpenTabsDrawer: () => void;
  onOpenVpn: () => void;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({
  theme,
  canGoBack,
  canGoForward,
  tabCount,
  vpnEnabled,
  onBack,
  onForward,
  onGoHome,
  onOpenTabsDrawer,
  onOpenVpn,
}) => {
  const isCyber = theme === 'cybercyan';
  const isAero = theme === 'frutiger-aero';
  const isClassic = theme === 'classic';

  return (
    <nav
      aria-label="Mobile browser navigation"
      className={`sm:hidden shrink-0 h-14 px-3 flex items-center justify-around border-t ${
        isCyber
          ? 'bg-zinc-950/95 border-cyan-400/30 text-zinc-200'
          : isAero
          ? 'bg-white/85 border-sky-200 text-sky-950 backdrop-blur-md'
          : isClassic
          ? 'bg-[#c0c0c0] border-[#808080] text-black'
          : 'bg-white border-zinc-200 text-zinc-800'
      }`}
    >
      <button
        type="button"
        onClick={onBack}
        disabled={!canGoBack}
        aria-label="Back"
        className="w-11 h-11 flex items-center justify-center disabled:opacity-30 cursor-pointer"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={onForward}
        disabled={!canGoForward}
        aria-label="Forward"
        className="w-11 h-11 flex items-center justify-center disabled:opacity-30 cursor-pointer"
      >
        <ArrowRight className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={onGoHome}
        aria-label="Home"
        className="w-11 h-11 flex items-center justify-center cursor-pointer"
      >
        <Home className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={onOpenTabsDrawer}
        aria-label={`Switch tabs (${tabCount} open)`}
        className="w-11 h-11 flex items-center justify-center relative cursor-pointer"
      >
        <Layers className="w-5 h-5" />
        <span
          className={`absolute top-1.5 right-1.5 text-[10px] font-mono font-bold px-1 ${
            isCyber ? 'bg-cyan-400 text-black' : 'bg-zinc-900 text-white rounded-sm'
          }`}
        >
          {tabCount}
        </span>
      </button>
      <button
        type="button"
        onClick={onOpenVpn}
        aria-label="VPN and Privacy"
        className={`w-11 h-11 flex items-center justify-center cursor-pointer ${
          vpnEnabled ? (isCyber ? 'text-cyan-400' : 'text-emerald-600') : ''
        }`}
      >
        <Shield className="w-5 h-5" />
      </button>
    </nav>
  );
};
