import type {
  AdBlockConfig,
  BookmarkItem,
  BrowserSettings,
  ThemeId,
  VpnConfig,
  VpnRegionOption,
} from '../types/browser';

export const ASSETS = {
  cybercyanWallpaper: '/src/assets/images/wallpaper_cybercyan_1796252465837.jpg',
  frutigerWallpaper: '/src/assets/images/wallpaper_frutiger_aero_1796252465307.jpg',
  minimalistWallpaper: '/src/assets/images/wallpaper_minimalist_1796252464961.jpg',
  logoIcon: '/src/assets/images/netcom_logo_icon_1796252464570.jpg',
} as const;

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  description: string;
  isDark: boolean;
  supportsTransparency: boolean;
  sharpCorners: boolean;
  wallpaper: string | null;
  swatches: [string, string, string, string];
}

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  cybercyan: {
    id: 'cybercyan',
    name: 'CyberCyan',
    tagline: 'Futuristic transparent sharp-corner glass',
    description: 'Signature NetCom obsidian black, precision grey, crisp white, and electric cyan with transparent window chrome and razor-sharp 0px corners.',
    isDark: true,
    supportsTransparency: true,
    sharpCorners: true,
    wallpaper: ASSETS.cybercyanWallpaper,
    swatches: ['#06080A', '#27272A', '#FFFFFF', '#00F0FF'],
  },
  'frutiger-aero': {
    id: 'frutiger-aero',
    name: 'Frutiger Aero',
    tagline: 'Glossy aqua glass & sunlit sky reflections',
    description: 'Translucent sky-blue and aqua glass surfaces with subtle specular highlights, soft rounded tabs, and bright sunlit optimism.',
    isDark: false,
    supportsTransparency: true,
    sharpCorners: false,
    wallpaper: ASSETS.frutigerWallpaper,
    swatches: ['#0EA5E9', '#38BDF8', '#E0F7FA', '#10B981'],
  },
  modern: {
    id: 'modern',
    name: 'Modern',
    tagline: 'Clean standard Chromium & Chrome feel',
    description: 'Familiar daylight Chromium styling with soft neutral greys, crisp white active tabs, and a pill-shaped omnibox.',
    isDark: false,
    supportsTransparency: false,
    sharpCorners: false,
    wallpaper: null,
    swatches: ['#DEE1E6', '#F1F3F4', '#FFFFFF', '#1A73E8'],
  },
  classic: {
    id: 'classic',
    name: 'Classic',
    tagline: 'Retro Netscape Navigator beveled desktop',
    description: 'Classic 1990s Netscape Navigator aesthetic with 3D beveled grey toolbars, menu bar, Location box, and spinning compass badge.',
    isDark: false,
    supportsTransparency: false,
    sharpCorners: true,
    wallpaper: null,
    swatches: ['#C0C0C0', '#808080', '#000080', '#FFFFFF'],
  },
  minimalist: {
    id: 'minimalist',
    name: 'Minimalist',
    tagline: 'Calm, distraction-free reading & browsing',
    description: 'Ultra-clean monochrome interface with slender chrome, subtle hairline dividers, and generous whitespace for deep focus.',
    isDark: false,
    supportsTransparency: true,
    sharpCorners: false,
    wallpaper: ASSETS.minimalistWallpaper,
    swatches: ['#FAFAFA', '#E4E4E7', '#52525B', '#18181B'],
  },
};

export const THEME_LIST: ThemeDefinition[] = [
  THEMES.cybercyan,
  THEMES['frutiger-aero'],
  THEMES.modern,
  THEMES.classic,
  THEMES.minimalist,
];

export const VPN_REGIONS: VpnRegionOption[] = [
  { id: 'ch-zurich', country: 'Switzerland', city: 'Zurich', protocol: 'Privacy Relay / WireGuard', exitLabel: 'CH-ZRH-01' },
  { id: 'is-reykjavik', country: 'Iceland', city: 'Reykjavik', protocol: 'Privacy Relay / WireGuard', exitLabel: 'IS-RKV-02' },
  { id: 'nl-amsterdam', country: 'Netherlands', city: 'Amsterdam', protocol: 'Privacy Relay / WireGuard', exitLabel: 'NL-AMS-04' },
  { id: 'us-seattle', country: 'United States', city: 'Seattle', protocol: 'Privacy Relay / WireGuard', exitLabel: 'US-SEA-07' },
  { id: 'jp-tokyo', country: 'Japan', city: 'Tokyo', protocol: 'Privacy Relay / WireGuard', exitLabel: 'JP-TYO-03' },
  { id: 'de-frankfurt', country: 'Germany', city: 'Frankfurt', protocol: 'Privacy Relay / WireGuard', exitLabel: 'DE-FRA-05' },
];

export const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  {
    id: 'bm-1',
    title: 'Wikipedia',
    url: 'https://en.wikipedia.org/wiki/Chromium_(web_browser)',
    folder: 'Bookmarks Bar',
    createdAt: 1730000000000,
  },
  {
    id: 'bm-2',
    title: 'Hacker News',
    url: 'https://news.ycombinator.com',
    folder: 'Bookmarks Bar',
    createdAt: 1730000001000,
  },
  {
    id: 'bm-3',
    title: 'MDN Web Docs',
    url: 'https://developer.mozilla.org/en-US/',
    folder: 'Bookmarks Bar',
    createdAt: 1730000002000,
  },
  {
    id: 'bm-4',
    title: 'Example Domain',
    url: 'https://example.com',
    folder: 'Bookmarks Bar',
    createdAt: 1730000003000,
  },
  {
    id: 'bm-5',
    title: 'DuckDuckGo Lite',
    url: 'https://lite.duckduckgo.com/lite/',
    folder: 'Privacy & Search',
    createdAt: 1730000004000,
  },
  {
    id: 'bm-6',
    title: 'Windows .exe Builder',
    url: 'netcom://export-exe',
    folder: 'Bookmarks Bar',
    createdAt: 1730000005000,
  },
];

export const DEFAULT_SETTINGS: BrowserSettings = {
  theme: 'cybercyan',
  homePage: 'netcom://home',
  windowOpacity: 0.84,
  windowedMode: true,
  showBookmarksBar: true,
  searchEngine: 'netcom-instant',
  performanceMode: 'high-speed',
  tabSleepMinutes: 15,
  hardwareAcceleration: true,
};

export const DEFAULT_ADBLOCK: AdBlockConfig = {
  enabled: true,
  blockAds: true,
  blockTrackers: true,
  blockAnnoyances: true,
  blockMiners: true,
  cosmeticFiltering: true,
  customBlockDomains: [],
  allowlistDomains: [],
  totalBlockedLifetime: 0,
};

export const DEFAULT_VPN: VpnConfig = {
  enabled: true,
  regionId: 'ch-zurich',
  mode: 'privacy-relay',
  customProxyUrl: '',
  killSwitch: true,
  dnsOverHttps: true,
  webrtcProtection: true,
  stripTrackingHeaders: true,
  importedProfile: null,
};
