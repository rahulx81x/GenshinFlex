import type {
  ArchivedAvatarEntry,
  CachedGameStore,
  CachedLivePayload,
  EnkaAvatarInfo,
  EnkaResponse,
} from '../types/enka';

export const STORE_CACHE_KEY = 'genshin_flex_store_v2';
export const ACTIVE_UID_KEY = 'genshin_flex_uid';
export const LIVE_CACHE_PREFIX = 'genshin_flex_live_';
export const ARCHIVE_CACHE_PREFIX = 'genshin_flex_archive_';
export const RV_HIGHLIGHT_PREFIX = 'genshin_flex_rv_';

export const STORE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.warn(`[storage] Failed to write key "${key}":`, err);
    return false;
  }
}

// 1. Static Game Store Cache (24h TTL)
export function getCachedGameStore(): CachedGameStore | null {
  const parsed = safeParseJson<CachedGameStore>(localStorage.getItem(STORE_CACHE_KEY));
  if (!parsed || typeof parsed.fetchedAt !== 'number') return null;
  if (!parsed.characters || !parsed.loc) return null;
  return parsed;
}

export function isGameStoreFresh(store: CachedGameStore | null): boolean {
  if (!store) return false;
  return Date.now() - store.fetchedAt < STORE_TTL_MS;
}

export function saveGameStore(store: CachedGameStore): boolean {
  // Drop the old (v1) cache key so it doesn't eat the localStorage quota.
  try {
    localStorage.removeItem('genshin_flex_store_v1');
  } catch {
    /* ignore */
  }
  return safeSetItem(STORE_CACHE_KEY, JSON.stringify(store));
}

// 2. Active UID & Live Payload Cache
export function getSavedUid(): string | null {
  const uid = localStorage.getItem(ACTIVE_UID_KEY);
  return uid && /^\d{9,10}$/.test(uid) ? uid : null;
}

export function saveActiveUid(uid: string): void {
  safeSetItem(ACTIVE_UID_KEY, uid);
}

export function getLivePayload(uid: string): CachedLivePayload | null {
  return safeParseJson<CachedLivePayload>(
    localStorage.getItem(`${LIVE_CACHE_PREFIX}${uid}`)
  );
}

export function saveLivePayload(
  uid: string,
  data: EnkaResponse,
  ttlSeconds: number,
  isSample = false
): CachedLivePayload {
  const payload: CachedLivePayload = {
    uid,
    fetchedAt: Date.now(),
    ttl: Math.max(0, ttlSeconds),
    data,
    isSample,
  };
  safeSetItem(`${LIVE_CACHE_PREFIX}${uid}`, JSON.stringify(payload));
  return payload;
}

// 3. Local Character Build Archive
export function getArchivedAvatars(uid: string): Record<string, ArchivedAvatarEntry> {
  const parsed = safeParseJson<Record<string, ArchivedAvatarEntry>>(
    localStorage.getItem(`${ARCHIVE_CACHE_PREFIX}${uid}`)
  );
  return parsed ?? {};
}

export function mergeAvatarsIntoArchive(
  uid: string,
  avatars: EnkaAvatarInfo[]
): Record<string, ArchivedAvatarEntry> {
  const current = getArchivedAvatars(uid);
  const now = Date.now();
  const next: Record<string, ArchivedAvatarEntry> = { ...current };

  for (const avatar of avatars) {
    if (!avatar?.avatarId) continue;
    next[String(avatar.avatarId)] = {
      avatar,
      archivedAt: now,
    };
  }

  safeSetItem(`${ARCHIVE_CACHE_PREFIX}${uid}`, JSON.stringify(next));
  return next;
}

export function removeArchivedAvatar(
  uid: string,
  avatarId: number
): Record<string, ArchivedAvatarEntry> {
  const current = getArchivedAvatars(uid);
  const next = { ...current };
  delete next[String(avatarId)];
  safeSetItem(`${ARCHIVE_CACHE_PREFIX}${uid}`, JSON.stringify(next));
  return next;
}

// Optional: Per-character highlighted substats preference for RV%
export function getSavedHighlightedSubstats(avatarId: number): string[] | null {
  return safeParseJson<string[]>(
    localStorage.getItem(`${RV_HIGHLIGHT_PREFIX}${avatarId}`)
  );
}

export function saveHighlightedSubstats(avatarId: number, props: string[]): void {
  safeSetItem(`${RV_HIGHLIGHT_PREFIX}${avatarId}`, JSON.stringify(props));
}

// 4. Clear / Reset Controls
export function clearActiveUid(uid?: string | null, wipeArchive = false): void {
  localStorage.removeItem(ACTIVE_UID_KEY);
  if (wipeArchive && uid) {
    localStorage.removeItem(`${ARCHIVE_CACHE_PREFIX}${uid}`);
    localStorage.removeItem(`${LIVE_CACHE_PREFIX}${uid}`);
  }
}

export function clearAllCache(): void {
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    if (
      key === STORE_CACHE_KEY ||
      key === ACTIVE_UID_KEY ||
      key.startsWith(LIVE_CACHE_PREFIX) ||
      key.startsWith(ARCHIVE_CACHE_PREFIX) ||
      key.startsWith(RV_HIGHLIGHT_PREFIX)
    ) {
      keysToRemove.push(key);
    }
  }
  for (const key of keysToRemove) {
    localStorage.removeItem(key);
  }
}

export function getCacheStats(): {
  hasStore: boolean;
  liveUids: number;
  archivedBuilds: number;
  approxBytes: number;
} {
  let hasStore = false;
  let liveUids = 0;
  let archivedBuilds = 0;
  let approxBytes = 0;

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    if (
      key === STORE_CACHE_KEY ||
      key === ACTIVE_UID_KEY ||
      key.startsWith(LIVE_CACHE_PREFIX) ||
      key.startsWith(ARCHIVE_CACHE_PREFIX) ||
      key.startsWith(RV_HIGHLIGHT_PREFIX)
    ) {
      const val = localStorage.getItem(key) ?? '';
      approxBytes += (key.length + val.length) * 2;
      if (key === STORE_CACHE_KEY) hasStore = true;
      if (key.startsWith(LIVE_CACHE_PREFIX)) liveUids += 1;
      if (key.startsWith(ARCHIVE_CACHE_PREFIX)) {
        const parsed = safeParseJson<Record<string, ArchivedAvatarEntry>>(val);
        if (parsed) archivedBuilds += Object.keys(parsed).length;
      }
    }
  }

  return { hasStore, liveUids, archivedBuilds, approxBytes };
}
