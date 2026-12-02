import React from 'react';
import { Bookmark, Download, Globe, Shield } from 'lucide-react';
import type { BookmarkItem, ThemeId } from '../types/browser';

interface BookmarksBarProps {
  theme: ThemeId;
  bookmarks: BookmarkItem[];
  onNavigate: (url: string) => void;
  onOpenManager: () => void;
}

export const BookmarksBar: React.FC<BookmarksBarProps> = ({
  theme,
  bookmarks,
  onNavigate,
  onOpenManager,
}) => {
  const isCyber = theme === 'cybercyan';
  const isAero = theme === 'frutiger-aero';
  const isModern = theme === 'modern';
  const isClassic = theme === 'classic';

  const barItems = bookmarks.filter((b) => b.folder === 'Bookmarks Bar').slice(0, 10);

  return (
    <div
      className={`hidden sm:flex items-center justify-between gap-2 px-3 py-1 text-xs shrink-0 overflow-x-auto ${
        isCyber
          ? 'bg-zinc-950/75 border-b border-zinc-800/90 text-zinc-300'
          : isAero
          ? 'bg-sky-50/70 border-b border-sky-200/70 text-sky-950 backdrop-blur-sm'
          : isModern
          ? 'bg-white border-b border-neutral-200 text-neutral-700'
          : isClassic
          ? 'bg-[#c0c0c0] border-b border-[#808080] text-black'
          : 'bg-zinc-50/90 border-b border-zinc-200 text-zinc-600'
      }`}
    >
      <div className="flex items-center gap-1 min-w-0 overflow-x-auto">
        {barItems.map((bm) => (
          <button
            key={bm.id}
            type="button"
            onClick={() => onNavigate(bm.url)}
            title={bm.url}
            className={`flex items-center gap-1.5 px-2 py-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isCyber
                ? 'hover:bg-cyan-400/12 hover:text-cyan-300 rounded-none'
                : isAero
                ? 'hover:bg-white/75 rounded-full'
                : isClassic
                ? 'hover:bg-[#000080] hover:text-white'
                : 'hover:bg-black/5 rounded-md'
            }`}
          >
            {bm.url === 'netcom://export-exe' ? (
              <Download className={`w-3 h-3 shrink-0 ${isCyber ? 'text-cyan-400' : ''}`} />
            ) : bm.url.startsWith('netcom://') ? (
              <Shield className={`w-3 h-3 shrink-0 ${isCyber ? 'text-cyan-400' : ''}`} />
            ) : (
              <Globe className="w-3 h-3 shrink-0 opacity-70" />
            )}
            <span className="max-w-[140px] truncate">{bm.title}</span>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onOpenManager}
        className={`flex items-center gap-1 px-2 py-1 text-[11px] opacity-75 hover:opacity-100 cursor-pointer whitespace-nowrap shrink-0 ${
          isCyber ? 'hover:text-cyan-300' : isModern ? 'hover:text-blue-700' : ''
        }`}
      >
        <Bookmark className="w-3 h-3" />
        <span>All Bookmarks</span>
      </button>
    </div>
  );
};
