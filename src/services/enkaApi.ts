import type {
  CachedGameStore,
  EnkaAvatarInfo,
  EnkaElementKey,
  EnkaResponse,
  StoreCharacter,
} from '../types/enka';
import {
  getCachedGameStore,
  isGameStoreFresh,
  saveGameStore,
} from '../utils/storage';
import { extractReliquarySetId } from '../utils/enkaParser';

// /api/store serves live Enka/GitHub raw store without jsDelivr @master stale cache
const STORE_BASE_URLS = [
  '/api/store',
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

export function getProxyUiImageUrl(iconName: string): string {
  if (!iconName) return '';
  return `/api/ui/${iconName}.png`;
}

export function getProxyYattaUiImageUrl(iconName: string): string {
  if (!iconName) return '';
  return `/api/yatta-ui/${iconName}.png`;
}

export function detectServerFromUid(uid: string): {
  code: string;
  label: string;
  colorClass: string;
} | null {
  const trimmed = uid.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('18')) {
    return { code: 'ASIA', label: 'Asia (18)', colorClass: 'text-amber-300 bg-amber-500/15 border-amber-400/30 light:text-amber-700 light:bg-amber-500/12 light:border-amber-500/35' };
  }
  const first = trimmed[0];
  switch (first) {
    case '6':
      return { code: 'NA', label: 'America', colorClass: 'text-sky-300 bg-sky-500/15 border-sky-400/30 light:text-sky-700 light:bg-sky-500/12 light:border-sky-500/35' };
    case '7':
      return { code: 'EU', label: 'Europe', colorClass: 'text-violet-300 bg-violet-500/15 border-violet-400/30 light:text-violet-700 light:bg-violet-500/12 light:border-violet-500/35' };
    case '8':
      return { code: 'ASIA', label: 'Asia', colorClass: 'text-amber-300 bg-amber-500/15 border-amber-400/30 light:text-amber-700 light:bg-amber-500/12 light:border-amber-500/35' };
    case '9':
      return { code: 'SAR', label: 'TW / HK / MO', colorClass: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30 light:text-emerald-700 light:bg-emerald-500/12 light:border-emerald-500/35' };
    case '1':
    case '2':
    case '3':
    case '5':
      return { code: 'CN', label: 'CN / Bilibili', colorClass: 'text-rose-300 bg-rose-500/15 border-rose-400/30 light:text-rose-700 light:bg-rose-500/12 light:border-rose-500/35' };
    default:
      return null;
  }
}

async function fetchJson<T>(url: string, timeoutMs = 9000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} fetching ${url}`);
    }
    const text = await res.text();
    if (text.trimStart().startsWith('<')) {
      throw new Error(`Unexpected HTML response fetching ${url}`);
    }
    return JSON.parse(text) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchStoreFile<T>(file: string): Promise<T> {
  let lastErr: unknown;
  for (const base of STORE_BASE_URLS) {
    try {
      return await fetchJson<T>(`${base}/${file}`, 20000);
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
    // Load characters.json and loc.json independently so a loc failure never drops character icons/elements
    const [charRes, locRes] = await Promise.allSettled([
      fetchStoreFile<Record<string, StoreCharacter>>('characters.json'),
      fetchStoreFile<Record<string, Record<string, string>>>('loc.json'),
    ]);

    if (charRes.status === 'rejected') {
      throw charRes.reason;
    }

    const characters = charRes.value;
    const rawLoc = locRes.status === 'fulfilled' ? locRes.value : null;
    const loc = rawLoc
      ? ((rawLoc as Record<string, Record<string, string>>).en ??
          (rawLoc as unknown as Record<string, string>))
      : (cached?.loc ?? {});

    const store: CachedGameStore = {
      fetchedAt: Date.now(),
      characters,
      loc,
      reliquarySets: cached?.reliquarySets,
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

interface YattaAvatarPayload {
  response?: number;
  data?: {
    id?: number;
    rank?: number;
    name?: string;
    element?: EnkaElementKey;
    icon?: string;
    talent?: Record<
      string,
      {
        type?: number;
        icon?: string;
      }
    >;
    constellation?: Record<
      string,
      {
        icon?: string;
      }
    >;
  };
}

interface YattaReliquaryPayload {
  response?: number;
  data?: {
    id?: number;
    name?: string;
    suit?: Record<string, { name?: string }>;
  };
}

interface YattaWeaponPayload {
  response?: number;
  data?: {
    id?: number;
    name?: string;
  };
}

export function findMissingStoreKeys(
  store: CachedGameStore | null,
  avatars: EnkaAvatarInfo[]
): {
  missingAvatars: EnkaAvatarInfo[];
  missingRelicSetIds: string[];
  missingWeapons: Array<{ itemId: number; nameHash?: string | number }>;
} {
  const existingChars = store?.characters ?? {};
  const existingLoc = store?.loc ?? {};
  const existingSets = store?.reliquarySets ?? {};

  const missingAvatarMap = new Map<number, EnkaAvatarInfo>();
  const missingRelicSetIds = new Set<string>();
  const missingWeaponMap = new Map<number, { itemId: number; nameHash?: string | number }>();

  for (const av of avatars) {
    const compositeKey = av.skillDepotId ? `${av.avatarId}-${av.skillDepotId}` : null;
    const hasChar =
      (compositeKey && existingChars[compositeKey]) ||
      Boolean(existingChars[String(av.avatarId)]);
    if (!hasChar) {
      missingAvatarMap.set(av.avatarId, av);
    }

    for (const item of av.equipList ?? []) {
      if (item.flat?.itemType === 'ITEM_RELIQUARY') {
        const setId = extractReliquarySetId(item.flat.icon);
        const setHash = item.flat.setNameTextMapHash;
        const pieceHash = item.flat.nameTextMapHash;
        const hasSetName =
          (setHash !== undefined && Boolean(existingLoc[String(setHash)])) ||
          (setId !== null && Boolean(existingSets[setId]?.name));
        const hasPieceName =
          (pieceHash !== undefined && Boolean(existingLoc[String(pieceHash)])) ||
          (setId !== null &&
            Boolean(existingSets[setId]?.pieces?.[item.flat.equipType ?? 'EQUIP_BRACER']));

        if (setId && (!hasSetName || !hasPieceName) && !existingSets[setId]) {
          missingRelicSetIds.add(setId);
        }
      } else if (item.flat?.itemType === 'ITEM_WEAPON') {
        const wHash = item.flat.nameTextMapHash;
        if (wHash !== undefined && !existingLoc[String(wHash)]) {
          missingWeaponMap.set(item.itemId, {
            itemId: item.itemId,
            nameHash: wHash,
          });
        }
      }
    }
  }

  return {
    missingAvatars: Array.from(missingAvatarMap.values()),
    missingRelicSetIds: Array.from(missingRelicSetIds),
    missingWeapons: Array.from(missingWeaponMap.values()),
  };
}

export async function hydrateMissingStoreData(
  baseStore: CachedGameStore | null,
  avatars: EnkaAvatarInfo[],
  onlyKeys?: {
    avatarIds?: Set<number>;
    relicSetIds?: Set<string>;
    weaponIds?: Set<number>;
  }
): Promise<CachedGameStore | null> {
  if (avatars.length === 0) return baseStore;

  const existingChars = baseStore?.characters ?? {};
  const existingLoc = baseStore?.loc ?? {};
  const existingSets = baseStore?.reliquarySets ?? {};

  const detected = findMissingStoreKeys(baseStore, avatars);
  const missingAvatars = onlyKeys?.avatarIds
    ? detected.missingAvatars.filter((a) => onlyKeys.avatarIds!.has(a.avatarId))
    : detected.missingAvatars;
  const missingRelicSetIds = onlyKeys?.relicSetIds
    ? detected.missingRelicSetIds.filter((id) => onlyKeys.relicSetIds!.has(id))
    : detected.missingRelicSetIds;
  const missingWeapons = onlyKeys?.weaponIds
    ? detected.missingWeapons.filter((w) => onlyKeys.weaponIds!.has(w.itemId))
    : detected.missingWeapons;

  if (
    missingAvatars.length === 0 &&
    missingRelicSetIds.length === 0 &&
    missingWeapons.length === 0
  ) {
    return baseStore;
  }

  const addedChars: Record<string, StoreCharacter> = {};
  const addedLoc: Record<string, string> = {};
  const addedSets: Record<string, { name: string; pieces?: Record<string, string> }> = {};

  await Promise.all([
    ...missingAvatars.map(async (av) => {
      const urls = [
        `/api/yatta-avatar/${av.avatarId}`,
        `https://gi.yatta.moe/api/v2/en/avatar/${av.avatarId}`,
      ];
      for (const url of urls) {
        try {
          const payload = await fetchJson<YattaAvatarPayload>(url, 6000);
          const d = payload?.data;
          if (!d?.name) continue;

          const nameHash = `yatta_name_${av.avatarId}`;
          addedLoc[nameHash] = d.name;

          const skillIds = Object.keys(av.skillLevelMap ?? {}).map((k) => Number(k));
          const yattaCombatTalents = Object.values(d.talent ?? {}).filter(
            (t) => t && (t.type === 0 || t.type === 1) && t.icon
          );
          const skillsMap: Record<string, string> = {};
          skillIds.slice(0, 3).forEach((sid, idx) => {
            const icon = yattaCombatTalents[idx]?.icon;
            if (icon) skillsMap[String(sid)] = icon;
          });

          const sideIcon = d.icon
            ? d.icon.replace(/^UI_AvatarIcon_(?!Side_)/, 'UI_AvatarIcon_Side_')
            : undefined;

          const constsList = Object.entries(d.constellation ?? {})
            .sort(([a], [b]) => Number(a) - Number(b))
            .map(([, entry]) => entry?.icon)
            .filter((ic): ic is string => Boolean(ic));

          addedChars[String(av.avatarId)] = {
            Element: d.element,
            NameTextMapHash: nameHash,
            SideIconName: sideIcon,
            QualityType: d.rank === 4 ? 'QUALITY_PURPLE' : 'QUALITY_ORANGE',
            SkillOrder: skillIds.slice(0, 3),
            Skills: skillsMap,
            Consts: constsList.length > 0 ? constsList : undefined,
          };
          break;
        } catch {
          // Try next endpoint
        }
      }
    }),
    ...missingRelicSetIds.map(async (setId) => {
      const urls = [
        `/api/yatta-reliquary/${setId}`,
        `https://gi.yatta.moe/api/v2/en/reliquary/${setId}`,
      ];
      for (const url of urls) {
        try {
          const payload = await fetchJson<YattaReliquaryPayload>(url, 6000);
          const d = payload?.data;
          if (!d?.name) continue;

          const pieces: Record<string, string> = {};
          if (d.suit) {
            for (const [slotKey, pieceObj] of Object.entries(d.suit)) {
              if (pieceObj?.name) {
                pieces[slotKey] = pieceObj.name;
              }
            }
          }
          addedSets[setId] = { name: d.name, pieces };

          // Also backfill loc hashes for all matching equipped artifacts
          for (const av of avatars) {
            for (const item of av.equipList ?? []) {
              if (item.flat?.itemType !== 'ITEM_RELIQUARY') continue;
              if (extractReliquarySetId(item.flat.icon) !== setId) continue;
              if (item.flat.setNameTextMapHash !== undefined) {
                addedLoc[String(item.flat.setNameTextMapHash)] = d.name;
              }
              const slot = item.flat.equipType;
              if (slot && pieces[slot] && item.flat.nameTextMapHash !== undefined) {
                addedLoc[String(item.flat.nameTextMapHash)] = pieces[slot];
              }
            }
          }
          break;
        } catch {
          // Try next endpoint
        }
      }
    }),
    ...missingWeapons.map(async (weapon) => {
      const urls = [
        `/api/yatta-weapon/${weapon.itemId}`,
        `https://gi.yatta.moe/api/v2/en/weapon/${weapon.itemId}`,
      ];
      for (const url of urls) {
        try {
          const payload = await fetchJson<YattaWeaponPayload>(url, 6000);
          const d = payload?.data;
          if (!d?.name) continue;
          if (weapon.nameHash !== undefined) {
            addedLoc[String(weapon.nameHash)] = d.name;
          }
          break;
        } catch {
          // Try next endpoint
        }
      }
    }),
  ]);

  if (
    Object.keys(addedChars).length === 0 &&
    Object.keys(addedLoc).length === 0 &&
    Object.keys(addedSets).length === 0
  ) {
    return baseStore;
  }

  const merged: CachedGameStore = {
    fetchedAt: baseStore?.fetchedAt ?? Date.now(),
    characters: { ...existingChars, ...addedChars },
    loc: { ...existingLoc, ...addedLoc },
    reliquarySets: { ...existingSets, ...addedSets },
  };
  saveGameStore(merged);
  return merged;
}
