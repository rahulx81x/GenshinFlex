import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Loader2,
  Lock,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import type {
  ParsedArtifact,
  ParsedCharacterBuild,
  ParsedConstellation,
  ParsedSetBonus,
  ParsedTalent,
  ParsedWeapon,
} from '../types/enka';
import {
  type CharacterDetailData,
  fetchCharacterDetails,
  fetchReliquaryDetails,
  fetchWeaponDetails,
  formatTalentParamLines,
  type ReliquaryDetailData,
  type WeaponDetailData,
} from '../services/enkaApi';
import {
  computeArtifactRvPercent,
  getPieceCvBadgeClass,
  getRollPipClass,
} from '../utils/enkaParser';
import { EnkaImage } from './EnkaImage';

export type InspectedTarget =
  | { kind: 'talent'; slotIndex: number; talent: ParsedTalent }
  | { kind: 'constellation'; idx: number; constellation: ParsedConstellation }
  | { kind: 'artifact'; artifact: ParsedArtifact }
  | { kind: 'setBonus'; setBonus: ParsedSetBonus }
  | { kind: 'weapon'; weapon: ParsedWeapon };

interface DetailInspectorModalProps {
  target: InspectedTarget | null;
  build: ParsedCharacterBuild;
  highlightedSet: Set<string>;
  charDetails: CharacterDetailData | null;
  onCharDetailsLoaded?: (details: CharacterDetailData) => void;
  onClose: () => void;
}

const DEFAULT_SLOT_NAMES = ['Normal Attack', 'Elemental Skill', 'Elemental Burst'] as const;

export const DetailInspectorModal: React.FC<DetailInspectorModalProps> = ({
  target,
  build,
  highlightedSet,
  charDetails,
  onCharDetailsLoaded,
  onClose,
}) => {
  const [loadingChar, setLoadingChar] = useState(false);
  const [relicDetail, setRelicDetail] = useState<ReliquaryDetailData | null>(null);
  const [loadingRelic, setLoadingRelic] = useState(false);
  const [weaponDetail, setWeaponDetail] = useState<WeaponDetailData | null>(null);
  const [loadingWeapon, setLoadingWeapon] = useState(false);

  // Close on Escape
  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, onClose]);

  // Fetch character talent/constellation details if needed
  useEffect(() => {
    if (!target || (target.kind !== 'talent' && target.kind !== 'constellation') || charDetails) return;
    let cancelled = false;
    setLoadingChar(true);
    fetchCharacterDetails(build.avatarId, build.element)
      .then((res) => {
        if (!cancelled && res) onCharDetailsLoaded?.(res);
      })
      .finally(() => {
        if (!cancelled) setLoadingChar(false);
      });
    return () => {
      cancelled = true;
    };
  }, [target, charDetails, build.avatarId, build.element, onCharDetailsLoaded]);

  // Fetch weapon passive & lore when inspecting a weapon
  useEffect(() => {
    if (!target || target.kind !== 'weapon') {
      setWeaponDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingWeapon(true);
    fetchWeaponDetails(target.weapon.itemId)
      .then((res) => {
        if (!cancelled) setWeaponDetail(res);
      })
      .finally(() => {
        if (!cancelled) setLoadingWeapon(false);
      });
    return () => {
      cancelled = true;
    };
  }, [target]);

  // Fetch reliquary set details when inspecting an artifact or active set bonus
  useEffect(() => {
    const targetSetId =
      target?.kind === 'artifact'
        ? target.artifact.setId
        : target?.kind === 'setBonus'
          ? target.setBonus.setId ??
            build.artifacts.find((a) => a.setName === target.setBonus.name)?.setId
          : undefined;

    if (!targetSetId) {
      setRelicDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingRelic(true);
    fetchReliquaryDetails(targetSetId)
      .then((res) => {
        if (!cancelled) setRelicDetail(res);
      })
      .finally(() => {
        if (!cancelled) setLoadingRelic(false);
      });
    return () => {
      cancelled = true;
    };
  }, [target, build.artifacts]);

  if (!target) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm light:bg-slate-900/45"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0e1422] shadow-[0_24px_80px_rgba(0,0,0,0.85)] light:border-slate-200 light:bg-white light:shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {target.kind === 'talent' && (
          <TalentDetailBody
            talent={target.talent}
            slotIndex={target.slotIndex}
            detail={charDetails?.talents[target.slotIndex]}
            loading={loadingChar}
            onClose={onClose}
          />
        )}

        {target.kind === 'constellation' && (
          <ConstellationDetailBody
            constellation={target.constellation}
            detail={charDetails?.constellations[target.idx]}
            loading={loadingChar}
            onClose={onClose}
          />
        )}

        {target.kind === 'artifact' && (
          <ArtifactDetailBody
            artifact={target.artifact}
            build={build}
            highlightedSet={highlightedSet}
            relicDetail={relicDetail}
            loading={loadingRelic}
            onClose={onClose}
          />
        )}

        {target.kind === 'setBonus' && (
          <SetBonusDetailBody
            setBonus={target.setBonus}
            build={build}
            relicDetail={relicDetail}
            loading={loadingRelic}
            onClose={onClose}
          />
        )}

        {target.kind === 'weapon' && (
          <WeaponDetailBody
            weapon={target.weapon}
            weaponDetail={weaponDetail}
            loading={loadingWeapon}
            onClose={onClose}
          />
        )}
      </div>
    </div>
  );
};

const TalentDetailBody: React.FC<{
  talent: ParsedTalent;
  slotIndex: number;
  detail?: CharacterDetailData['talents'][number];
  loading: boolean;
  onClose: () => void;
}> = ({ talent, slotIndex, detail, loading, onClose }) => {
  const slotTitle = detail?.slotLabel ?? DEFAULT_SLOT_NAMES[slotIndex] ?? `Talent ${slotIndex + 1}`;
  const fullName = detail?.name ?? talent.name ?? slotTitle;
  const promo =
    detail?.promoteByLevel[talent.totalLevel] ??
    detail?.promoteByLevel[talent.baseLevel];
  const paramRows = promo
    ? formatTalentParamLines(promo.description, promo.params)
    : [];

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4 light:border-slate-200">
        <div className="flex items-center gap-3.5">
          <div
            className={`relative h-12 w-12 shrink-0 rounded-full border p-1.5 ${
              talent.isCrowned
                ? 'border-amber-400/75 bg-gradient-to-br from-amber-500/30 via-yellow-500/15 to-slate-900 shadow-[0_0_16px_rgba(251,191,36,0.5)] ring-1 ring-amber-300/40 light:border-amber-500 light:from-amber-400/35 light:via-amber-500/20 light:to-slate-900'
                : 'border-white/15 bg-slate-900 light:border-slate-300 light:bg-slate-800'
            }`}
          >
            <EnkaImage
              icon={talent.icon || detail?.icon || ''}
              alt={fullName}
              fallbackText={slotTitle.slice(0, 1)}
              fallbackClassName="rounded-full bg-transparent text-sm font-bold text-slate-100"
              className="h-full w-full rounded-full object-contain"
            />
            {talent.isCrowned && (
              <Crown className="absolute -top-1.5 -right-1.5 h-4 w-4 fill-amber-400 text-amber-300 drop-shadow" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-sky-300 uppercase light:bg-sky-50 light:text-sky-700">
                {slotTitle}
              </span>
              <span className="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums light:border-slate-300 light:bg-slate-100 light:text-slate-900">
                Lv. {talent.totalLevel}
                {talent.extraLevel > 0 ? ` (${talent.baseLevel} + ${talent.extraLevel})` : ''}
              </span>
              {talent.isCrowned && (
                <span className="rounded border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 light:border-amber-300 light:bg-amber-50 light:text-amber-700">
                  Crowned
                </span>
              )}
            </div>
            <h3 className="mt-1 text-base font-bold text-white sm:text-lg light:text-slate-900">
              {fullName}
            </h3>
          </div>
        </div>
        <CloseButton onClose={onClose} />
      </div>

      <div className="sleek-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
        {loading ? (
          <LoadingState label="Loading talent description..." />
        ) : detail?.description ? (
          <div className="whitespace-pre-line rounded-xl border border-white/10 bg-[#090d16]/75 p-4 text-xs leading-relaxed text-slate-300 light:border-slate-200 light:bg-slate-50 light:text-slate-700">
            {detail.description}
          </div>
        ) : (
          <p className="text-xs text-slate-400 light:text-slate-500">
            Detailed talent description is not available from the data source for this character yet.
          </p>
        )}

        {paramRows.length > 0 && (
          <div className="rounded-xl border border-white/10 bg-[#090d16]/75 p-4 light:border-slate-200 light:bg-slate-50">
            <div className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase light:text-slate-500">
              Skill Attributes (Lv. {talent.totalLevel})
            </div>
            <div className="divide-y divide-white/[0.06] light:divide-slate-200">
              {paramRows.map((row, idx) => (
                <div key={`${row.label}-${idx}`} className="flex items-center justify-between gap-4 py-1.5 text-xs">
                  <span className="text-slate-300 light:text-slate-600">{row.label}</span>
                  <span className="shrink-0 font-mono font-semibold text-white tabular-nums light:text-slate-900">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

const ConstellationDetailBody: React.FC<{
  constellation: ParsedConstellation;
  detail?: CharacterDetailData['constellations'][number];
  loading: boolean;
  onClose: () => void;
}> = ({ constellation, detail, loading, onClose }) => {
  const title = detail?.name ?? constellation.name ?? `Constellation ${constellation.level}`;
  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4 light:border-slate-200">
        <div className="flex items-center gap-3.5">
          <div
            className={`relative h-12 w-12 shrink-0 rounded-full border p-1.5 ${
              constellation.unlocked
                ? 'border-sky-300/65 bg-[#0f172a] shadow-[0_0_16px_rgba(56,189,248,0.28)] light:border-sky-500 light:bg-slate-800'
                : 'border-white/15 bg-slate-900/70 opacity-65 light:border-slate-300 light:bg-slate-800/70'
            }`}
          >
            <EnkaImage
              icon={constellation.icon || detail?.icon || ''}
              alt={title}
              fallbackText={`C${constellation.level}`}
              fallbackClassName="rounded-full bg-transparent font-mono text-xs font-bold text-slate-100"
              className={`h-full w-full rounded-full object-contain ${
                constellation.unlocked ? 'brightness-125' : 'grayscale'
              }`}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[11px] font-bold text-white light:bg-slate-100 light:text-slate-900">
                C{constellation.level}
              </span>
              {constellation.unlocked ? (
                <span className="inline-flex items-center gap-1 rounded border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 light:border-emerald-300 light:bg-emerald-50 light:text-emerald-700">
                  <Unlock className="h-3 w-3" />
                  Unlocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-slate-400 light:border-slate-300 light:bg-slate-100 light:text-slate-600">
                  <Lock className="h-3 w-3" />
                  Locked
                </span>
              )}
            </div>
            <h3 className="mt-1 text-base font-bold text-white sm:text-lg light:text-slate-900">
              {title}
            </h3>
          </div>
        </div>
        <CloseButton onClose={onClose} />
      </div>

      <div className="sleek-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
        {loading ? (
          <LoadingState label="Loading constellation description..." />
        ) : detail?.description ? (
          <div className="whitespace-pre-line rounded-xl border border-white/10 bg-[#090d16]/75 p-4 text-xs leading-relaxed text-slate-300 light:border-slate-200 light:bg-slate-50 light:text-slate-700">
            {detail.description}
          </div>
        ) : (
          <p className="text-xs text-slate-400 light:text-slate-500">
            Constellation details are not available from the data source for this character yet.
          </p>
        )}
      </div>
    </>
  );
};

const ArtifactDetailBody: React.FC<{
  artifact: ParsedArtifact;
  build: ParsedCharacterBuild;
  highlightedSet: Set<string>;
  relicDetail: ReliquaryDetailData | null;
  loading: boolean;
  onClose: () => void;
}> = ({ artifact, build, highlightedSet, relicDetail, loading, onClose }) => {
  const pieceRv = computeArtifactRvPercent(artifact, highlightedSet);
  const matchingSetBonus = build.setBonuses.find((b) => b.name === artifact.setName);
  const pieceDescription = relicDetail?.suit?.[artifact.slot]?.description;

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4 light:border-slate-200">
        <div className="flex items-center gap-3.5">
          <div className="relative h-14 w-14 shrink-0 rounded-xl border border-white/15 bg-[#090d16] p-1 light:border-slate-200 light:bg-slate-50">
            <EnkaImage
              icon={artifact.icon}
              alt={artifact.name}
              className="h-full w-full object-contain"
            />
            <span className="absolute -right-1 -bottom-1 rounded bg-[#080b12]/95 px-1.5 py-0 font-mono text-[10px] font-bold text-slate-100 ring-1 ring-white/15 light:bg-slate-800 light:text-white">
              +{artifact.level}
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-400 light:text-slate-500">
                {artifact.slotLabel} · {'★'.repeat(artifact.rarity)}
              </span>
              {artifact.isOffPiece && (
                <span className="rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0 text-[9px] font-bold text-amber-300 uppercase light:border-amber-400 light:bg-amber-100 light:text-amber-800">
                  Off-Piece
                </span>
              )}
              <span
                className={`rounded border px-1.5 py-0 font-mono text-[10px] font-bold tabular-nums ${getPieceCvBadgeClass(artifact.critValue)}`}
              >
                {artifact.critValue.toFixed(1)} CV
              </span>
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0 font-mono text-[10px] font-semibold text-emerald-300 tabular-nums light:border-emerald-300 light:bg-emerald-50 light:text-emerald-700">
                {pieceRv}% RV
              </span>
            </div>
            <h3 className="mt-0.5 truncate text-base font-bold text-white sm:text-lg light:text-slate-900">
              {artifact.name}
            </h3>
            <p className="text-xs font-medium text-sky-300 light:text-sky-700">
              {artifact.setName}
            </p>
          </div>
        </div>
        <CloseButton onClose={onClose} />
      </div>

      <div className="sleek-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
        {/* Main Stat */}
        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090d16]/75 px-4 py-3 light:border-slate-200 light:bg-slate-50">
          <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase light:text-slate-500">
            Main Stat · {artifact.mainLabel}
          </span>
          <span className="font-mono text-lg font-extrabold text-white tabular-nums light:text-slate-900">
            +{artifact.formattedMainValue}
          </span>
        </div>

        {/* Substat Roll Quality Breakdown */}
        <div className="rounded-xl border border-white/10 bg-[#090d16]/75 p-4 light:border-slate-200 light:bg-slate-50">
          <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold tracking-wider text-slate-400 uppercase light:text-slate-500">
            <span>Substats &amp; Roll Quality</span>
            <span>Individual Rolls</span>
          </div>
          <div className="space-y-2.5">
            {artifact.substats.map((sub) => {
              const isHighlighted = highlightedSet.has(sub.prop);
              return (
                <div
                  key={sub.prop}
                  className={`rounded-lg border px-3 py-2 ${
                    isHighlighted
                      ? 'border-amber-400/35 bg-amber-500/[0.08] light:border-amber-300 light:bg-amber-50/70'
                      : 'border-white/[0.07] bg-white/[0.02] light:border-slate-200 light:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-semibold ${
                          isHighlighted ? 'text-amber-200 light:text-amber-900' : 'text-slate-200 light:text-slate-800'
                        }`}
                      >
                        {sub.label}
                      </span>
                      {sub.rollCount > 0 && (
                        <span className="rounded bg-white/10 px-1.5 py-0 font-mono text-[10px] text-slate-300 light:bg-slate-100 light:text-slate-600">
                          {sub.rollCount} roll{sub.rollCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      {sub.rvPercent > 0 && (
                        <span className="text-[11px] text-emerald-300 light:text-emerald-700">
                          {sub.rvPercent}% RV
                        </span>
                      )}
                      <span className="font-bold text-white light:text-slate-900">
                        +{sub.formattedValue}
                      </span>
                    </div>
                  </div>
                  {sub.rolls.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {sub.rolls.map((r, rIdx) => (
                        <span
                          key={`${r.id}-${rIdx}`}
                          className="inline-flex items-center gap-1 rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 light:bg-slate-100 light:text-slate-700"
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${getRollPipClass(r.tier, true)}`} />
                          {r.percent}%
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Set Bonus Effects */}
        {loading ? (
          <LoadingState label="Loading artifact set effects..." />
        ) : (
          <>
            <SetEffectsPanel
              relicDetail={relicDetail}
              activePieces={matchingSetBonus?.activePieces ?? 0}
            />

            {pieceDescription && (
              <div className="rounded-xl border border-white/10 bg-[#090d16]/75 p-4 text-xs leading-relaxed italic text-slate-400 light:border-slate-200 light:bg-slate-50 light:text-slate-600">
                {pieceDescription}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
};

const SetEffectsPanel: React.FC<{
  relicDetail: ReliquaryDetailData | null;
  activePieces: number;
}> = ({ relicDetail, activePieces }) => {
  if (!relicDetail || relicDetail.setEffects.length === 0) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#090d16]/75 p-4 light:border-slate-200 light:bg-slate-50">
      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase light:text-slate-500">
        <Sparkles className="h-3.5 w-3.5 text-emerald-400 light:text-emerald-600" />
        Set Bonuses
      </div>
      <div className="space-y-2">
        {relicDetail.setEffects.map((eff) => {
          const isActive = activePieces >= eff.pieces;
          return (
            <div
              key={eff.pieces}
              className={`rounded-lg border p-2.5 text-xs leading-relaxed ${
                isActive
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-100 light:border-emerald-300 light:bg-emerald-50 light:text-emerald-900'
                  : 'border-white/[0.06] bg-white/[0.02] text-slate-400 light:border-slate-200 light:bg-white light:text-slate-600'
              }`}
            >
              <div className="mb-0.5 flex items-center gap-1.5 font-bold">
                {isActive && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 light:text-emerald-600" />
                )}
                <span>{eff.pieces}-Piece Bonus</span>
              </div>
              {eff.text}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const SetBonusDetailBody: React.FC<{
  setBonus: ParsedSetBonus;
  build: ParsedCharacterBuild;
  relicDetail: ReliquaryDetailData | null;
  loading: boolean;
  onClose: () => void;
}> = ({ setBonus, build, relicDetail, loading, onClose }) => {
  const samplePiece = build.artifacts.find((a) => a.setName === setBonus.name);
  const icon = relicDetail?.suit?.EQUIP_BRACER?.icon ?? samplePiece?.icon ?? '';

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4 light:border-slate-200">
        <div className="flex items-center gap-3.5">
          <div className="relative h-12 w-12 shrink-0 rounded-xl border border-emerald-400/35 bg-[#090d16] p-1 light:border-emerald-300 light:bg-emerald-50/40">
            <EnkaImage
              icon={icon}
              alt={setBonus.name}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 light:border-emerald-300 light:bg-emerald-50 light:text-emerald-700">
                {setBonus.activePieces}pc Active ({setBonus.count} Equipped)
              </span>
            </div>
            <h3 className="mt-1 truncate text-base font-bold text-white sm:text-lg light:text-slate-900">
              {setBonus.name}
            </h3>
          </div>
        </div>
        <CloseButton onClose={onClose} />
      </div>

      <div className="sleek-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
        {loading ? (
          <LoadingState label="Loading artifact set effects..." />
        ) : relicDetail && relicDetail.setEffects.length > 0 ? (
          <SetEffectsPanel
            relicDetail={relicDetail}
            activePieces={setBonus.activePieces}
          />
        ) : (
          <p className="text-xs text-slate-400 light:text-slate-500">
            Artifact set bonus descriptions are not available for this set yet.
          </p>
        )}
      </div>
    </>
  );
};

const WeaponDetailBody: React.FC<{
  weapon: ParsedWeapon;
  weaponDetail: WeaponDetailData | null;
  loading: boolean;
  onClose: () => void;
}> = ({ weapon, weaponDetail, loading, onClose }) => {
  const [selectedRefinement, setSelectedRefinement] = useState(weapon.refinement);

  useEffect(() => {
    setSelectedRefinement(weapon.refinement);
  }, [weapon.itemId, weapon.refinement]);

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4 light:border-slate-200">
        <div className="flex items-center gap-3.5">
          <div className="relative h-14 w-14 shrink-0 rounded-xl border border-amber-400/35 bg-gradient-to-br from-amber-500/15 to-slate-900 p-1.5 light:border-amber-400/50 light:from-amber-100 light:to-slate-200">
            <EnkaImage
              icon={weapon.icon}
              alt={weapon.name}
              className="h-full w-full object-contain"
            />
            <span className="absolute -right-1.5 -bottom-1.5 rounded-md border border-amber-400/40 bg-[#090d16] px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300 light:border-amber-500/50 light:bg-amber-50 light:text-amber-700">
              R{weapon.refinement}
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {weaponDetail?.type && (
                <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-amber-300 uppercase light:bg-amber-100 light:text-amber-800">
                  {weaponDetail.type}
                </span>
              )}
              <span className="text-[11px] font-semibold text-slate-400 light:text-slate-500">
                Lv. {weapon.level}/{weapon.maxLevel} · {'★'.repeat(weapon.rarity)}
              </span>
            </div>
            <h3 className="mt-0.5 truncate text-base font-bold text-white sm:text-lg light:text-slate-900">
              {weapon.name}
            </h3>
          </div>
        </div>
        <CloseButton onClose={onClose} />
      </div>

      <div className="sleek-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-white/10 bg-[#090d16]/75 px-4 py-3 light:border-slate-200 light:bg-slate-50">
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase light:text-slate-500">
              Base ATK
            </div>
            <div className="mt-0.5 font-mono text-lg font-extrabold text-white tabular-nums light:text-slate-900">
              {Math.round(weapon.baseAtk)}
            </div>
          </div>
          {weapon.substatLabel && weapon.formattedSubstatValue && (
            <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 px-4 py-3 light:border-sky-300 light:bg-sky-50">
              <div className="text-[10px] font-semibold tracking-wider text-sky-300 uppercase light:text-sky-700">
                {weapon.substatLabel}
              </div>
              <div className="mt-0.5 font-mono text-lg font-extrabold text-white tabular-nums light:text-slate-900">
                {weapon.formattedSubstatValue}
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <LoadingState label="Loading weapon passive & details..." />
        ) : (
          <>
            {weaponDetail && weaponDetail.affixes.length > 0 ? (
              <div className="space-y-2.5">
                {weaponDetail.affixes.map((affix, idx) => {
                  const ranks = Object.keys(affix.upgradeDescriptions)
                    .map(Number)
                    .filter((n) => Number.isFinite(n))
                    .sort((a, b) => a - b);
                  const activeRank = affix.upgradeDescriptions[selectedRefinement]
                    ? selectedRefinement
                    : ranks[0];
                  const passiveText = activeRank ? affix.upgradeDescriptions[activeRank] : '';

                  return (
                    <div
                      key={`${affix.name}-${idx}`}
                      className="rounded-xl border border-amber-400/25 bg-amber-500/[0.06] p-4 light:border-amber-300 light:bg-amber-50/70"
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-amber-200 light:text-amber-900">
                          {affix.name}
                        </span>
                        {ranks.length > 1 && (
                          <div className="flex items-center gap-1">
                            {ranks.map((r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setSelectedRefinement(r)}
                                className={`cursor-pointer rounded px-1.5 py-0.5 font-mono text-[10px] font-bold transition ${
                                  r === activeRank
                                    ? 'bg-amber-400/30 text-amber-100 ring-1 ring-amber-400/60 light:bg-amber-200 light:text-amber-900'
                                    : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200 light:bg-white light:text-slate-500 light:hover:text-slate-800'
                                }`}
                                title={
                                  r === weapon.refinement
                                    ? `Equipped Refinement (R${r})`
                                    : `Preview Refinement R${r}`
                                }
                              >
                                R{r}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      {passiveText ? (
                        <p className="whitespace-pre-line text-xs leading-relaxed text-slate-200 light:text-slate-700">
                          {passiveText}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-400 light:text-slate-500">
                          Passive details unavailable.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 light:text-slate-500">
                Weapon passive details are not available from the data source for this weapon yet.
              </p>
            )}

            {weaponDetail?.description && (
              <div className="rounded-xl border border-white/10 bg-[#090d16]/75 p-4 text-xs leading-relaxed italic text-slate-400 light:border-slate-200 light:bg-slate-50 light:text-slate-600">
                {weaponDetail.description}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
};

const LoadingState: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#090d16]/75 p-4 text-xs text-slate-400 light:border-slate-200 light:bg-slate-50 light:text-slate-600">
    <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
    {label}
  </div>
);

const CloseButton: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <button
    type="button"
    onClick={onClose}
    className="shrink-0 cursor-pointer rounded-xl border border-white/10 bg-white/5 p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white light:border-slate-200 light:bg-slate-100 light:text-slate-500 light:hover:bg-slate-200 light:hover:text-slate-900"
    aria-label="Close details"
  >
    <X className="h-4 w-4" />
  </button>
);
