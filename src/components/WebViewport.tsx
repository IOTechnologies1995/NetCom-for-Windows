import React, { useMemo } from 'react';
import { AlertTriangle, RotateCw, ShieldCheck } from 'lucide-react';
import type {
  AdBlockConfig,
  BlockedLogEntry,
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  ThemeId,

} from '../types/browser';
import { AdBlockerPage } from './AdBlockerPage';
import { BookmarksPage } from './BookmarksPage';
import { NewTabPage } from './NewTabPage';
import { SettingsPage } from './SettingsPage';

interface WebViewportProps {
  activeTab: BrowserTab;
  settings: BrowserSettings;
  bookmarks: BookmarkItem[];
  adblock: AdBlockConfig;

  blockedLog: BlockedLogEntry[];
  lastWebUrl: string | null;
  onNavigate: (urlOrQuery: string) => void;
  onReload: () => void;
  onSelectTheme: (theme: ThemeId) => void;
  onUpdateSettings: (next: BrowserSettings) => void;
  onResetDefaults: () => void;
  onUpdateAdBlock: (next: AdBlockConfig) => void;
  onClearBlockedLog: () => void;

  onAddBookmark: (item: { title: string; url: string; folder: string }) => void;
  onDeleteBookmark: (id: string) => void;
}

export const WebViewport: React.FC<WebViewportProps> = ({
  activeTab,
  settings,
  bookmarks,
  adblock,

  blockedLog,
  lastWebUrl,
  onNavigate,
  onReload,
  onSelectTheme,
  onUpdateSettings,
  onResetDefaults,
  onUpdateAdBlock,
  onClearBlockedLog,

  onAddBookmark,
  onDeleteBookmark,
}) => {
  const url = activeTab.url;
  const theme = settings.theme;
  const isCyber = theme === 'cybercyan';

  if (url === 'netcom://home' || url === 'netcom://newtab') {
    return (
      <NewTabPage
        settings={settings}
        bookmarks={bookmarks}
        adblock={adblock}

        onNavigate={onNavigate}
        onSelectTheme={onSelectTheme}
      />
    );
  }

  if (url === 'netcom://adblocker') {
    return (
      <AdBlockerPage
        theme={theme}
        adblock={adblock}
        blockedLog={blockedLog}
        onUpdate={onUpdateAdBlock}
        onClearLog={onClearBlockedLog}
      />
    );
  }

  if (url === 'netcom://bookmarks') {
    return (
      <BookmarksPage
        theme={theme}
        bookmarks={bookmarks}
        onNavigate={onNavigate}
        onAddBookmark={onAddBookmark}
        onDeleteBookmark={onDeleteBookmark}
        onSetHomePage={(homePage) => onUpdateSettings({ ...settings, homePage })}
      />
    );
  }

  if (url === 'netcom://settings') {
    return (
      <SettingsPage
        settings={settings}
        lastWebUrl={lastWebUrl}
        onUpdate={onUpdateSettings}
        onResetDefaults={onResetDefaults}
      />
    );
  }

  return null;
};
