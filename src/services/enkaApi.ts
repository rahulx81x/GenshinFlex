import type {
  CachedGameStore,
  EnkaResponse,
  StoreCharacter,
} from '../types/enka';
import {
  getCachedGameStore,
  isGameStoreFresh,
  saveGameStore,
} from '../utils/storage';

// Tried in order. jsDelivr mirrors the same repo and is usually faster/more reliable.
const STORE_BASE_URLS = [
  'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store',
  'https://cdn.jsdelivr.net/gh/EnkaNetwork/API-docs@master/store',
];

export const SAMPLE_UID = '600001919';

export class EnkaApiError extends Error {
  status: number;
  retryAfterSeconds?: number;

  constructor(message: string, status: number, retryAfterSeconds?: number) {
    super(message);
    this.name = 'EnkaApiError';
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function getUiImageUrl(iconName: string): string {
  if (!iconName) return '';
  return `https://enka.network/ui/${iconName}.png`;
}

export function getFallbackUiImageUrl(iconName: string): string {
  if (!iconName) return '';
  return `https://gi.yatta.moe/assets/UI/${iconName}.png`;
}

export function detectServerFromUid(uid: string): {
  code: string;
  label: string;
  colorClass: string;
} | null {
  const trimmed = uid.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('18')) {
    return { code: 'ASIA', label: 'Asia (18)', colorClass: 'text-amber-300 bg-amber-500/15 border-amber-400/30' };
  }
  const first = trimmed[0];
  switch (first) {
    case '6':
      return { code: 'NA', label: 'America', colorClass: 'text-sky-300 bg-sky-500/15 border-sky-400/30' };
    case '7':
      return { code: 'EU', label: 'Europe', colorClass: 'text-violet-300 bg-violet-500/15 border-violet-400/30' };
    case '8':
      return { code: 'ASIA', label: 'Asia', colorClass: 'text-amber-300 bg-amber-500/15 border-amber-400/30' };
    case '9':
      return { code: 'SAR', label: 'TW / HK / MO', colorClass: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30' };
    case '1':
    case '2':
    case '3':
    case '5':
      return { code: 'CN', label: 'CN / Bilibili', colorClass: 'text-rose-300 bg-rose-500/15 border-rose-400/30' };
    default:
      return null;
  }
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return (await res.json()) as T;
}

async function fetchStoreFile<T>(file: string): Promise<T> {
  let lastErr: unknown;
  for (const base of STORE_BASE_URLS) {
    try {
      return await fetchJson<T>(`${base}/${file}`);
    } catch (err) {
      lastErr = err;
      console.warn(`[enkaApi] ${base}/${file} failed:`, err);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`Unable to fetch ${file}`);
}

export async function loadGameStore(forceRefresh = false): Promise<CachedGameStore> {
  const cached = getCachedGameStore();
  if (!forceRefresh && isGameStoreFresh(cached)) {
    return cached!;
  }

  try {
    // Only characters.json and loc.json exist in Enka's store. Weapon/artifact
    // names come straight from the showcase payload + loc.json, so they are
    // NOT fetched here (requesting non-existent files used to 404 and make the
    // entire store load fail, leaving only a few hardcoded characters working).
    const [characters, locAll] = await Promise.all([
      fetchStoreFile<Record<string, StoreCharacter>>('characters.json'),
      fetchStoreFile<Record<string, Record<string, string>>>('loc.json'),
    ]);

    const store: CachedGameStore = {
      fetchedAt: Date.now(),
      characters,
      loc: locAll.en ?? {},
    };

    saveGameStore(store);
    return store;
  } catch (err) {
    if (cached) {
      console.warn('[enkaApi] Store refresh failed, using stale cached store:', err);
      return cached;
    }
    throw err;
  }
}

function buildErrorFromResponse(res: Response): EnkaApiError {
  const retryHeader = res.headers.get('Retry-After');
  const retryAfter = retryHeader ? parseInt(retryHeader, 10) : undefined;

  switch (res.status) {
    case 400:
      return new EnkaApiError('Invalid UID format. Please enter a 9 or 10 digit UID.', 400);
    case 404:
      return new EnkaApiError('Player not found. Double-check your UID and try again.', 404);
    case 424:
      return new EnkaApiError(
        'Genshin Impact servers or Enka.Network are currently undergoing maintenance.',
        424
      );
    case 429:
      return new EnkaApiError(
        'Rate limited by Enka.Network. Please wait before refreshing.',
        429,
        Number.isFinite(retryAfter) ? retryAfter : 60
      );
    case 500:
    case 503:
      return new EnkaApiError(
        'Enka.Network is temporarily unavailable. Please try again shortly.',
        res.status
      );
    default:
      return new EnkaApiError(`Failed to fetch showcase (HTTP ${res.status}).`, res.status);
  }
}

export async function fetchUidShowcase(uid: string): Promise<{
  data: EnkaResponse;
  source: 'direct' | 'proxy';
}> {
  const cleanUid = uid.trim();
  if (!/^\d{9,10}$/.test(cleanUid)) {
    throw new EnkaApiError('UID must be 9 or 10 digits.', 400);
  }

  // 1. Attempt direct browser CORS GET request (no custom headers)
  let shouldFallbackToProxy = false;
  try {
    const directRes = await fetch(`https://enka.network/api/uid/${cleanUid}/`);
    if (directRes.ok) {
      const data = (await directRes.json()) as EnkaResponse;
      return { data, source: 'direct' };
    }
    // Fall back to proxy if Enka rejects browser request without User-Agent (403/400/412)
    if (directRes.status === 403 || directRes.status === 412) {
      shouldFallbackToProxy = true;
    } else {
      throw buildErrorFromResponse(directRes);
    }
  } catch (err) {
    if (err instanceof EnkaApiError) {
      throw err;
    }
    // Network/CORS failure -> fall back to Netlify Function proxy
    shouldFallbackToProxy = true;
  }

  if (shouldFallbackToProxy) {
    const proxyRes = await fetch(`/api/uid/${cleanUid}`);
    const contentType = proxyRes.headers.get('Content-Type') ?? '';
    if (!proxyRes.ok) {
      throw buildErrorFromResponse(proxyRes);
    }
    if (!contentType.includes('application/json')) {
      throw new EnkaApiError(
        'Direct Enka CORS request was blocked and the local /api/uid proxy is unavailable in this environment.',
        502
      );
    }
    const data = (await proxyRes.json()) as EnkaResponse;
    return { data, source: 'proxy' };
  }

  throw new EnkaApiError('Unable to reach Enka.Network.', 500);
}
