import dns from 'node:dns/promises';
import net from 'node:net';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
]);

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower === '::') return true;
  if (lower.startsWith('::ffff:')) {
    const mappedV4 = lower.slice(7);
    if (net.isIPv4(mappedV4)) return isPrivateIPv4(mappedV4);
  }
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA fc00::/7
  if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
    return true; // Link-local fe80::/10
  }
  if (lower.startsWith('ff')) return true; // Multicast
  return false;
}

export function isBlockedIp(ip: string): boolean {
  const ipVersion = net.isIP(ip);
  if (ipVersion === 4) return isPrivateIPv4(ip);
  if (ipVersion === 6) return isPrivateIPv6(ip);
  return true;
}

export async function validatePublicHttpUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid URL format.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS protocols are allowed.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Embedded credentials in URLs are not permitted.');
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!host || BLOCKED_HOSTNAMES.has(host) || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')) {
    throw new Error('Access to local or internal network addresses is blocked.');
  }

  // Strip brackets for raw IPv6 literals
  const unbracketed = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  if (net.isIP(unbracketed)) {
    if (isBlockedIp(unbracketed)) {
      throw new Error('Access to private or reserved IP ranges is blocked.');
    }
    return parsed;
  }

  let records: { address: string; family: number }[];
  try {
    records = await dns.lookup(host, { all: true });
  } catch {
    throw new Error(`Could not resolve domain: ${host}`);
  }

  if (!records.length) {
    throw new Error(`No DNS records found for ${host}`);
  }

  for (const rec of records) {
    if (isBlockedIp(rec.address)) {
      throw new Error('Resolved destination points to a private or restricted network.');
    }
  }

  return parsed;
}

export interface SafeFetchResult {
  finalUrl: string;
  status: number;
  contentType: string;
  bodyText: string;
  loadTimeMs: number;
}

export async function safeFetchPublicUrl(
  rawUrl: string,
  options: { vpnPrivacyHeaders?: boolean; maxBytes?: number; timeoutMs?: number } = {}
): Promise<SafeFetchResult> {
  const maxBytes = options.maxBytes ?? 2_200_000;
  const timeoutMs = options.timeoutMs ?? 8000;
  const startTime = Date.now();

  let currentUrl = (await validatePublicHttpUrl(rawUrl)).toString();
  const maxRedirects = 3;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const headers: Record<string, string> = {
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': options.vpnPrivacyHeaders ? 'en-US,en;q=0.5' : 'en-US,en;q=0.9',
        'User-Agent': options.vpnPrivacyHeaders
          ? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
          : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) NetCom/1.0 Chrome/131.0.0.0 Safari/537.36',
        DNT: '1',
        'Sec-GPC': '1',
      };

      const res = await fetch(currentUrl, {
        method: 'GET',
        headers,
        redirect: 'manual',
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) {
          throw new Error('Redirect response missing Location header.');
        }
        const resolvedNext = new URL(location, currentUrl).toString();
        currentUrl = (await validatePublicHttpUrl(resolvedNext)).toString();
        continue;
      }

      const contentType = res.headers.get('content-type') || 'text/html; charset=utf-8';
      const reader = res.body?.getReader();
      if (!reader) {
        return {
          finalUrl: currentUrl,
          status: res.status,
          contentType,
          bodyText: '',
          loadTimeMs: Date.now() - startTime,
        };
      }

      const chunks: Uint8Array[] = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          received += value.byteLength;
          if (received > maxBytes) {
            chunks.push(value.subarray(0, value.byteLength - (received - maxBytes)));
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
      }

      const merged = new Uint8Array(Math.min(received, maxBytes));
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.byteLength;
      }
      const bodyText = new TextDecoder('utf-8', { fatal: false }).decode(merged);

      return {
        finalUrl: currentUrl,
        status: res.status,
        contentType,
        bodyText,
        loadTimeMs: Date.now() - startTime,
      };
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Connection timed out while waiting for remote host.');
      }
      throw err;
    }
  }

  throw new Error('Too many redirects.');
}
