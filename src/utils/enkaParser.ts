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
    color: '#ef7938',
    border: 'border-[#ef7938]/55',
    ring: 'ring-[#ef7938]/40',
    badge: 'bg-[#ef7938]/15 text-[#ffb48a] border-[#ef7938]/35 light:bg-[#ef7938]/12 light:text-[#b5470d] light:border-[#ef7938]/40',
    glow: 'radial-gradient(circle at 50% 45%, rgba(239, 121, 56, 0.28), transparent 68%)',
    text: 'text-[#ff9c66] light:text-[#c24d12]',
    bgSoft: 'bg-[#ef7938]/10',
  },
  Hydro: {
    color: '#3b9eff',
    border: 'border-[#3b9eff]/55',
    ring: 'ring-[#3b9eff]/40',
    badge: 'bg-[#3b9eff]/15 text-[#90caff] border-[#3b9eff]/35 light:bg-[#3b9eff]/12 light:text-[#1662b5] light:border-[#3b9eff]/40',
    glow: 'radial-gradient(circle at 50% 45%, rgba(59, 158, 255, 0.28), transparent 68%)',
    text: 'text-[#6cb8ff] light:text-[#1d6ec7]',
    bgSoft: 'bg-[#3b9eff]/10',
  },
  Anemo: {
    color: '#5ec7a6',
    border: 'border-[#5ec7a6]/55',
    ring: 'ring-[#5ec7a6]/40',
    badge: 'bg-[#5ec7a6]/15 text-[#9fe8d0] border-[#5ec7a6]/35 light:bg-[#5ec7a6]/14 light:text-[#177256] light:border-[#4ab090]/45',
    glow: 'radial-gradient(circle at 50% 45%, rgba(94, 199, 166, 0.26), transparent 68%)',
    text: 'text-[#7cd9bb] light:text-[#1b7a5d]',
    bgSoft: 'bg-[#5ec7a6]/10',
  },
  Electro: {
    color: '#b57edc',
    border: 'border-[#b57edc]/55',
    ring: 'ring-[#b57edc]/40',
    badge: 'bg-[#b57edc]/15 text-[#dab7f5] border-[#b57edc]/35 light:bg-[#b57edc]/14 light:text-[#6d3599] light:border-[#9e66c7]/45',
    glow: 'radial-gradient(circle at 50% 45%, rgba(181, 126, 220, 0.28), transparent 68%)',
    text: 'text-[#cba1eb] light:text-[#753aa3]',
    bgSoft: 'bg-[#b57edc]/10',
  },
  Dendro: {
    color: '#9ac83c',
    border: 'border-[#9ac83c]/55',
    ring: 'ring-[#9ac83c]/40',
    badge: 'bg-[#9ac83c]/15 text-[#c9ec85] border-[#9ac83c]/35 light:bg-[#9ac83c]/15 light:text-[#4c730c] light:border-[#7ca824]/45',
    glow: 'radial-gradient(circle at 50% 45%, rgba(154, 200, 60, 0.25), transparent 68%)',
    text: 'text-[#b5e05e] light:text-[#527a0f]',
    bgSoft: 'bg-[#9ac83c]/10',
  },
  Cryo: {
    color: '#98e4f5',
    border: 'border-[#98e4f5]/50',
    ring: 'ring-[#98e4f5]/40',
    badge: 'bg-[#98e4f5]/15 text-[#c7f2fc] border-[#98e4f5]/35 light:bg-[#6cc9e0]/15 light:text-[#156980] light:border-[#49abc4]/45',
    glow: 'radial-gradient(circle at 50% 45%, rgba(152, 228, 245, 0.24), transparent 68%)',
    text: 'text-[#a8ebfa] light:text-[#19728a]',
    bgSoft: 'bg-[#98e4f5]/10',
  },
  Geo: {
    color: '#e3a83b',
    border: 'border-[#e3a83b]/55',
    ring: 'ring-[#e3a83b]/40',
    badge: 'bg-[#e3a83b]/15 text-[#f7cf79] border-[#e3a83b]/35 light:bg-[#e3a83b]/15 light:text-[#8c5c0c] light:border-[#c99028]/45',
    glow: 'radial-gradient(circle at 50% 45%, rgba(227, 168, 59, 0.26), transparent 68%)',
    text: 'text-[#f0c05a] light:text-[#96630e]',
    bgSoft: 'bg-[#e3a83b]/10',
  },
  Unknown: {
    color: '#d3bc8e',
    border: 'border-[#d3bc8e]/45',
    ring: 'ring-[#d3bc8e]/35',
    badge: 'bg-[#d3bc8e]/12 text-[#ece0c6] border-[#d3bc8e]/30 light:bg-[#b69049]/12 light:text-[#634c22] light:border-[#b69049]/35',
    glow: 'radial-gradient(circle at 50% 45%, rgba(211, 188, 142, 0.2), transparent 68%)',
    text: 'text-[#e3d3b1] light:text-[#6e5628]',
    bgSoft: 'bg-[#d3bc8e]/10',
  },
};

export function getRarityFrameClass(rarity: number): {
  frame: string;
  badge: string;
} {
  if (rarity >= 5) {
    return {
      frame:
        'border-[#d99b43]/50 bg-gradient-to-br from-[#b6742b]/35 via-[#d99b43]/15 to-[#121726] light:border-[#c9872b]/60 light:from-[#f3d59b] light:via-[#f8e7c4] light:to-[#ead4aa]',
      badge:
        'border-[#e2ad54]/50 bg-[#141118]/90 text-[#f3ca7a] light:border-[#c9872b]/55 light:bg-[#fff7e6] light:text-[#8f540a]',
    };
  }
  if (rarity === 4) {
    return {
      frame:
        'border-[#a27bd6]/50 bg-gradient-to-br from-[#6d5499]/35 via-[#a27bd6]/15 to-[#121726] light:border-[#8e63c7]/55 light:from-[#e6daf7] light:via-[#efe6fa] light:to-[#dcd0ef]',
      badge:
        'border-[#a27bd6]/50 bg-[#141118]/90 text-[#cfb3f5] light:border-[#8e63c7]/50 light:bg-[#f6f0ff] light:text-[#5d3396]',
    };
  }
  return {
    frame:
      'border-[#5b8fd4]/45 bg-gradient-to-br from-[#486c9e]/30 via-[#5b8fd4]/15 to-[#121726] light:border-[#4b80c4]/50 light:from-[#dce9fa] light:via-[#e9f1fc] light:to-[#d2e0f5]',
    badge:
      'border-[#5b8fd4]/45 bg-[#121726]/90 text-[#9fc7f7] light:border-[#4b80c4]/50 light:bg-[#eef5ff] light:text-[#2a548f]',
  };
}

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
        'bg-gradient-to-r from-[#ef7938]/25 via-[#b57edc]/25 to-[#e2ad54]/25 text-[#f7e5c6] border-[#e2ad54]/55 shadow-[0_0_20px_rgba(226,173,84,0.26)] light:from-[#ef7938]/15 light:via-[#a27bd6]/15 light:to-[#d99b43]/20 light:text-[#7c3d12] light:border-[#c9872b]/60 light:shadow-[0_4px_16px_rgba(201,135,43,0.14)]',
      glowClass: 'text-[#f3ca7a] light:text-[#a86214]',
    };
  }
  if (cv >= 210) {
    return {
      label: 'Gold',
      badgeClass:
        'bg-[#d99b43]/20 text-[#f7d89c] border-[#d99b43]/50 shadow-[0_0_16px_rgba(217,155,67,0.22)] light:bg-[#d99b43]/15 light:text-[#7d4e0d] light:border-[#c9872b]/50 light:shadow-[0_4px_14px_rgba(201,135,43,0.12)]',
      glowClass: 'text-[#f3ca7a] light:text-[#965c10]',
    };
  }
  if (cv >= 180) {
    return {
      label: 'Purple',
      badgeClass:
        'bg-[#a27bd6]/20 text-[#dfcaf9] border-[#a27bd6]/45 light:bg-[#a27bd6]/15 light:text-[#5b3191] light:border-[#8e63c7]/50',
      glowClass: 'text-[#cfb3f5] light:text-[#6636a3]',
    };
  }
  return {
    label: 'Blue',
    badgeClass:
      'bg-[#5b8fd4]/20 text-[#b9d7fa] border-[#5b8fd4]/45 light:bg-[#5b8fd4]/14 light:text-[#234d85] light:border-[#4b80c4]/50',
    glowClass: 'text-[#9fc7f7] light:text-[#2a5996]',
  };
}

export function getPieceCvBadgeClass(cv: number): string {
  if (cv >= 50) {
    return 'bg-[#ef7938]/20 text-[#ffc4a3] border-[#ef7938]/50 shadow-[0_0_12px_rgba(239,121,56,0.25)] light:bg-[#ef7938]/14 light:text-[#a33d09] light:border-[#ef7938]/55 light:shadow-none';
  }
  if (cv >= 40) {
    return 'bg-[#d99b43]/20 text-[#f7d89c] border-[#d99b43]/50 light:bg-[#d99b43]/15 light:text-[#7d4e0d] light:border-[#c9872b]/55';
  }
  if (cv >= 30) {
    return 'bg-[#a27bd6]/20 text-[#dfcaf9] border-[#a27bd6]/45 light:bg-[#a27bd6]/14 light:text-[#5b3191] light:border-[#8e63c7]/50';
  }
  if (cv >= 20) {
    return 'bg-[#5b8fd4]/18 text-[#b9d7fa] border-[#5b8fd4]/35 light:bg-[#5b8fd4]/12 light:text-[#234d85] light:border-[#4b80c4]/45';
  }
  return 'bg-[#1a1f2e]/85 text-[#9c9487] border-[#d3bc8e]/15 light:bg-[#ebe4d5]/85 light:text-[#6b6459] light:border-[#a6844a]/25';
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
