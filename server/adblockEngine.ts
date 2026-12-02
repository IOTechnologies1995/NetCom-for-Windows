export interface BlockedEntry {
  category: 'Ads' | 'Trackers' | 'Annoyances' | 'Miners' | 'Custom' | 'Active Scripts';
  target: string;
}

export interface AdBlockOptions {
  enabled: boolean;
  blockAds: boolean;
  blockTrackers: boolean;
  blockAnnoyances: boolean;
  blockMiners: boolean;
  cosmeticFiltering: boolean;
  customBlockDomains: string[];
  allowlistDomains: string[];
}

export const AD_DOMAINS = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'adservice.google.com',
  'adnxs.com',
  'amazon-adsystem.com',
  'taboola.com',
  'outbrain.com',
  'criteo.com',
  'pubmatic.com',
  'rubiconproject.com',
  'openx.net',
  'casalemedia.com',
  'media.net',
  'moatads.com',
  'adsafeprotected.com',
  'popads.net',
  'propellerads.com',
  'revcontent.com',
  'mgid.com',
  'buysellads.com',
  'carbonads.net',
  'adroll.com',
];

export const TRACKER_DOMAINS = [
  'google-analytics.com',
  'googletagmanager.com',
  'connect.facebook.net',
  'facebook.com/tr',
  'pixel.wp.com',
  'hotjar.com',
  'mixpanel.com',
  'segment.io',
  'segment.com',
  'amplitude.com',
  'fullstory.com',
  'clarity.ms',
  'scorecardresearch.com',
  'quantserve.com',
  'newrelic.com',
  'nr-data.net',
  'sentry.io',
  'chartbeat.com',
  'parsely.com',
  'tiktok.com/i18n/pixel',
  'snap.licdn.com',
  'bat.bing.com',
];

export const ANNOYANCE_DOMAINS = [
  'cookielaw.org',
  'onetrust.com',
  'cookiebot.com',
  'quantcast.mgr.consensu.org',
  'trustarc.com',
  'intercom.io',
  'drift.com',
  'zendesk.com/embeddable',
  'onesignal.com',
  'pushengage.com',
];

export const MINER_DOMAINS = [
  'coinhive.com',
  'coin-hive.com',
  'cryptoloot.pro',
  'minero.cc',
  'webminepool.com',
  'authedmine.com',
];

function matchesDomainList(urlOrSnippet: string, list: string[]): string | null {
  const lower = urlOrSnippet.toLowerCase();
  for (const domain of list) {
    if (domain && lower.includes(domain.toLowerCase())) {
      return domain;
    }
  }
  return null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveSafeUrl(rawHref: string, baseUrl: string): string | null {
  const trimmed = rawHref.trim();
  if (!trimmed || trimmed.startsWith('#')) return trimmed || null;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/html') ||
    lower.startsWith('file:')
  ) {
    return null;
  }
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
      return resolved.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export interface SanitizeResult {
  title: string;
  sanitizedHtml: string;
  blockedItems: BlockedEntry[];
  blockedCount: number;
}

export function sanitizeAndFilterHtml(
  rawHtml: string,
  baseUrl: string,
  opts: AdBlockOptions,
  frameQueryFlags: string
): SanitizeResult {
  const blockedItems: BlockedEntry[] = [];
  const hostname = (() => {
    try {
      return new URL(baseUrl).hostname.toLowerCase();
    } catch {
      return '';
    }
  })();

  const isAllowlisted = opts.allowlistDomains.some(
    (d) => d && (hostname === d.toLowerCase() || hostname.endsWith(`.${d.toLowerCase()}`))
  );
  const activeBlocking = opts.enabled && !isAllowlisted;

  const classifyUrl = (urlStr: string): BlockedEntry | null => {
    if (!activeBlocking) return null;
    if (opts.customBlockDomains.length) {
      const m = matchesDomainList(urlStr, opts.customBlockDomains);
      if (m) return { category: 'Custom', target: m };
    }
    if (opts.blockMiners) {
      const m = matchesDomainList(urlStr, MINER_DOMAINS);
      if (m) return { category: 'Miners', target: m };
    }
    if (opts.blockAds) {
      const m = matchesDomainList(urlStr, AD_DOMAINS);
      if (m) return { category: 'Ads', target: m };
    }
    if (opts.blockTrackers) {
      const m = matchesDomainList(urlStr, TRACKER_DOMAINS);
      if (m) return { category: 'Trackers', target: m };
    }
    if (opts.blockAnnoyances) {
      const m = matchesDomainList(urlStr, ANNOYANCE_DOMAINS);
      if (m) return { category: 'Annoyances', target: m };
    }
    return null;
  };

  // Extract page title
  const titleMatch = rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch
    ? titleMatch[1].replace(/\s+/g, ' ').trim().slice(0, 140)
    : hostname || baseUrl;

  let html = rawHtml;

  // Strip <script> blocks and inspect their src/content for ad/tracker telemetry
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (_full, attrs: string, inner: string) => {
    const srcMatch = attrs.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const targetSrc = srcMatch ? srcMatch[1] || srcMatch[2] || srcMatch[3] || '' : '';
    const hit = classifyUrl(targetSrc || inner.slice(0, 500));
    if (hit) {
      blockedItems.push(hit);
    }
    return '';
  });

  // Strip <iframe>, <object>, <embed>, <applet>, <meta http-equiv="refresh">
  html = html.replace(/<iframe\b([^>]*)>[\s\S]*?<\/iframe>/gi, (_full, attrs: string) => {
    const srcMatch = attrs.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const targetSrc = srcMatch ? srcMatch[1] || srcMatch[2] || srcMatch[3] || '' : 'embedded-frame';
    const hit = classifyUrl(targetSrc);
    if (hit) {
      blockedItems.push(hit);
    } else if (activeBlocking && /ad|banner|sponsor|promo/i.test(attrs)) {
      blockedItems.push({ category: 'Ads', target: targetSrc.slice(0, 80) });
    }
    return '';
  });

  html = html.replace(/<(object|embed|applet)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  html = html.replace(/<(embed|applet)\b[^>]*\/?>/gi, '');
  html = html.replace(/<meta\b[^>]*http-equiv\s*=\s*["']?(refresh|content-security-policy)["']?[^>]*>/gi, '');
  html = html.replace(/<base\b[^>]*>/gi, '');

  // Filter ad/tracker images and tracking pixels (1x1 beacons)
  html = html.replace(/<img\b([^>]*)>/gi, (full, attrs: string) => {
    const srcMatch = attrs.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const rawSrc = srcMatch ? srcMatch[1] || srcMatch[2] || srcMatch[3] || '' : '';
    const hit = classifyUrl(rawSrc);
    if (hit) {
      blockedItems.push(hit);
      return '';
    }
    if (activeBlocking && opts.blockTrackers && /\bwidth\s*=\s*["']?1["']?/i.test(attrs) && /\bheight\s*=\s*["']?1["']?/i.test(attrs)) {
      blockedItems.push({ category: 'Trackers', target: rawSrc.slice(0, 80) || '1x1 tracking pixel' });
      return '';
    }
    if (rawSrc && !rawSrc.startsWith('data:image/')) {
      const resolved = resolveSafeUrl(rawSrc, baseUrl);
      if (resolved) {
        const updatedAttrs = attrs.replace(
          /\bsrc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i,
          `src="${escapeHtml(resolved)}" referrerpolicy="no-referrer"`
        );
        return `<img ${updatedAttrs}>`;
      }
      return '';
    }
    return full;
  });

  // Resolve stylesheet <link href="..."> and block tracker preconnects
  html = html.replace(/<link\b([^>]*)>/gi, (full, attrs: string) => {
    const hrefMatch = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const rawHref = hrefMatch ? hrefMatch[1] || hrefMatch[2] || hrefMatch[3] || '' : '';
    const hit = classifyUrl(rawHref);
    if (hit) {
      blockedItems.push(hit);
      return '';
    }
    if (rawHref) {
      const resolved = resolveSafeUrl(rawHref, baseUrl);
      if (resolved) {
        const updatedAttrs = attrs.replace(
          /\bhref\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i,
          `href="${escapeHtml(resolved)}"`
        );
        return `<link ${updatedAttrs}>`;
      }
    }
    return full;
  });

  // Strip inline JS event handlers (onclick, onload, onerror, etc.)
  html = html.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // Rewrite <a href="..."> so clicks stay inside NetCom's sandboxed proxy frame
  html = html.replace(/<a\b([^>]*?)href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))([^>]*)>/gi, (_full, pre: string, d1: string, d2: string, d3: string, post: string) => {
    const rawHref = d1 ?? d2 ?? d3 ?? '';
    if (rawHref.startsWith('#')) {
      return `<a${pre}href="${escapeHtml(rawHref)}"${post}>`;
    }
    const resolved = resolveSafeUrl(rawHref, baseUrl);
    if (!resolved) {
      return `<a${pre}href="#"${post}>`;
    }
    const cleanPre = pre.replace(/\btarget\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    const cleanPost = post.replace(/\btarget\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    const proxiedHref = `/api/browse-frame?url=${encodeURIComponent(resolved)}${frameQueryFlags}`;
    return `<a${cleanPre}href="${escapeHtml(proxiedHref)}" target="_self"${cleanPost}>`;
  });

  // Cosmetic ad-container CSS hiding (Real EasyList cosmetic rules)
  const cosmeticCss =
    activeBlocking && opts.cosmeticFiltering
      ? `
      [id*="google_ads"], [class*="adsbygoogle"], [class*="ad-banner"], [class*="ad-slot"],
      [class*="sponsored-ad"], [data-ad-slot], [data-ad-client], .taboola, #taboola-below-article-thumbnails,
      .outbrain, .OUTBRAIN, .ad-container, .advertisement, .cookie-banner, #onetrust-banner-sdk,
      #CybotCookiebotDialog {
        display: none !important;
        visibility: hidden !important;
      }`
      : '';

  const netcomInjectHead = `
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: http: data:; style-src 'unsafe-inline' https: http:; font-src https: http: data:; media-src https: http:; script-src 'none'; object-src 'none';">
    <style>
      html, body { max-width: 100%; overflow-x: hidden; }
      img { max-width: 100%; height: auto; }
      ${cosmeticCss}
    </style>
  `;

  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, (match) => `${match}${netcomInjectHead}`);
  } else {
    html = `<!doctype html><html><head><meta charset="utf-8">${netcomInjectHead}</head><body>${html}</body></html>`;
  }

  return {
    title,
    sanitizedHtml: html,
    blockedItems: blockedItems.slice(0, 60),
    blockedCount: blockedItems.length,
  };
}
