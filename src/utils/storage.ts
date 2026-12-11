import type {
  ArchivedAvatarEntry,
  CachedGameStore,
  CachedLivePayload,
  EnkaAvatarInfo,
  EnkaResponse,
  SplashPosition,
  StoreCharacter,
} from '../types/enka';

export const STORE_CACHE_KEY = 'genshin_flex_store_v6';
export const ACTIVE_UID_KEY = 'genshin_flex_uid';
export const LIVE_CACHE_PREFIX = 'genshin_flex_live_';
export const ARCHIVE_CACHE_PREFIX = 'genshin_flex_archive_';
export const RV_HIGHLIGHT_PREFIX = 'genshin_flex_rv_';
export const SPLASH_POS_PREFIX = 'genshin_flex_splash_';
export const THEME_KEY = 'genshin_flex_theme';
export const HIDE_UID_KEY = 'genshin_flex_hide_uid';

export type AppTheme = 'dark' | 'light';

export function getSavedTheme(): AppTheme {
  try {
    const val = localStorage.getItem(THEME_KEY);
    return val === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: AppTheme): void {
  safeSetItem(THEME_KEY, theme);
}

export function getSavedHideUid(): boolean {
  try {
    return localStorage.getItem(HIDE_UID_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveHideUid(hide: boolean): void {
  safeSetItem(HIDE_UID_KEY, hide ? 'true' : 'false');
}

export const DEFAULT_SPLASH_POSITION: SplashPosition = { x: 0, y: 0, scale: 1.15 };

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
  if (!parsed.characters || Object.keys(parsed.characters).length === 0) return null;
  if (!parsed.loc) {
    parsed.loc = {};
  }
  return parsed;
}

export function isGameStoreFresh(store: CachedGameStore | null): boolean {
  if (
    !store ||
    Object.keys(store.characters).length === 0 ||
    Object.keys(store.loc).length < 500
  ) {
    return false;
  }
  return Date.now() - store.fetchedAt < STORE_TTL_MS;
}

function compactCharactersForStorage(
  characters: Record<string, StoreCharacter>
): Record<string, StoreCharacter> {
  const out: Record<string, StoreCharacter> = {};
  for (const [id, c] of Object.entries(characters)) {
    out[id] = {
      Element: c.Element,
      SkillOrder: c.SkillOrder,
      Skills: c.Skills,
      ProudMap: c.ProudMap,
      NameTextMapHash: c.NameTextMapHash,
      SideIconName: c.SideIconName,
      QualityType: c.QualityType,
      Costumes: c.Costumes,
      Consts: c.Consts,
    };
  }
  return out;
}

export function saveGameStore(store: CachedGameStore): boolean {
  // Drop older store cache keys so they don't consume localStorage quota.
  try {
    localStorage.removeItem('genshin_flex_store_v1');
    localStorage.removeItem('genshin_flex_store_v2');
    localStorage.removeItem('genshin_flex_store_v3');
    localStorage.removeItem('genshin_flex_store_v4');
    localStorage.removeItem('genshin_flex_store_v5');
  } catch {
    /* ignore */
  }
  const leanStore: CachedGameStore = {
    fetchedAt: store.fetchedAt,
    characters: compactCharactersForStorage(store.characters),
    loc: store.loc,
    reliquarySets: store.reliquarySets,
  };
  return safeSetItem(STORE_CACHE_KEY, JSON.stringify(leanStore));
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

export function getSavedSplashPosition(avatarId: number): SplashPosition | null {
  const parsed = safeParseJson<Partial<SplashPosition>>(
    localStorage.getItem(`${SPLASH_POS_PREFIX}${avatarId}`)
  );
  if (
    !parsed ||
    typeof parsed.x !== 'number' ||
    typeof parsed.y !== 'number' ||
    typeof parsed.scale !== 'number'
  ) {
    return null;
  }
  return {
    x: parsed.x,
    y: parsed.y,
    scale: parsed.scale,
  };
}

export function saveSplashPosition(avatarId: number, pos: SplashPosition): void {
  safeSetItem(`${SPLASH_POS_PREFIX}${avatarId}`, JSON.stringify(pos));
}

export function clearSplashPosition(avatarId: number): void {
  localStorage.removeItem(`${SPLASH_POS_PREFIX}${avatarId}`);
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
      key.startsWith(RV_HIGHLIGHT_PREFIX) ||
      key.startsWith(SPLASH_POS_PREFIX)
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
      key.startsWith(RV_HIGHLIGHT_PREFIX) ||
      key.startsWith(SPLASH_POS_PREFIX)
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
