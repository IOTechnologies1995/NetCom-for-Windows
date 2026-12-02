import React, { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, Search } from 'lucide-react';
import type { SearchResultItem, ThemeId } from '../types/browser';

interface SearchResultsPageProps {
  theme: ThemeId;
  query: string;
  onNavigate: (urlOrQuery: string) => void;
}

export const SearchResultsPage: React.FC<SearchResultsPageProps> = ({
  theme,
  query,
  onNavigate,
}) => {
  const [input, setInput] = useState(query);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadTimeMs, setLoadTimeMs] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isCyber = theme === 'cybercyan';
  const isAero = theme === 'frutiger-aero';
  const isClassic = theme === 'classic';
  const radiusClass = isCyber || isClassic ? 'rounded-none' : 'rounded-md';

  useEffect(() => {
    setInput(query);
    if (!query.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/search?q=${encodeURIComponent(query)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Search request failed.');
        return res.json();
      })
      .then((data: { results?: SearchResultItem[]; loadTimeMs?: number }) => {
        if (cancelled) return;
        setResults(data.results || []);
        setLoadTimeMs(data.loadTimeMs ?? null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to fetch search results.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onNavigate(input.trim());
    }
  };

  return (
    <div
      className={`h-full w-full overflow-y-auto px-5 sm:px-10 py-8 ${
        isCyber
          ? 'bg-zinc-950/80 text-white'
          : isAero
          ? 'bg-white/55 text-sky-950 backdrop-blur-md'
          : isClassic
          ? 'bg-[#e6e6e6] text-black'
          : 'bg-white text-zinc-900'
      }`}
    >
      <div className="max-w-3xl mx-auto flex flex-col gap-6">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <div
            className={`flex-1 flex items-center gap-2.5 px-3.5 h-11 border ${
              isCyber
                ? 'bg-black/80 border-cyan-400/50 focus-within:border-cyan-400 rounded-none'
                : isClassic
                ? 'nc-classic-inset rounded-none'
                : 'bg-white border-zinc-300 focus-within:border-sky-500 rounded-lg'
            }`}
          >
            <Search className={`w-4 h-4 shrink-0 ${isCyber ? 'text-cyan-400' : 'opacity-50'}`} />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search with NetCom..."
              className="flex-1 bg-transparent outline-none text-sm min-w-0"
            />
          </div>
          <button
            type="submit"
            className={`h-11 px-5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              isCyber
                ? 'bg-cyan-400 text-black hover:bg-white'
                : isClassic
                ? 'nc-classic-outset text-black'
                : 'bg-zinc-900 text-white hover:bg-zinc-700'
            } ${radiusClass}`}
          >
            <span>Search</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="text-xs opacity-65 flex items-center gap-2">
          <span>Results for &ldquo;{query}&rdquo;</span>
          {loadTimeMs !== null && !loading && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{loadTimeMs} ms</span>
            </>
          )}
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="p-4 border border-current/10 animate-pulse space-y-2">
                <div className="h-4 w-1/2 bg-current/15" />
                <div className="h-3 w-2/3 bg-current/10" />
                <div className="h-3 w-full bg-current/10" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-5 border border-red-500/40 bg-red-500/10 text-sm text-red-400">{error}</div>
        ) : results.length === 0 ? (
          <div className="p-8 border border-current/15 text-center text-sm opacity-70">
            No results found. Try a broader keyword or enter a direct domain like <code className="font-mono">wikipedia.org</code>.
          </div>
        ) : (
          <div className="divide-y divide-current/10">
            {results.map((item, idx) => (
              <article key={`${item.url}-${idx}`} className="py-4 first:pt-0">
                <div className="text-[11px] font-mono opacity-60 flex items-center gap-2 mb-1">
                  <span>{item.source}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{item.url}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(item.url)}
                  className={`text-base font-display font-semibold hover:underline text-left flex items-center gap-1.5 cursor-pointer ${
                    isCyber ? 'text-cyan-300 hover:text-white' : isClassic ? 'text-[#0000ee]' : 'text-sky-700'
                  }`}
                >
                  <span>{item.title}</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                </button>
                <p className="text-xs sm:text-sm opacity-75 mt-1 leading-relaxed">{item.snippet}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
