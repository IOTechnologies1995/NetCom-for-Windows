export type ThemeId = 'cybercyan' | 'frutiger-aero' | 'modern' | 'classic' | 'minimalist';

export interface BlockedLogEntry {
  id: string;
  category: 'Ads' | 'Trackers' | 'Annoyances' | 'Miners' | 'Custom' | 'Active Scripts';
  target: string;
  pageHost: string;
  timestamp: number;
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  history: string[];
  historyIndex: number;
  isLoading: boolean;
  audible?: boolean;
  pinned?: boolean;
  blockedOnPage: number;
  loadTimeMs?: number;
  statusCode?: number;
  error?: string | null;
  lastReloadKey: number;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  folder: string;
  createdAt: number;
}

export interface AdBlockConfig {
  enabled: boolean;
  blockAds: boolean;
  blockTrackers: boolean;
  blockAnnoyances: boolean;
  blockMiners: boolean;
  cosmeticFiltering: boolean;
  customBlockDomains: string[];
  allowlistDomains: string[];
  totalBlockedLifetime: number;
}

export interface VpnRegionOption {
  id: string;
  country: string;
  city: string;
  protocol: string;
  exitLabel: string;
}

export interface ImportedVpnProfile {
  fileName: string;
  type: 'WireGuard' | 'OpenVPN';
  endpoint: string;
  dns?: string;
  rawPreview: string;
}

export interface VpnConfig {
  enabled: boolean;
  regionId: string;
  mode: 'privacy-relay' | 'custom-proxy' | 'config-file';
  customProxyUrl: string;
  killSwitch: boolean;
  dnsOverHttps: boolean;
  webrtcProtection: boolean;
  stripTrackingHeaders: boolean;
  importedProfile: ImportedVpnProfile | null;
}

export interface BrowserSettings {
  theme: ThemeId;
  themeColors?: Partial<Record<ThemeId,string[]>>;
  homePage: string;
  windowOpacity: number; // 0.60 to 1.00 for transparent window themes
  windowedMode: boolean; // Shows translucent Windows desktop behind browser frame on desktop
  showBookmarksBar: boolean;
  searchEngine: 'netcom-instant' | 'duckduckgo' | 'wikipedia';
  performanceMode: 'high-speed' | 'balanced' | 'low-memory';
  tabSleepMinutes: number;
  hardwareAcceleration: boolean;
}

export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  source: string;
}
