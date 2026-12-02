import React, { useMemo, useState } from 'react';
import { Bookmark, ExternalLink, Folder, Home, Plus, Search, Trash2 } from 'lucide-react';
import type { BookmarkItem, ThemeId } from '../types/browser';

interface BookmarksPageProps {
  theme: ThemeId;
  bookmarks: BookmarkItem[];
  onNavigate: (url: string) => void;
  onAddBookmark: (item: { title: string; url: string; folder: string }) => void;
  onDeleteBookmark: (id: string) => void;
  onSetHomePage: (url: string) => void;
}

export const BookmarksPage: React.FC<BookmarksPageProps> = ({
  theme,
  bookmarks,
  onNavigate,
  onAddBookmark,
  onDeleteBookmark,
  onSetHomePage,
}) => {
  const [search, setSearch] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string>('All');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [folder, setFolder] = useState('Bookmarks Bar');
  const [homeNotice, setHomeNotice] = useState<string | null>(null);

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

  const folders = useMemo(() => {
    const set = new Set<string>(['All', 'Bookmarks Bar']);
    bookmarks.forEach((b) => set.add(b.folder));
    return Array.from(set);
  }, [bookmarks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookmarks.filter((b) => {
      const folderOk = selectedFolder === 'All' || b.folder === selectedFolder;
      const queryOk = !q || b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q);
      return folderOk && queryOk;
    });
  }, [bookmarks, search, selectedFolder]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return;
    const normalizedUrl =
      trimmedUrl.startsWith('http://') || trimmedUrl.startsWith('https://') || trimmedUrl.startsWith('netcom://')
        ? trimmedUrl
        : `https://${trimmedUrl}`;
    onAddBookmark({
      title: title.trim() || normalizedUrl.replace(/^https?:\/\//, ''),
      url: normalizedUrl,
      folder: folder.trim() || 'Bookmarks Bar',
    });
    setTitle('');
    setUrl('');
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-current/15 pb-5">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2.5">
              <Bookmark className={`w-6 h-6 ${isCyber ? 'text-cyan-400' : 'text-sky-600'}`} />
              <span>Bookmarks Manager</span>
            </h1>
            <p className="text-sm opacity-70 mt-1">
              Organize saved sites across folders. Any bookmark can also be pinned as your NetCom Home Page.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter bookmarks..."
              className={`w-full pl-8 pr-3 py-2 text-xs bg-transparent border border-current/25 outline-none focus:border-cyan-400 ${radiusClass}`}
            />
          </div>
        </div>

        {/* Add Bookmark Form */}
        <form onSubmit={handleAdd} className={`${cardClass} p-4 grid grid-cols-1 sm:grid-cols-12 gap-2.5`}>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (e.g. MDN Docs)"
            className={`sm:col-span-3 px-3 py-2 text-xs bg-transparent border border-current/25 outline-none focus:border-cyan-400 ${radiusClass}`}
          />
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            required
            className={`sm:col-span-4 px-3 py-2 text-xs font-mono bg-transparent border border-current/25 outline-none focus:border-cyan-400 ${radiusClass}`}
          />
          <input
            type="text"
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            placeholder="Folder"
            className={`sm:col-span-3 px-3 py-2 text-xs bg-transparent border border-current/25 outline-none focus:border-cyan-400 ${radiusClass}`}
          />
          <button
            type="submit"
            className={`sm:col-span-2 px-3 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              isCyber
                ? 'bg-cyan-400 text-black hover:bg-white'
                : isClassic
                ? 'nc-classic-outset text-black'
                : 'bg-zinc-900 text-white hover:bg-zinc-700'
            } ${radiusClass}`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        {/* Folder Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {folders.map((f) => {
            const active = selectedFolder === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setSelectedFolder(f)}
                className={`px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isCyber
                    ? active
                      ? 'bg-cyan-400 text-black font-semibold rounded-none'
                      : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-zinc-600 rounded-none'
                    : isClassic
                    ? active
                      ? 'bg-[#000080] text-white border border-white'
                      : 'nc-classic-outset text-black'
                    : active
                    ? 'bg-zinc-900 text-white rounded-md'
                    : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400 rounded-md'
                }`}
              >
                <Folder className="w-3.5 h-3.5" />
                <span>{f}</span>
              </button>
            );
          })}
        </div>

        {homeNotice && (
          <div className={`px-4 py-2.5 text-xs border ${isCyber ? 'bg-cyan-400/15 border-cyan-400 text-cyan-200' : 'bg-emerald-50 border-emerald-300 text-emerald-900'} ${radiusClass}`}>
            {homeNotice}
          </div>
        )}

        {/* Bookmark List */}
        <div className={`${cardClass} divide-y divide-current/10`}>
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm opacity-65">No bookmarks match your current filter.</div>
          ) : (
            filtered.map((bm) => (
              <div key={bm.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-current/[0.03]">
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onNavigate(bm.url)}
                    className={`text-sm font-semibold hover:underline text-left truncate block max-w-full cursor-pointer ${
                      isCyber ? 'text-white hover:text-cyan-400' : ''
                    }`}
                  >
                    {bm.title}
                  </button>
                  <div className="text-xs opacity-60 font-mono truncate mt-0.5">
                    {bm.url} · {bm.folder}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onSetHomePage(bm.url);
                      setHomeNotice(`Home page updated to ${bm.url}`);
                    }}
                    title="Set as Home Page"
                    className={`px-2.5 py-1.5 text-xs border border-current/20 hover:border-cyan-400 flex items-center gap-1 cursor-pointer ${radiusClass}`}
                  >
                    <Home className="w-3.5 h-3.5" />
                    <span>Set Home</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(bm.url)}
                    title="Open Bookmark"
                    className={`px-2.5 py-1.5 text-xs border border-current/20 hover:border-cyan-400 flex items-center gap-1 cursor-pointer ${radiusClass}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteBookmark(bm.id)}
                    aria-label={`Delete ${bm.title}`}
                    className="p-1.5 opacity-65 hover:opacity-100 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
