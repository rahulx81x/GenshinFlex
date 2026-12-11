import type {
  ArtifactSlotKey,
  CachedGameStore,
  EnkaAvatarInfo,
  EnkaElementKey,
  GenshinElement,
  ParsedArtifact,
  ParsedCharacterBuild,
  ParsedConstellation,
  ParsedSetBonus,
  ParsedSubstat,
  ParsedTalent,
  ParsedWeapon,
  RollQualityTier,
  StoreCharacter,
  SubstatRoll,
} from '../types/enka';

const PROMOTE_MAX_LEVELS = [20, 40, 50, 60, 70, 80, 90];

const ELEMENT_MAP: Record<EnkaElementKey, GenshinElement> = {
  Fire: 'Pyro',
  Water: 'Hydro',
  Wind: 'Anemo',
  Electric: 'Electro',
  Grass: 'Dendro',
  Ice: 'Cryo',
  Rock: 'Geo',
};

export const ELEMENT_STYLES: Record<
  GenshinElement,
  {
    color: string;
    border: string;
    ring: string;
    badge: string;
    glow: string;
    text: string;
    bgSoft: string;
  }
> = {
  Pyro: {
    color: '#fb7185',
    border: 'border-rose-500/50',
    ring: 'ring-rose-500/40',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30 light:bg-rose-500/12 light:text-rose-700 light:border-rose-500/35',
    glow: 'radial-gradient(circle at 50% 45%, rgba(244, 63, 94, 0.28), transparent 68%)',
    text: 'text-rose-400 light:text-rose-600',
    bgSoft: 'bg-rose-500/10',
  },
  Hydro: {
    color: '#38bdf8',
    border: 'border-sky-500/50',
    ring: 'ring-sky-500/40',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30 light:bg-sky-500/12 light:text-sky-700 light:border-sky-500/35',
    glow: 'radial-gradient(circle at 50% 45%, rgba(56, 189, 248, 0.28), transparent 68%)',
    text: 'text-sky-400 light:text-sky-600',
    bgSoft: 'bg-sky-500/10',
  },
  Anemo: {
    color: '#34d399',
    border: 'border-emerald-400/50',
    ring: 'ring-emerald-400/40',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30 light:bg-emerald-500/12 light:text-emerald-700 light:border-emerald-500/35',
    glow: 'radial-gradient(circle at 50% 45%, rgba(52, 211, 153, 0.26), transparent 68%)',
    text: 'text-emerald-400 light:text-emerald-600',
    bgSoft: 'bg-emerald-500/10',
  },
  Electro: {
    color: '#c084fc',
    border: 'border-purple-500/50',
    ring: 'ring-purple-500/40',
    badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30 light:bg-purple-500/12 light:text-purple-700 light:border-purple-500/35',
    glow: 'radial-gradient(circle at 50% 45%, rgba(168, 85, 247, 0.28), transparent 68%)',
    text: 'text-purple-400 light:text-purple-600',
    bgSoft: 'bg-purple-500/10',
  },
  Dendro: {
    color: '#a3e635',
    border: 'border-lime-500/50',
    ring: 'ring-lime-500/40',
    badge: 'bg-lime-500/15 text-lime-300 border-lime-500/30 light:bg-lime-500/15 light:text-lime-700 light:border-lime-600/35',
    glow: 'radial-gradient(circle at 50% 45%, rgba(132, 204, 22, 0.25), transparent 68%)',
    text: 'text-lime-400 light:text-lime-700',
    bgSoft: 'bg-lime-500/10',
  },
  Cryo: {
    color: '#67e8f9',
    border: 'border-cyan-400/50',
    ring: 'ring-cyan-400/40',
    badge: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/30 light:bg-cyan-500/12 light:text-cyan-700 light:border-cyan-500/35',
    glow: 'radial-gradient(circle at 50% 45%, rgba(34, 211, 238, 0.26), transparent 68%)',
    text: 'text-cyan-300 light:text-cyan-700',
    bgSoft: 'bg-cyan-500/10',
  },
  Geo: {
    color: '#fbbf24',
    border: 'border-amber-500/50',
    ring: 'ring-amber-500/40',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30 light:bg-amber-500/12 light:text-amber-700 light:border-amber-500/35',
    glow: 'radial-gradient(circle at 50% 45%, rgba(245, 158, 11, 0.26), transparent 68%)',
    text: 'text-amber-400 light:text-amber-700',
    bgSoft: 'bg-amber-500/10',
  },
  Unknown: {
    color: '#94a3b8',
    border: 'border-slate-500/50',
    ring: 'ring-slate-500/40',
    badge: 'bg-slate-500/15 text-slate-300 border-slate-500/30 light:bg-slate-500/12 light:text-slate-700 light:border-slate-400/50',
    glow: 'radial-gradient(circle at 50% 45%, rgba(148, 163, 184, 0.2), transparent 68%)',
    text: 'text-slate-300 light:text-slate-600',
    bgSoft: 'bg-slate-500/10',
  },
};

export const FIGHT_PROP_META: Record<
  string,
  { label: string; shortLabel: string; isPercent: boolean }
> = {
  FIGHT_PROP_BASE_ATTACK: { label: 'Base ATK', shortLabel: 'Base ATK', isPercent: false },
  FIGHT_PROP_HP: { label: 'HP', shortLabel: 'HP', isPercent: false },
  FIGHT_PROP_HP_PERCENT: { label: 'HP%', shortLabel: 'HP%', isPercent: true },
  FIGHT_PROP_ATTACK: { label: 'ATK', shortLabel: 'ATK', isPercent: false },
  FIGHT_PROP_ATTACK_PERCENT: { label: 'ATK%', shortLabel: 'ATK%', isPercent: true },
  FIGHT_PROP_DEFENSE: { label: 'DEF', shortLabel: 'DEF', isPercent: false },
  FIGHT_PROP_DEFENSE_PERCENT: { label: 'DEF%', shortLabel: 'DEF%', isPercent: true },
  FIGHT_PROP_CRITICAL: { label: 'CRIT Rate', shortLabel: 'CR', isPercent: true },
  FIGHT_PROP_CRITICAL_HURT: { label: 'CRIT DMG', shortLabel: 'CD', isPercent: true },
  FIGHT_PROP_CHARGE_EFFICIENCY: { label: 'Energy Recharge', shortLabel: 'ER%', isPercent: true },
  FIGHT_PROP_ELEMENT_MASTERY: { label: 'Elemental Mastery', shortLabel: 'EM', isPercent: false },
  FIGHT_PROP_HEAL_ADD: { label: 'Healing Bonus', shortLabel: 'Heal%', isPercent: true },
  FIGHT_PROP_PHYSICAL_ADD_HURT: { label: 'Physical DMG', shortLabel: 'Phys%', isPercent: true },
  FIGHT_PROP_FIRE_ADD_HURT: { label: 'Pyro DMG', shortLabel: 'Pyro%', isPercent: true },
  FIGHT_PROP_ELEC_ADD_HURT: { label: 'Electro DMG', shortLabel: 'Electro%', isPercent: true },
  FIGHT_PROP_WATER_ADD_HURT: { label: 'Hydro DMG', shortLabel: 'Hydro%', isPercent: true },
  FIGHT_PROP_GRASS_ADD_HURT: { label: 'Dendro DMG', shortLabel: 'Dendro%', isPercent: true },
  FIGHT_PROP_WIND_ADD_HURT: { label: 'Anemo DMG', shortLabel: 'Anemo%', isPercent: true },
  FIGHT_PROP_ROCK_ADD_HURT: { label: 'Geo DMG', shortLabel: 'Geo%', isPercent: true },
  FIGHT_PROP_ICE_ADD_HURT: { label: 'Cryo DMG', shortLabel: 'Cryo%', isPercent: true },
};

// Standard 5-star artifact substat roll tiers (70% / 80% / 90% / 100%)
export const FIVE_STAR_ROLL_TABLE: Record<
  number,
  { prop: string; values: [number, number, number, number] }
> = {
  2: { prop: 'FIGHT_PROP_HP', values: [209.13, 239.0, 268.88, 298.75] },
  3: { prop: 'FIGHT_PROP_HP_PERCENT', values: [4.08, 4.66, 5.25, 5.83] },
  5: { prop: 'FIGHT_PROP_ATTACK', values: [13.62, 15.56, 17.51, 19.45] },
  6: { prop: 'FIGHT_PROP_ATTACK_PERCENT', values: [4.08, 4.66, 5.25, 5.83] },
  8: { prop: 'FIGHT_PROP_DEFENSE', values: [16.2, 18.52, 20.83, 23.15] },
  9: { prop: 'FIGHT_PROP_DEFENSE_PERCENT', values: [5.1, 5.83, 6.56, 7.29] },
  20: { prop: 'FIGHT_PROP_CRITICAL', values: [2.72, 3.11, 3.5, 3.89] },
  22: { prop: 'FIGHT_PROP_CRITICAL_HURT', values: [5.44, 6.22, 7.0, 7.77] },
  23: { prop: 'FIGHT_PROP_CHARGE_EFFICIENCY', values: [4.53, 5.18, 5.83, 6.48] },
  24: { prop: 'FIGHT_PROP_ELEMENT_MASTERY', values: [16.32, 18.65, 20.98, 23.31] },
};

const TIER_TO_PERCENT: Record<RollQualityTier, 70 | 80 | 90 | 100> = {
  1: 70,
  2: 80,
  3: 90,
  4: 100,
};

export const ALL_SUBSTAT_HIGHLIGHT_OPTIONS = [
  { prop: 'FIGHT_PROP_CRITICAL', label: 'CRIT Rate', short: 'CR' },
  { prop: 'FIGHT_PROP_CRITICAL_HURT', label: 'CRIT DMG', short: 'CD' },
  { prop: 'FIGHT_PROP_ATTACK_PERCENT', label: 'ATK%', short: 'ATK%' },
  { prop: 'FIGHT_PROP_HP_PERCENT', label: 'HP%', short: 'HP%' },
  { prop: 'FIGHT_PROP_DEFENSE_PERCENT', label: 'DEF%', short: 'DEF%' },
  { prop: 'FIGHT_PROP_CHARGE_EFFICIENCY', label: 'ER%', short: 'ER%' },
  { prop: 'FIGHT_PROP_ELEMENT_MASTERY', label: 'EM', short: 'EM' },
  { prop: 'FIGHT_PROP_ATTACK', label: 'Flat ATK', short: 'ATK' },
  { prop: 'FIGHT_PROP_HP', label: 'Flat HP', short: 'HP' },
  { prop: 'FIGHT_PROP_DEFENSE', label: 'Flat DEF', short: 'DEF' },
] as const;

const SLOT_ORDER: ArtifactSlotKey[] = [
  'EQUIP_BRACER',
  'EQUIP_NECKLACE',
  'EQUIP_SHOES',
  'EQUIP_RING',
  'EQUIP_DRESS',
];

const SLOT_LABELS: Record<ArtifactSlotKey, string> = {
  EQUIP_BRACER: 'Flower',
  EQUIP_NECKLACE: 'Plume',
  EQUIP_SHOES: 'Sands',
  EQUIP_RING: 'Goblet',
  EQUIP_DRESS: 'Circlet',
};

export function cleanTalentShortName(fullName?: string, fallback = 'Talent'): string {
  if (!fullName) return fallback;
  const trimmed = fullName
    .replace(/^(?:Normal Attack|Elemental Skill|Elemental Burst)\s*[:：-]\s*/i, '')
    .trim();
  return trimmed || fullName;
}

export function extractReliquarySetId(icon?: string): string | null {
  if (!icon) return null;
  const match = /^UI_RelicIcon_(\d+)_\d+$/i.exec(icon);
  return match ? match[1] : null;
}

export function deriveAvatarFallbackIcon(sideIcon: string): string {
  if (!sideIcon) return '';
  return sideIcon.replace('UI_AvatarIcon_Side_', 'UI_AvatarIcon_');
}

function deriveSplashIcon(sideIcon: string, costumeArt?: string): string {
  if (costumeArt) return costumeArt;
  if (!sideIcon) return '';
  if (sideIcon.includes('UI_AvatarIcon_Side_')) {
    return sideIcon.replace('UI_AvatarIcon_Side_', 'UI_Gacha_AvatarImg_');
  }
  if (sideIcon.includes('UI_AvatarIcon_')) {
    return sideIcon.replace('UI_AvatarIcon_', 'UI_Gacha_AvatarImg_');
  }
  return sideIcon;
}

export function decodeAppendPropId(id: number): SubstatRoll | null {
  const propCode = Math.floor((id % 1000) / 10);
  const rawTier = id % 10;
  const entry = FIVE_STAR_ROLL_TABLE[propCode];
  if (!entry) return null;

  const clampedTier = Math.max(1, Math.min(4, rawTier)) as RollQualityTier;
  return {
    id,
    prop: entry.prop,
    tier: clampedTier,
    percent: TIER_TO_PERCENT[clampedTier],
    value: entry.values[clampedTier - 1],
  };
}

export function formatPropValue(prop: string, value: number): string {
  const meta = FIGHT_PROP_META[prop];
  const isPercent =
    meta?.isPercent ??
    (prop.includes('PERCENT') ||
      prop.includes('CRITICAL') ||
      prop.includes('ADD_HURT') ||
      prop.includes('EFFICIENCY'));
  if (isPercent) {
    return `${value.toFixed(1)}%`;
  }
  return Math.round(value).toLocaleString('en-US');
}

export function getPropLabel(prop: string, loc?: Record<string, string>): { label: string; shortLabel: string; isPercent: boolean } {
  const meta = FIGHT_PROP_META[prop];
  if (meta) return meta;
  const localized = loc?.[prop];
  return {
    label: localized ?? prop.replace('FIGHT_PROP_', '').replaceAll('_', ' '),
    shortLabel: localized ?? prop.replace('FIGHT_PROP_', ''),
    isPercent: false,
  };
}

export function getTotalCvTier(cv: number): {
  label: string;
  badgeClass: string;
  glowClass: string;
} {
  if (cv >= 240) {
    return {
      label: 'Prismatic',
      badgeClass:
        'bg-gradient-to-r from-rose-500/25 via-fuchsia-500/25 to-amber-400/25 text-rose-200 border-rose-400/50 shadow-[0_0_20px_rgba(244,63,94,0.28)] light:from-rose-500/15 light:via-fuchsia-500/15 light:to-amber-400/15 light:text-rose-700 light:border-rose-400/60 light:shadow-[0_4px_16px_rgba(244,63,94,0.14)]',
      glowClass: 'text-rose-300 light:text-rose-600',
    };
  }
  if (cv >= 210) {
    return {
      label: 'Gold',
      badgeClass:
        'bg-amber-500/20 text-amber-200 border-amber-400/50 shadow-[0_0_16px_rgba(245,158,11,0.22)] light:bg-amber-500/12 light:text-amber-800 light:border-amber-500/45 light:shadow-[0_4px_14px_rgba(245,158,11,0.12)]',
      glowClass: 'text-amber-300 light:text-amber-600',
    };
  }
  if (cv >= 180) {
    return {
      label: 'Purple',
      badgeClass:
        'bg-purple-500/20 text-purple-200 border-purple-400/45 light:bg-purple-500/12 light:text-purple-700 light:border-purple-400/50',
      glowClass: 'text-purple-300 light:text-purple-600',
    };
  }
  return {
    label: 'Blue',
    badgeClass:
      'bg-sky-500/20 text-sky-200 border-sky-400/40 light:bg-sky-500/12 light:text-sky-700 light:border-sky-400/50',
    glowClass: 'text-sky-300 light:text-sky-600',
  };
}

export function getPieceCvBadgeClass(cv: number): string {
  if (cv >= 50) {
    return 'bg-rose-500/20 text-rose-200 border-rose-400/50 shadow-[0_0_12px_rgba(244,63,94,0.25)] light:bg-rose-500/12 light:text-rose-700 light:border-rose-400/55 light:shadow-none';
  }
  if (cv >= 40) {
    return 'bg-amber-500/20 text-amber-200 border-amber-400/50 light:bg-amber-500/12 light:text-amber-700 light:border-amber-500/50';
  }
  if (cv >= 30) {
    return 'bg-purple-500/20 text-purple-200 border-purple-400/40 light:bg-purple-500/12 light:text-purple-700 light:border-purple-400/50';
  }
  if (cv >= 20) {
    return 'bg-sky-500/15 text-sky-300 border-sky-400/30 light:bg-sky-500/10 light:text-sky-700 light:border-sky-400/45';
  }
  return 'bg-slate-800/80 text-slate-400 border-slate-700/60 light:bg-slate-200/80 light:text-slate-600 light:border-slate-300';
}

export function getRollPipClass(tier: SubstatRoll['tier'], isHighlighted: boolean): string {
  if (!isHighlighted) {
    return 'bg-slate-600/50 text-slate-400';
  }
  switch (tier) {
    case 4:
      return 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]';
    case 3:
      return 'bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.55)]';
    case 2:
      return 'bg-emerald-400/85';
    case 1:
    default:
      return 'bg-slate-400/80';
  }
}

export function getDefaultHighlightedSubstats(build: ParsedCharacterBuild): string[] {
  const props = new Set<string>(['FIGHT_PROP_CRITICAL', 'FIGHT_PROP_CRITICAL_HURT']);
  const { stats } = build;

  if (stats.er >= 135) {
    props.add('FIGHT_PROP_CHARGE_EFFICIENCY');
  }
  if (stats.em >= 120) {
    props.add('FIGHT_PROP_ELEMENT_MASTERY');
  }
  if (stats.maxHp >= 28000) {
    props.add('FIGHT_PROP_HP_PERCENT');
  } else if (stats.def >= 1400) {
    props.add('FIGHT_PROP_DEFENSE_PERCENT');
  } else {
    props.add('FIGHT_PROP_ATTACK_PERCENT');
  }

  return Array.from(props);
}

export function computeBuildRvPercent(
  artifacts: ParsedArtifact[],
  highlightedProps: Set<string>
): number {
  let total = 0;
  for (const art of artifacts) {
    for (const sub of art.substats) {
      if (highlightedProps.has(sub.prop)) {
        total += sub.rvPercent;
      }
    }
  }
  return total;
}

export function computeArtifactRvPercent(
  artifact: ParsedArtifact,
  highlightedProps: Set<string>
): number {
  return artifact.substats.reduce(
    (sum, sub) => (highlightedProps.has(sub.prop) ? sum + sub.rvPercent : sum),
    0
  );
}

const TRAVELER_DEPOT_ELEMENT_MAP: Record<number, EnkaElementKey> = {
  2: 'Fire',
  3: 'Water',
  4: 'Wind',
  5: 'Ice',
  6: 'Rock',
  7: 'Electric',
  8: 'Grass',
  9: 'Ice',
};

const FIGHT_PROP_TO_ELEMENT: Array<[string, EnkaElementKey]> = [
  ['40', 'Fire'],
  ['41', 'Electric'],
  ['42', 'Water'],
  ['43', 'Grass'],
  ['44', 'Wind'],
  ['45', 'Rock'],
  ['46', 'Ice'],
];

export function inferTravelerElement(avatar: EnkaAvatarInfo): EnkaElementKey | undefined {
  const fp = avatar.fightPropMap ?? {};
  let bestEl: EnkaElementKey | undefined;
  let bestVal = 0.001;
  for (const [key, el] of FIGHT_PROP_TO_ELEMENT) {
    const val = fp[key] ?? 0;
    if (val > bestVal) {
      bestVal = val;
      bestEl = el;
    }
  }
  if (bestEl) return bestEl;
  if (avatar.skillDepotId) {
    return TRAVELER_DEPOT_ELEMENT_MAP[avatar.skillDepotId % 100];
  }
  return undefined;
}

export function orderAvatarSkillIds(skillLevelMap?: Record<string, number>): number[] {
  const sorted = Object.keys(skillLevelMap ?? {})
    .map((k) => Number(k))
    .sort((a, b) => a - b);
  // Traveler's Normal Attack (100553 etc.) is typically a much higher ID than Skill & Burst
  if (sorted.length === 3 && sorted[2] - sorted[1] > 100 && sorted[1] - sorted[0] <= 2) {
    return [sorted[2], sorted[0], sorted[1]];
  }
  return sorted;
}

function resolveCostumeMeta(
  avatarId: number,
  costumeId: number | undefined,
  charMeta: StoreCharacter | null,
  store: CachedGameStore | null
) {
  if (!costumeId) return undefined;
  const key = String(costumeId);
  if (charMeta?.Costumes?.[key]) return charMeta.Costumes[key];

  const chars = store?.characters;
  if (!chars) return undefined;

  if (chars[String(avatarId)]?.Costumes?.[key]) {
    return chars[String(avatarId)].Costumes![key];
  }
  const prefix = `${avatarId}-`;
  for (const [entryKey, entry] of Object.entries(chars)) {
    if (entryKey.startsWith(prefix) && entry?.Costumes?.[key]) {
      return entry.Costumes[key];
    }
  }
  for (const entry of Object.values(chars)) {
    if (entry?.Costumes?.[key]) {
      return entry.Costumes[key];
    }
  }
  return undefined;
}

function resolveCharacterMeta(
  avatar: EnkaAvatarInfo,
  store: CachedGameStore | null
): StoreCharacter | null {
  const chars = store?.characters;
  const isTraveler = avatar.avatarId === 10000005 || avatar.avatarId === 10000007;

  if (chars && avatar.skillDepotId) {
    const composite = chars[`${avatar.avatarId}-${avatar.skillDepotId}`];
    if (composite) return composite;
  }

  if (isTraveler && avatar.skillDepotId) {
    const fallbackBase =
      chars?.[String(avatar.avatarId)] ??
      (chars
        ? Object.entries(chars).find(([k]) => k.startsWith(`${avatar.avatarId}-`))?.[1]
        : undefined);
    const inferredElement = inferTravelerElement(avatar) ?? fallbackBase?.Element;
    return {
      Element: inferredElement,
      NameTextMapHash: fallbackBase?.NameTextMapHash,
      SideIconName: fallbackBase?.SideIconName,
      QualityType: fallbackBase?.QualityType ?? 'QUALITY_ORANGE',
      Costumes: fallbackBase?.Costumes,
    };
  }

  return chars?.[String(avatar.avatarId)] ?? null;
}

function resolveLoc(hash: string | number | undefined, store: CachedGameStore | null, fallback: string): string {
  if (hash === undefined || hash === null) return fallback;
  return store?.loc?.[String(hash)] ?? fallback;
}

function resolveDmgBonus(
  fightPropMap: Record<string, number>,
  element: GenshinElement
): { label: string; value: number } {
  const candidates: Array<{ key: string; label: string; element?: GenshinElement }> = [
    { key: '30', label: 'Physical DMG' },
    { key: '40', label: 'Pyro DMG', element: 'Pyro' },
    { key: '41', label: 'Electro DMG', element: 'Electro' },
    { key: '42', label: 'Hydro DMG', element: 'Hydro' },
    { key: '43', label: 'Dendro DMG', element: 'Dendro' },
    { key: '44', label: 'Anemo DMG', element: 'Anemo' },
    { key: '45', label: 'Geo DMG', element: 'Geo' },
    { key: '46', label: 'Cryo DMG', element: 'Cryo' },
  ];

  let best = candidates[0];
  let bestVal = fightPropMap['30'] ?? 0;

  for (const cand of candidates) {
    const val = fightPropMap[cand.key] ?? 0;
    if (val > bestVal + 0.0001) {
      bestVal = val;
      best = cand;
    } else if (Math.abs(val - bestVal) <= 0.0001 && cand.element === element && val > 0) {
      bestVal = val;
      best = cand;
    }
  }

  if (bestVal <= 0.0001) {
    const matching = candidates.find((c) => c.element === element);
    if (matching) {
      return { label: matching.label, value: 0 };
    }
  }

  return { label: best.label, value: bestVal * 100 };
}

export function parseAvatarBuild(
  avatar: EnkaAvatarInfo,
  store: CachedGameStore | null,
  source: 'live' | 'archive',
  archivedAt?: number,
  fallbackCostumeId?: number
): ParsedCharacterBuild {
  const charMeta = resolveCharacterMeta(avatar, store);

  const element: GenshinElement =
    (charMeta?.Element ? ELEMENT_MAP[charMeta.Element] : undefined) ??
    'Unknown';

  const name = resolveLoc(
    charMeta?.NameTextMapHash,
    store,
    `Character #${avatar.avatarId}`
  );

  const effectiveCostumeId = avatar.costumeId ?? fallbackCostumeId;
  const costume = resolveCostumeMeta(avatar.avatarId, effectiveCostumeId, charMeta, store);
  const sideIcon =
    costume?.sideIconName ??
    (costume?.icon ? costume.icon.replace(/^UI_AvatarIcon_(?!Side_)/, 'UI_AvatarIcon_Side_') : undefined) ??
    charMeta?.SideIconName ??
    '';

  const splashIcon = deriveSplashIcon(sideIcon, costume?.art);

  const rarity = charMeta?.QualityType === 'QUALITY_PURPLE' ? 4 : 5;
  const level = parseInt(avatar.propMap?.['4001']?.ival ?? '90', 10) || 1;
  const ascend = parseInt(avatar.propMap?.['1002']?.ival ?? '6', 10) || 0;
  const maxLevel = PROMOTE_MAX_LEVELS[Math.max(0, Math.min(6, ascend))] ?? 90;
  const constellation = avatar.talentIdList?.length ?? 0;
  const friendship = avatar.fetterInfo?.expLevel ?? 1;

  // Talents
  const skillOrder =
    charMeta?.SkillOrder ??
    orderAvatarSkillIds(avatar.skillLevelMap);
  const fallbackExtraEntries = Object.entries(avatar.proudSkillExtraLevelMap ?? {}).sort(
    ([a], [b]) => Number(a) - Number(b)
  );
  const hasProudMap = Boolean(charMeta?.ProudMap && Object.keys(charMeta.ProudMap).length > 0);
  const talents: ParsedTalent[] = skillOrder.slice(0, 3).map((skillId, idx) => {
    const baseLevel = avatar.skillLevelMap?.[String(skillId)] ?? 1;
    const proudGroupId = charMeta?.ProudMap?.[String(skillId)];
    let extraLevel =
      proudGroupId !== undefined
        ? avatar.proudSkillExtraLevelMap?.[String(proudGroupId)] ?? 0
        : 0;
    if (!hasProudMap && extraLevel === 0 && fallbackExtraEntries.length >= 2) {
      if (idx === 1) extraLevel = fallbackExtraEntries[0]?.[1] ?? 0;
      else if (idx === 2) extraLevel = fallbackExtraEntries[1]?.[1] ?? 0;
    }
    return {
      id: skillId,
      icon: charMeta?.Skills?.[String(skillId)] ?? '',
      baseLevel,
      extraLevel,
      totalLevel: baseLevel + extraLevel,
      isCrowned: baseLevel >= 10,
    };
  });

  // Combat stats from fightPropMap
  const fp = avatar.fightPropMap ?? {};
  const dmgBonus = resolveDmgBonus(fp, element);

  const stats = {
    maxHp: fp['2000'] ?? 0,
    atk: fp['2001'] ?? 0,
    def: fp['2002'] ?? 0,
    em: fp['28'] ?? 0,
    critRate: (fp['20'] ?? 0) * 100,
    critDmg: (fp['22'] ?? 0) * 100,
    er: (fp['23'] ?? 0) * 100,
    dmgBonusLabel: dmgBonus.label,
    dmgBonusValue: dmgBonus.value,
    healingBonus: (fp['26'] ?? 0) * 100,
  };

  // Equipment (Weapon & 5-Piece Artifacts)
  let weapon: ParsedWeapon | null = null;
  const artifacts: ParsedArtifact[] = [];
  const setCounts = new Map<string, number>();
  const setIdByName = new Map<string, string>();

  for (const item of avatar.equipList ?? []) {
    if (item.flat?.itemType === 'ITEM_WEAPON' && item.weapon) {
      const wPromote = item.weapon.promoteLevel ?? 6;
      const wMaxLevel = PROMOTE_MAX_LEVELS[Math.max(0, Math.min(6, wPromote))] ?? 90;
      const affixIdx = Object.values(item.weapon.affixMap ?? {})[0] ?? 0;
      const wStats = item.flat.weaponStats ?? [];
      const baseAtkStat = wStats.find((s) => s.appendPropId === 'FIGHT_PROP_BASE_ATTACK') ?? wStats[0];
      const subStat = wStats.find((s) => s.appendPropId !== 'FIGHT_PROP_BASE_ATTACK');
      const subMeta = subStat ? getPropLabel(subStat.appendPropId, store?.loc) : null;

      weapon = {
        itemId: item.itemId,
        name: resolveLoc(item.flat.nameTextMapHash, store, `Weapon #${item.itemId}`),
        icon: item.flat.icon,
        rarity: item.flat.rankLevel ?? 5,
        level: item.weapon.level,
        maxLevel: wMaxLevel,
        refinement: affixIdx + 1,
        baseAtk: baseAtkStat?.statValue ?? 0,
        substatProp: subStat?.appendPropId,
        substatLabel: subMeta?.label,
        substatValue: subStat?.statValue,
        formattedSubstatValue: subStat ? formatPropValue(subStat.appendPropId, subStat.statValue) : undefined,
      };
    } else if (item.flat?.itemType === 'ITEM_RELIQUARY' && item.reliquary) {
      const slot = item.flat.equipType ?? 'EQUIP_BRACER';
      const setId = extractReliquarySetId(item.flat.icon);
      const yattaSet = setId ? store?.reliquarySets?.[setId] : undefined;
      const setName = resolveLoc(
        item.flat.setNameTextMapHash,
        store,
        yattaSet?.name ?? 'Artifact Set'
      );
      setCounts.set(setName, (setCounts.get(setName) ?? 0) + 1);
      if (setId && !setIdByName.has(setName)) {
        setIdByName.set(setName, setId);
      }

      // Decode appendPropIdList into individual rolls grouped by prop
      const rollsByProp = new Map<string, SubstatRoll[]>();
      for (const rollId of item.reliquary.appendPropIdList ?? []) {
        const decoded = decodeAppendPropId(rollId);
        if (!decoded) continue;
        const list = rollsByProp.get(decoded.prop) ?? [];
        list.push(decoded);
        rollsByProp.set(decoded.prop, list);
      }

      const substats: ParsedSubstat[] = (item.flat.reliquarySubstats ?? []).map((sub) => {
        const meta = getPropLabel(sub.appendPropId, store?.loc);
        const rolls = rollsByProp.get(sub.appendPropId) ?? [];
        const rvPercent = rolls.reduce((acc, r) => acc + r.percent, 0);
        return {
          prop: sub.appendPropId,
          label: meta.label,
          shortLabel: meta.shortLabel,
          value: sub.statValue,
          formattedValue: formatPropValue(sub.appendPropId, sub.statValue),
          isPercent: meta.isPercent,
          rolls,
          rollCount: rolls.length,
          rvPercent,
        };
      });

      const crSub = substats.find((s) => s.prop === 'FIGHT_PROP_CRITICAL')?.value ?? 0;
      const cdSub = substats.find((s) => s.prop === 'FIGHT_PROP_CRITICAL_HURT')?.value ?? 0;
      const critValue = Number((crSub * 2 + cdSub).toFixed(1));

      const mainProp = item.flat.reliquaryMainstat?.mainPropId ?? 'FIGHT_PROP_HP';
      const mainValue = item.flat.reliquaryMainstat?.statValue ?? 0;
      const mainMeta = getPropLabel(mainProp, store?.loc);

      artifacts.push({
        itemId: item.itemId,
        slot,
        slotLabel: SLOT_LABELS[slot] ?? 'Artifact',
        name: resolveLoc(
          item.flat.nameTextMapHash,
          store,
          yattaSet?.pieces?.[slot] ?? SLOT_LABELS[slot] ?? 'Artifact'
        ),
        setName,
        icon: item.flat.icon,
        rarity: item.flat.rankLevel ?? 5,
        level: Math.max(0, (item.reliquary.level ?? 1) - 1),
        mainProp,
        mainLabel: mainMeta.label,
        mainValue,
        formattedMainValue: formatPropValue(mainProp, mainValue),
        critValue,
        setId: setId ?? undefined,
        substats,
      });
    }
  }

  // Sort artifacts Flower -> Plume -> Sands -> Goblet -> Circlet
  artifacts.sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));

  const setBonuses: ParsedSetBonus[] = [];
  for (const [setName, count] of setCounts.entries()) {
    const resolvedSetId = setIdByName.get(setName);
    if (count >= 4) {
      setBonuses.push({ name: setName, setId: resolvedSetId, count, activePieces: 4 });
    } else if (count >= 2) {
      setBonuses.push({ name: setName, setId: resolvedSetId, count, activePieces: 2 });
    }
  }
  setBonuses.sort((a, b) => b.activePieces - a.activePieces);

  const fourPieceSet = setBonuses.find((b) => b.activePieces === 4)?.name;
  if (fourPieceSet) {
    for (const art of artifacts) {
      art.isOffPiece = art.setName !== fourPieceSet;
    }
  }

  const rawConsts = charMeta?.Consts ?? [];
  const constellations: ParsedConstellation[] = Array.from({ length: 6 }, (_, idx) => ({
    level: idx + 1,
    icon: rawConsts[idx] ?? '',
    unlocked: idx < constellation,
  }));

  const totalCritValue = Number(
    artifacts.reduce((sum, art) => sum + art.critValue, 0).toFixed(1)
  );

  return {
    avatarId: avatar.avatarId,
    name,
    element,
    rarity,
    level,
    maxLevel,
    constellation,
    constellations,
    friendship,
    sideIcon,
    splashIcon,
    talents,
    stats,
    weapon,
    artifacts,
    setBonuses,
    totalCritValue,
    source,
    archivedAt,
  };
}
