import type {
  CachedGameStore,
  EnkaAvatarInfo,
  EnkaElementKey,
  EnkaResponse,
  GenshinElement,
  StoreCharacter,
} from '../types/enka';
import {
  getCachedGameStore,
  isGameStoreFresh,
  saveGameStore,
} from '../utils/storage';
import {
  extractReliquarySetId,
  inferTravelerElement,
  orderAvatarSkillIds,
} from '../utils/enkaParser';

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

function normalizeIconName(iconName: string): string {
  if (!iconName) return '';
  return iconName
    .replace(/^\/?(?:api\/)?(?:ui|assets\/UI)\//i, '')
    .replace(/\.png$/i, '');
}

export function getUiImageUrl(iconName: string): string {
  const clean = normalizeIconName(iconName);
  if (!clean) return '';
  return `https://enka.network/ui/${clean}.png`;
}

export function getFallbackUiImageUrl(iconName: string): string {
  const clean = normalizeIconName(iconName);
  if (!clean) return '';
  return `https://gi.yatta.moe/assets/UI/${clean}.png`;
}

export function getProxyUiImageUrl(iconName: string): string {
  const clean = normalizeIconName(iconName);
  if (!clean) return '';
  return `/api/ui/${clean}.png`;
}

export function getProxyYattaUiImageUrl(iconName: string): string {
  const clean = normalizeIconName(iconName);
  if (!clean) return '';
  return `/api/yatta-ui/${clean}.png`;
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

interface YattaCostumeEntry {
  id?: number | string;
  icon?: string;
  art?: string;
  sideIconName?: string;
}

interface YattaTalentEntry {
  type?: number;
  name?: string;
  description?: string;
  icon?: string;
  promote?: Record<
    string,
    {
      description?: string[];
      params?: number[];
    }
  >;
}

interface YattaConstellationEntry {
  name?: string;
  description?: string;
  icon?: string;
}

interface YattaAvatarPayload {
  response?: number;
  data?: {
    id?: number | string;
    rank?: number;
    name?: string;
    element?: EnkaElementKey;
    icon?: string;
    talent?: Record<string, YattaTalentEntry>;
    constellation?: Record<string, YattaConstellationEntry>;
    other?: {
      costume?: YattaCostumeEntry[] | Record<string, YattaCostumeEntry>;
    };
  };
}

interface YattaReliquaryPayload {
  response?: number;
  data?: {
    id?: number;
    name?: string;
    affixList?: Record<string, string>;
    suit?: Record<string, { name?: string; description?: string; icon?: string }>;
  };
}

export interface CharacterTalentDetail {
  slotIndex: number;
  slotLabel: 'Normal Attack' | 'Elemental Skill' | 'Elemental Burst';
  name: string;
  description: string;
  icon: string;
  promoteByLevel: Record<number, { description: string[]; params: number[] }>;
}

export interface CharacterConstellationDetail {
  level: number;
  name: string;
  description: string;
  icon: string;
}

export interface CharacterDetailData {
  talents: CharacterTalentDetail[];
  constellations: CharacterConstellationDetail[];
}

export interface ReliquaryDetailData {
  id: string;
  name: string;
  setEffects: Array<{ pieces: 2 | 4; text: string }>;
  suit: Record<string, { name: string; description: string; icon?: string }>;
}

export interface WeaponDetailData {
  id: number;
  name: string;
  type?: string;
  description: string;
  affixes: Array<{
    name: string;
    upgradeDescriptions: Record<number, string>;
  }>;
}

export function cleanGenshinMarkup(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/^#/, '')
    .replace(/\{NON_BREAK_SPACE\}/gi, ' ')
    .replace(/\{LINK#[^}]*\}([\s\S]*?)\{\/LINK\}/gi, '$1')
    .replace(/\{\/?LINK(?:#[^}]*)?\}/gi, '')
    .replace(/\{LAYOUT_MOBILE#[^}]*\}/gi, '')
    .replace(/\{LAYOUT_PS\d*#[^}]*\}/gi, '')
    .replace(/\{LAYOUT_[A-Z0-9_]+#([^}]*)\}/gi, '$1')
    .replace(/\{M#([^}]*)\}\{F#[^}]*\}/gi, '$1')
    .replace(/\{F#[^}]*\}\{M#([^}]*)\}/gi, '$1')
    .replace(/\{[MF]#([^}]*)\}/gi, '$1')
    .replace(/\{REALNAME\[ID\(2\)[^\]]*\]\}/gi, 'Wanderer')
    .replace(/\{REALNAME\[[^\]]*\]\}/gi, 'Traveler')
    .replace(/\{NICKNAME\}/gi, 'Traveler')
    .replace(/\{SPRITE_PRESET#[^}]*\}/gi, '')
    .replace(/<\/?(?:color|i|b|u)(?:=[^>]+)?>/gi, '')
    .replace(/\\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatSingleParam(val: number, fmt = ''): string {
  if (!Number.isFinite(val)) return '—';
  switch (fmt.toUpperCase()) {
    case 'P':
      return `${Math.round(val * 100)}%`;
    case 'F1P':
      return `${(val * 100).toFixed(1)}%`;
    case 'F2P':
      return `${(val * 100).toFixed(2)}%`;
    case 'I':
      return String(Math.round(val));
    case 'F1':
      return val.toFixed(1);
    case 'F2':
      return val.toFixed(2);
    default:
      return Number.isInteger(val) ? String(val) : val.toFixed(1);
  }
}

export function formatTalentParamLines(
  descLines: string[],
  params: number[]
): Array<{ label: string; value: string }> {
  const rows: Array<{ label: string; value: string }> = [];
  for (const line of descLines) {
    if (!line || !line.includes('|')) continue;
    const [rawLabel, rawVal] = line.split('|');
    const label = cleanGenshinMarkup(rawLabel);
    if (!label) continue;
    const formattedVal = cleanGenshinMarkup(
      rawVal.replace(/\{param(\d+)(?::([^}]+))?\}/gi, (_, idxStr: string, fmt?: string) => {
        const idx = Number(idxStr) - 1;
        return formatSingleParam(params[idx] ?? 0, fmt ?? '');
      })
    );
    if (formattedVal) {
      rows.push({ label, value: formattedVal });
    }
  }
  return rows;
}

type YattaWeaponUpgradeItem =
  | string
  | {
      description?: string;
      desc?: string;
    };

interface YattaWeaponPayload {
  response?: number;
  data?: {
    id?: number;
    name?: string;
    type?: string;
    description?: string;
    affix?: Record<
      string,
      {
        name?: string;
        upgrade?: Record<string, YattaWeaponUpgradeItem> | YattaWeaponUpgradeItem[];
      }
    >;
  };
}

const ENKA_TO_YATTA_ELEMENT_SLUG: Record<EnkaElementKey, string> = {
  Fire: 'pyro',
  Water: 'hydro',
  Wind: 'anemo',
  Electric: 'electro',
  Grass: 'dendro',
  Ice: 'cryo',
  Rock: 'geo',
};

function isTravelerAvatar(avatarId: number): boolean {
  return avatarId === 10000005 || avatarId === 10000007;
}

function getCharacterStoreKey(avatar: EnkaAvatarInfo): string {
  if (isTravelerAvatar(avatar.avatarId) && avatar.skillDepotId) {
    return `${avatar.avatarId}-${avatar.skillDepotId}`;
  }
  return String(avatar.avatarId);
}

function hasCostumeInStore(
  existingChars: Record<string, StoreCharacter>,
  avatarId: number,
  costumeId: number | undefined
): boolean {
  if (!costumeId) return true;
  const cKey = String(costumeId);
  if (existingChars[String(avatarId)]?.Costumes?.[cKey]) return true;
  const prefix = `${avatarId}-`;
  for (const [k, entry] of Object.entries(existingChars)) {
    if (k.startsWith(prefix) && entry?.Costumes?.[cKey]) {
      return true;
    }
  }
  return false;
}

function extractYattaCostumes(
  rawCostume?: YattaCostumeEntry[] | Record<string, YattaCostumeEntry>
): StoreCharacter['Costumes'] | undefined {
  if (!rawCostume) return undefined;
  const out: NonNullable<StoreCharacter['Costumes']> = {};
  const entries: Array<[string | number | undefined, YattaCostumeEntry]> = Array.isArray(rawCostume)
    ? rawCostume.map((item) => [item?.id, item])
    : Object.entries(rawCostume).map(([k, item]) => [item?.id ?? k, item]);

  for (const [rawId, item] of entries) {
    if (!item || rawId === undefined || rawId === null) continue;
    const idStr = String(rawId);
    const icon = item.icon ? normalizeIconName(item.icon) : undefined;
    const sideIconName = item.sideIconName
      ? normalizeIconName(item.sideIconName)
      : icon
        ? icon.replace(/^UI_AvatarIcon_(?!Side_)/, 'UI_AvatarIcon_Side_')
        : undefined;
    const art = item.art
      ? normalizeIconName(item.art)
      : icon
        ? icon.replace(/^UI_AvatarIcon_/, 'UI_Costume_')
        : undefined;
    if (sideIconName || icon || art) {
      out[idStr] = { sideIconName, icon, art };
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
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

  const missingAvatarMap = new Map<string, EnkaAvatarInfo>();
  const missingRelicSetIds = new Set<string>();
  const missingWeaponMap = new Map<number, { itemId: number; nameHash?: string | number }>();

  for (const av of avatars) {
    const storeKey = getCharacterStoreKey(av);
    const charEntry = isTravelerAvatar(av.avatarId) && av.skillDepotId
      ? existingChars[storeKey]
      : (av.skillDepotId ? existingChars[`${av.avatarId}-${av.skillDepotId}`] : undefined) ??
      existingChars[String(av.avatarId)];

    const missingConsts = !charEntry?.Consts || charEntry.Consts.length === 0;
    const missingCostume = Boolean(av.costumeId) && !hasCostumeInStore(existingChars, av.avatarId, av.costumeId);

    if (!charEntry || missingConsts || missingCostume) {
      missingAvatarMap.set(storeKey, av);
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

const characterDetailCache = new Map<string, CharacterDetailData>();
const characterDetailInflight = new Map<string, Promise<CharacterDetailData | null>>();
const reliquaryDetailCache = new Map<string, ReliquaryDetailData>();
const reliquaryDetailInflight = new Map<string, Promise<ReliquaryDetailData | null>>();
const weaponDetailCache = new Map<number, WeaponDetailData>();
const weaponDetailInflight = new Map<number, Promise<WeaponDetailData | null>>();

function getDetailCacheKey(avatarId: number, element: GenshinElement): string {
  if (isTravelerAvatar(avatarId) && element !== 'Unknown') {
    return `${avatarId}-${element.toLowerCase()}`;
  }
  return String(avatarId);
}

export function getCachedCharacterDetails(
  avatarId: number,
  element: GenshinElement
): CharacterDetailData | null {
  return characterDetailCache.get(getDetailCacheKey(avatarId, element)) ?? null;
}

export async function fetchCharacterDetails(
  avatarId: number,
  element: GenshinElement
): Promise<CharacterDetailData | null> {
  const key = getDetailCacheKey(avatarId, element);
  const cached = characterDetailCache.get(key);
  if (cached) return cached;

  const existing = characterDetailInflight.get(key);
  if (existing) return existing;

  const promise = (async (): Promise<CharacterDetailData | null> => {
    const candidateIds = isTravelerAvatar(avatarId) && element !== 'Unknown'
      ? [`${avatarId}-${element.toLowerCase()}`, String(avatarId)]
      : [String(avatarId)];

    const urls = candidateIds.flatMap((id) => [
      `/api/yatta-avatar/${id}`,
      `https://gi.yatta.moe/api/v2/en/avatar/${id}`,
    ]);

    const slotLabels: Array<'Normal Attack' | 'Elemental Skill' | 'Elemental Burst'> = [
      'Normal Attack',
      'Elemental Skill',
      'Elemental Burst',
    ];

    for (const url of urls) {
      try {
        const payload = await fetchJson<YattaAvatarPayload>(url, 6000);
        const d = payload?.data;
        if (!d) continue;

        const combatTalents = Object.entries(d.talent ?? {})
          .sort(([a], [b]) => Number(a) - Number(b))
          .map(([, t]) => t)
          .filter((t) => t && (t.type === 0 || t.type === 1) && (t.name || t.icon))
          .slice(0, 3);

        const talents: CharacterTalentDetail[] = combatTalents.map((t, idx) => {
          const promoteByLevel: Record<number, { description: string[]; params: number[] }> = {};
          for (const [lvlKey, lvlObj] of Object.entries(t.promote ?? {})) {
            const lvl = Number(lvlKey);
            if (Number.isFinite(lvl) && lvlObj) {
              promoteByLevel[lvl] = {
                description: Array.isArray(lvlObj.description) ? lvlObj.description : [],
                params: Array.isArray(lvlObj.params) ? lvlObj.params : [],
              };
            }
          }
          return {
            slotIndex: idx,
            slotLabel: slotLabels[idx] ?? 'Elemental Burst',
            name: cleanGenshinMarkup(t.name) || slotLabels[idx] || `Talent ${idx + 1}`,
            description: cleanGenshinMarkup(t.description),
            icon: t.icon ? normalizeIconName(t.icon) : '',
            promoteByLevel,
          };
        });

        const constellations: CharacterConstellationDetail[] = Object.entries(d.constellation ?? {})
          .sort(([a], [b]) => Number(a) - Number(b))
          .slice(0, 6)
          .map(([, entry], idx) => ({
            level: idx + 1,
            name: cleanGenshinMarkup(entry?.name) || `Constellation ${idx + 1}`,
            description: cleanGenshinMarkup(entry?.description),
            icon: entry?.icon ? normalizeIconName(entry.icon) : '',
          }));

        if (talents.length > 0 || constellations.length > 0) {
          const result: CharacterDetailData = { talents, constellations };
          characterDetailCache.set(key, result);
          return result;
        }
      } catch {
        // Try next endpoint
      }
    }
    return null;
  })().finally(() => {
    characterDetailInflight.delete(key);
  });

  characterDetailInflight.set(key, promise);
  return promise;
}

export async function fetchReliquaryDetails(setId: string): Promise<ReliquaryDetailData | null> {
  if (!setId) return null;
  const cached = reliquaryDetailCache.get(setId);
  if (cached) return cached;

  const existing = reliquaryDetailInflight.get(setId);
  if (existing) return existing;

  const promise = (async (): Promise<ReliquaryDetailData | null> => {
    const urls = [
      `/api/yatta-reliquary/${setId}`,
      `https://gi.yatta.moe/api/v2/en/reliquary/${setId}`,
    ];
    for (const url of urls) {
      try {
        const payload = await fetchJson<YattaReliquaryPayload>(url, 6000);
        const d = payload?.data;
        if (!d?.name) continue;

        const affixEntries = Object.entries(d.affixList ?? {})
          .sort(([a], [b]) => Number(a) - Number(b))
          .map(([, text]) => cleanGenshinMarkup(text))
          .filter(Boolean);

        const setEffects: Array<{ pieces: 2 | 4; text: string }> = [];
        if (affixEntries[0]) setEffects.push({ pieces: 2, text: affixEntries[0] });
        if (affixEntries[1]) setEffects.push({ pieces: 4, text: affixEntries[1] });

        const suit: ReliquaryDetailData['suit'] = {};
        for (const [slotKey, pieceObj] of Object.entries(d.suit ?? {})) {
          if (pieceObj?.name) {
            suit[slotKey] = {
              name: cleanGenshinMarkup(pieceObj.name),
              description: cleanGenshinMarkup(pieceObj.description),
              icon: pieceObj.icon ? normalizeIconName(pieceObj.icon) : undefined,
            };
          }
        }

        const result: ReliquaryDetailData = {
          id: setId,
          name: cleanGenshinMarkup(d.name),
          setEffects,
          suit,
        };
        reliquaryDetailCache.set(setId, result);
        return result;
      } catch {
        // Try next endpoint
      }
    }
    return null;
  })().finally(() => {
    reliquaryDetailInflight.delete(setId);
  });

  reliquaryDetailInflight.set(setId, promise);
  return promise;
}

export async function prefetchCharacterDetailsList(
  builds: Array<{ avatarId: number; element: GenshinElement }>
): Promise<void> {
  await Promise.all(
    builds.map((b) => fetchCharacterDetails(b.avatarId, b.element).catch(() => null))
  );
}

export async function fetchWeaponDetails(weaponId: number): Promise<WeaponDetailData | null> {
  if (!weaponId) return null;
  const cached = weaponDetailCache.get(weaponId);
  if (cached) return cached;

  const existing = weaponDetailInflight.get(weaponId);
  if (existing) return existing;

  const promise = (async (): Promise<WeaponDetailData | null> => {
    const urls = [
      `/api/yatta-weapon/${weaponId}`,
      `https://gi.yatta.moe/api/v2/en/weapon/${weaponId}`,
    ];
    for (const url of urls) {
      try {
        const payload = await fetchJson<YattaWeaponPayload>(url, 6000);
        const d = payload?.data;
        if (!d?.name) continue;

        const affixes: WeaponDetailData['affixes'] = [];
        for (const affixObj of Object.values(d.affix ?? {})) {
          if (!affixObj) continue;
          const upgradeDescriptions: Record<number, string> = {};
          const rawUpgrades = affixObj.upgrade;
          if (Array.isArray(rawUpgrades)) {
            rawUpgrades.forEach((entry, idx) => {
              const rawText = typeof entry === 'string' ? entry : entry?.description ?? entry?.desc;
              const cleaned = cleanGenshinMarkup(rawText);
              if (cleaned) upgradeDescriptions[idx + 1] = cleaned;
            });
          } else if (rawUpgrades && typeof rawUpgrades === 'object') {
            const entries = Object.entries(rawUpgrades).sort(([a], [b]) => Number(a) - Number(b));
            const hasZeroKey = entries.some(([k]) => Number(k) === 0);
            for (const [k, entry] of entries) {
              const numKey = Number(k);
              const refRank = hasZeroKey ? numKey + 1 : numKey;
              const rawText = typeof entry === 'string' ? entry : entry?.description ?? entry?.desc;
              const cleaned = cleanGenshinMarkup(rawText);
              if (cleaned && refRank >= 1 && refRank <= 5) {
                upgradeDescriptions[refRank] = cleaned;
              }
            }
          }
          if (affixObj.name || Object.keys(upgradeDescriptions).length > 0) {
            affixes.push({
              name: cleanGenshinMarkup(affixObj.name) || 'Weapon Passive',
              upgradeDescriptions,
            });
          }
        }

        const result: WeaponDetailData = {
          id: weaponId,
          name: cleanGenshinMarkup(d.name),
          type: d.type ? cleanGenshinMarkup(d.type) : undefined,
          description: cleanGenshinMarkup(d.description),
          affixes,
        };
        weaponDetailCache.set(weaponId, result);
        return result;
      } catch {
        // Try next endpoint
      }
    }
    return null;
  })().finally(() => {
    weaponDetailInflight.delete(weaponId);
  });

  weaponDetailInflight.set(weaponId, promise);
  return promise;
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
      const storeKey = getCharacterStoreKey(av);
      const isTraveler = isTravelerAvatar(av.avatarId) && Boolean(av.skillDepotId);
      const inferredEl = isTraveler ? inferTravelerElement(av) : undefined;
      const elSlug = inferredEl ? ENKA_TO_YATTA_ELEMENT_SLUG[inferredEl] : undefined;

      const candidateYattaIds = isTraveler
        ? [
          ...(elSlug ? [`${av.avatarId}-${elSlug}`] : []),
          storeKey,
        ]
        : [String(av.avatarId)];

      const urls = candidateYattaIds.flatMap((yId) => [
        `/api/yatta-avatar/${yId}`,
        `https://gi.yatta.moe/api/v2/en/avatar/${yId}`,
      ]);

      let hydrated = false;
      for (const url of urls) {
        try {
          const payload = await fetchJson<YattaAvatarPayload>(url, 6000);
          const d = payload?.data;
          if (!d?.name) continue;

          const nameHash = `yatta_name_${storeKey}`;
          addedLoc[nameHash] = d.name;

          const skillIds = orderAvatarSkillIds(av.skillLevelMap);
          const yattaCombatTalents = Object.entries(d.talent ?? {})
            .sort(([a], [b]) => Number(a) - Number(b))
            .map(([, t]) => t)
            .filter((t) => t && (t.type === 0 || t.type === 1) && t.icon);

          const skillsMap: Record<string, string> = {};
          skillIds.slice(0, 3).forEach((sid, idx) => {
            const icon = yattaCombatTalents[idx]?.icon;
            if (icon) skillsMap[String(sid)] = normalizeIconName(icon);
          });

          const sideIcon = d.icon
            ? normalizeIconName(d.icon).replace(/^UI_AvatarIcon_(?!Side_)/, 'UI_AvatarIcon_Side_')
            : undefined;

          const constsList = Object.entries(d.constellation ?? {})
            .sort(([a], [b]) => Number(a) - Number(b))
            .map(([, entry]) => entry?.icon)
            .filter((ic): ic is string => Boolean(ic))
            .map(normalizeIconName);

          const existingEntry = existingChars[storeKey];
          const costumes = extractYattaCostumes(d.other?.costume);

          addedChars[storeKey] = {
            Element: d.element ?? existingEntry?.Element ?? inferredEl,
            NameTextMapHash: existingEntry?.NameTextMapHash ?? nameHash,
            SideIconName: existingEntry?.SideIconName ?? sideIcon,
            QualityType: existingEntry?.QualityType ?? (d.rank === 4 ? 'QUALITY_PURPLE' : 'QUALITY_ORANGE'),
            SkillOrder: existingEntry?.SkillOrder ?? skillIds.slice(0, 3),
            Skills: Object.keys(skillsMap).length > 0 ? { ...skillsMap, ...existingEntry?.Skills } : existingEntry?.Skills,
            ProudMap: existingEntry?.ProudMap,
            Consts: existingEntry?.Consts && existingEntry.Consts.length > 0
              ? existingEntry.Consts
              : constsList.length > 0
                ? constsList
                : undefined,
            Costumes: { ...costumes, ...existingEntry?.Costumes },
          };
          hydrated = true;
          break;
        } catch {
          // Try next endpoint
        }
      }

      // If Traveler costume wasn't on the elemental variant, check anemo/base Yatta entry for costumes only
      if (isTraveler && av.costumeId && !addedChars[storeKey]?.Costumes?.[String(av.costumeId)]) {
        const costumeUrls = [
          `/api/yatta-avatar/${av.avatarId}-anemo`,
          `https://gi.yatta.moe/api/v2/en/avatar/${av.avatarId}-anemo`,
          `/api/yatta-avatar/${av.avatarId}`,
          `https://gi.yatta.moe/api/v2/en/avatar/${av.avatarId}`,
        ];
        for (const cUrl of costumeUrls) {
          try {
            const payload = await fetchJson<YattaAvatarPayload>(cUrl, 5000);
            const costumes = extractYattaCostumes(payload?.data?.other?.costume);
            if (costumes && costumes[String(av.costumeId)]) {
              const prev = addedChars[storeKey] ?? existingChars[storeKey] ?? {};
              addedChars[storeKey] = {
                ...prev,
                Costumes: { ...costumes, ...prev.Costumes },
              };
              break;
            }
          } catch {
            // Try next costume URL
          }
        }
      }

      if (!hydrated && isTraveler && !addedChars[storeKey] && existingChars[storeKey]) {
        // Leave existing intact if no network data returned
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
