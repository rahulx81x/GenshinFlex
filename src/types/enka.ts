export type GenshinElement =
  | 'Pyro'
  | 'Hydro'
  | 'Anemo'
  | 'Electro'
  | 'Dendro'
  | 'Cryo'
  | 'Geo'
  | 'Unknown';

export type EnkaElementKey =
  | 'Fire'
  | 'Water'
  | 'Wind'
  | 'Electric'
  | 'Grass'
  | 'Ice'
  | 'Rock';

export interface EnkaResponse {
  playerInfo?: EnkaPlayerInfo;
  avatarInfoList?: EnkaAvatarInfo[];
  ttl?: number;
  uid?: string;
}

export interface EnkaPlayerInfo {
  nickname?: string;
  level?: number;
  signature?: string;
  worldLevel?: number;
  nameCardId?: number;
  finishAchievementNum?: number;
  towerFloorIndex?: number;
  towerLevelIndex?: number;
  towerStarIndex?: number;
  theaterActIndex?: number;
  theaterModeIndex?: number;
  theaterStarIndex?: number;
  theaterStarsIndex?: number;
  showAvatarInfoList?: Array<{
    avatarId: number;
    level: number;
    costumeId?: number;
  }>;
  profilePicture?: {
    avatarId?: number;
    id?: number;
  };
}

export interface EnkaAvatarInfo {
  avatarId: number;
  propMap?: Record<string, { type: number; ival?: string; val?: string }>;
  fightPropMap?: Record<string, number>;
  talentIdList?: number[];
  skillDepotId?: number;
  inherentProudSkillList?: number[];
  skillLevelMap?: Record<string, number>;
  proudSkillExtraLevelMap?: Record<string, number>;
  equipList?: EnkaEquipItem[];
  fetterInfo?: {
    expLevel?: number;
  };
  costumeId?: number;
}

export interface EnkaEquipItem {
  itemId: number;
  reliquary?: {
    level: number;
    mainPropId: number;
    appendPropIdList?: number[];
  };
  weapon?: {
    level: number;
    promoteLevel?: number;
    affixMap?: Record<string, number>;
  };
  flat: EnkaFlatItem;
}

export interface EnkaFlatItem {
  nameTextMapHash?: string | number;
  setNameTextMapHash?: string | number;
  rankLevel?: number;
  itemType: 'ITEM_RELIQUARY' | 'ITEM_WEAPON';
  icon: string;
  equipType?: ArtifactSlotKey;
  reliquaryMainstat?: {
    mainPropId: string;
    statValue: number;
  };
  reliquarySubstats?: Array<{
    appendPropId: string;
    statValue: number;
  }>;
  weaponStats?: Array<{
    appendPropId: string;
    statValue: number;
  }>;
}

export type ArtifactSlotKey =
  | 'EQUIP_BRACER'
  | 'EQUIP_NECKLACE'
  | 'EQUIP_SHOES'
  | 'EQUIP_RING'
  | 'EQUIP_DRESS';

export interface StoreCharacter {
  Element?: EnkaElementKey;
  Consts?: string[];
  SkillOrder?: number[];
  Skills?: Record<string, string>;
  ProudMap?: Record<string, number>;
  NameTextMapHash?: string | number;
  SideIconName?: string;
  QualityType?: string;
  WeaponType?: string;
  Costumes?: Record<
    string,
    {
      sideIconName?: string;
      icon?: string;
      art?: string;
    }
  >;
}

export interface CachedGameStore {
  fetchedAt: number;
  characters: Record<string, StoreCharacter>;
  loc: Record<string, string>;
  reliquarySets?: Record<
    string,
    {
      name: string;
      pieces?: Record<string, string>;
    }
  >;
}

export interface CachedLivePayload {
  uid: string;
  fetchedAt: number;
  ttl: number;
  data: EnkaResponse;
  isSample?: boolean;
}

export interface ArchivedAvatarEntry {
  avatar: EnkaAvatarInfo;
  archivedAt: number;
}

export type RollQualityTier = 1 | 2 | 3 | 4;

export interface SubstatRoll {
  id: number;
  prop: string;
  tier: RollQualityTier;
  percent: 70 | 80 | 90 | 100;
  value: number;
}

export interface ParsedSubstat {
  prop: string;
  label: string;
  shortLabel: string;
  value: number;
  formattedValue: string;
  isPercent: boolean;
  rolls: SubstatRoll[];
  rollCount: number;
  rvPercent: number;
}

export interface ParsedArtifact {
  itemId: number;
  slot: ArtifactSlotKey;
  slotLabel: string;
  name: string;
  setName: string;
  icon: string;
  rarity: number;
  level: number;
  mainProp: string;
  mainLabel: string;
  mainValue: number;
  formattedMainValue: string;
  critValue: number;
  setId?: string;
  isOffPiece?: boolean;
  substats: ParsedSubstat[];
}

export interface ParsedWeapon {
  itemId: number;
  name: string;
  icon: string;
  rarity: number;
  level: number;
  maxLevel: number;
  refinement: number;
  baseAtk: number;
  substatProp?: string;
  substatLabel?: string;
  substatValue?: number;
  formattedSubstatValue?: string;
}

export interface ParsedTalent {
  id: number;
  icon: string;
  name?: string;
  baseLevel: number;
  extraLevel: number;
  totalLevel: number;
  isCrowned: boolean;
}

export interface ParsedSetBonus {
  name: string;
  setId?: string;
  count: number;
  activePieces: 2 | 4;
}

export interface SplashPosition {
  x: number;
  y: number;
  scale: number;
}

export interface ParsedConstellation {
  level: number;
  icon: string;
  name?: string;
  unlocked: boolean;
}

export interface ParsedCharacterBuild {
  avatarId: number;
  name: string;
  element: GenshinElement;
  rarity: number;
  level: number;
  maxLevel: number;
  constellation: number;
  constellations: ParsedConstellation[];
  friendship: number;
  sideIcon: string;
  splashIcon: string;
  talents: ParsedTalent[];
  stats: {
    maxHp: number;
    atk: number;
    def: number;
    em: number;
    critRate: number;
    critDmg: number;
    er: number;
    dmgBonusLabel: string;
    dmgBonusValue: number;
    healingBonus: number;
  };
  weapon: ParsedWeapon | null;
  artifacts: ParsedArtifact[];
  setBonuses: ParsedSetBonus[];
  totalCritValue: number;
  source: 'live' | 'archive';
  archivedAt?: number;
}
