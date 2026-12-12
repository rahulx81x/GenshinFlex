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
  getRarityFrameClass,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm light:bg-[#1f1c16]/45"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#d3bc8e]/22 bg-[#121726] shadow-[0_24px_80px_rgba(0,0,0,0.85)] light:border-[#a6844a]/30 light:bg-[#fbf8f2] light:shadow-2xl"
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
      <div className="flex items-start justify-between gap-3 border-b border-[#d3bc8e]/14 px-5 py-4 light:border-[#a6844a]/22">
        <div className="flex items-center gap-3.5">
          <div
            className={`relative h-12 w-12 shrink-0 rounded-full border p-1.5 ${
              talent.isCrowned
                ? 'border-[#e2ad54]/80 bg-gradient-to-br from-[#d99b43]/35 via-[#e2ad54]/15 to-[#121726] shadow-[0_0_16px_rgba(226,173,84,0.5)] ring-1 ring-[#e2ad54]/40 light:border-[#c9872b] light:from-[#f3d59b] light:via-[#e8c36e] light:to-[#2d3345]'
                : 'border-[#d3bc8e]/22 bg-[#1a2033] light:border-[#a6844a]/35 light:bg-[#2d3345]'
            }`}
          >
            <EnkaImage
              icon={talent.icon || detail?.icon || ''}
              alt={fullName}
              fallbackText={slotTitle.slice(0, 1)}
              fallbackClassName="rounded-full bg-transparent text-sm font-bold text-[#f3ece0]"
              className="h-full w-full rounded-full object-contain"
            />
            {talent.isCrowned && (
              <Crown className="absolute -top-1.5 -right-1.5 h-4 w-4 fill-[#f3ca7a] text-[#e2ad54] drop-shadow" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#d3bc8e]/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#e8d5ad] uppercase light:bg-[#b98c3b]/15 light:text-[#785414]">
                {slotTitle}
              </span>
              <span className="rounded border border-[#d3bc8e]/22 bg-[#d3bc8e]/8 px-2 py-0.5 font-mono text-[11px] font-bold text-[#f3ece0] tabular-nums light:border-[#a6844a]/30 light:bg-[#f3eee4] light:text-[#2d3345]">
                Lv. {talent.totalLevel}
                {talent.extraLevel > 0 ? ` (${talent.baseLevel} + ${talent.extraLevel})` : ''}
              </span>
              {talent.isCrowned && (
                <span className="rounded border border-[#e2ad54]/45 bg-[#d99b43]/18 px-2 py-0.5 text-[10px] font-semibold text-[#f3ca7a] light:border-[#c9872b]/45 light:bg-[#f3d59b]/50 light:text-[#7d4e0d]">
                  Crowned
                </span>
              )}
            </div>
            <h3 className="mt-1 text-base font-bold text-[#f3ece0] sm:text-lg light:text-[#2d3345]">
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
          <div className="whitespace-pre-line rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/75 p-4 text-xs leading-relaxed text-[#ded5c4] light:border-[#a6844a]/22 light:bg-[#f3eee4] light:text-[#3d362c]">
            {detail.description}
          </div>
        ) : (
          <p className="text-xs text-[#a8a095] light:text-[#6b6459]">
            Detailed talent description is not available from the data source for this character yet.
          </p>
        )}

        {paramRows.length > 0 && (
          <div className="rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/75 p-4 light:border-[#a6844a]/22 light:bg-[#f3eee4]">
            <div className="mb-2 text-[11px] font-semibold tracking-wider text-[#a8a095] uppercase light:text-[#6b6459]">
              Skill Attributes (Lv. {talent.totalLevel})
            </div>
            <div className="divide-y divide-[#d3bc8e]/10 light:divide-[#a6844a]/18">
              {paramRows.map((row, idx) => (
                <div key={`${row.label}-${idx}`} className="flex items-center justify-between gap-4 py-1.5 text-xs">
                  <span className="text-[#cbc3b4] light:text-[#5c5549]">{row.label}</span>
                  <span className="shrink-0 font-mono font-semibold text-[#f3ece0] tabular-nums light:text-[#2d3345]">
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
      <div className="flex items-start justify-between gap-3 border-b border-[#d3bc8e]/14 px-5 py-4 light:border-[#a6844a]/22">
        <div className="flex items-center gap-3.5">
          <div
            className={`relative h-12 w-12 shrink-0 rounded-full border p-1.5 ${
              constellation.unlocked
                ? 'border-[#58d5f7]/65 bg-[#10182b] shadow-[0_0_16px_rgba(88,213,247,0.28)] light:border-[#1889ad] light:bg-[#1b2840]'
                : 'border-[#d3bc8e]/20 bg-[#1a2033]/70 opacity-65 light:border-[#a6844a]/35 light:bg-[#2d3345]/60'
            }`}
          >
            <EnkaImage
              icon={constellation.icon || detail?.icon || ''}
              alt={title}
              fallbackText={`C${constellation.level}`}
              fallbackClassName="rounded-full bg-transparent font-mono text-xs font-bold text-[#f3ece0]"
              className={`h-full w-full rounded-full object-contain ${
                constellation.unlocked ? 'brightness-125' : 'grayscale'
              }`}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#d3bc8e]/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#f3ece0] light:bg-[#efe9dc] light:text-[#2d3345]">
                C{constellation.level}
              </span>
              {constellation.unlocked ? (
                <span className="inline-flex items-center gap-1 rounded border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 light:border-emerald-400/50 light:bg-emerald-50 light:text-emerald-800">
                  <Unlock className="h-3 w-3" />
                  Unlocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded border border-[#d3bc8e]/20 bg-[#d3bc8e]/8 px-2 py-0.5 text-[10px] font-semibold text-[#a8a095] light:border-[#a6844a]/25 light:bg-[#f3eee4] light:text-[#6b6459]">
                  <Lock className="h-3 w-3" />
                  Locked
                </span>
              )}
            </div>
            <h3 className="mt-1 text-base font-bold text-[#f3ece0] sm:text-lg light:text-[#2d3345]">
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
          <div className="whitespace-pre-line rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/75 p-4 text-xs leading-relaxed text-[#ded5c4] light:border-[#a6844a]/22 light:bg-[#f3eee4] light:text-[#3d362c]">
            {detail.description}
          </div>
        ) : (
          <p className="text-xs text-[#a8a095] light:text-[#6b6459]">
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

  const rarityClasses = getRarityFrameClass(artifact.rarity);

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-[#d3bc8e]/14 px-5 py-4 light:border-[#a6844a]/22">
        <div className="flex items-center gap-3.5">
          <div className={`relative h-14 w-14 shrink-0 rounded-xl border p-1 ${rarityClasses.frame}`}>
            <EnkaImage
              icon={artifact.icon}
              alt={artifact.name}
              className="h-full w-full object-contain"
            />
            <span className="absolute -right-1 -bottom-1 rounded bg-[#0b0e18]/95 px-1.5 py-0 font-mono text-[10px] font-bold text-[#ece5d8] ring-1 ring-[#d3bc8e]/25 light:bg-[#2d3345] light:text-[#fbf8f2]">
              +{artifact.level}
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#a8a095] light:text-[#6b6459]">
                {artifact.slotLabel} · {'★'.repeat(artifact.rarity)}
              </span>
              {artifact.isOffPiece && (
                <span className="rounded border border-[#d3bc8e]/45 bg-[#d3bc8e]/15 px-1.5 py-0 text-[9px] font-bold text-[#e8d5ad] uppercase light:border-[#b69049]/50 light:bg-[#efe4cc] light:text-[#73531a]">
                  Off-Piece
                </span>
              )}
              <span
                className={`rounded border px-1.5 py-0 font-mono text-[10px] font-bold tabular-nums ${getPieceCvBadgeClass(artifact.critValue)}`}
              >
                {artifact.critValue.toFixed(1)} CV
              </span>
              <span className="rounded border border-emerald-500/35 bg-emerald-500/12 px-1.5 py-0 font-mono text-[10px] font-semibold text-emerald-300 tabular-nums light:border-emerald-400/50 light:bg-emerald-50 light:text-emerald-800">
                {pieceRv}% RV
              </span>
            </div>
            <h3 className="mt-0.5 truncate text-base font-bold text-[#f3ece0] sm:text-lg light:text-[#2d3345]">
              {artifact.name}
            </h3>
            <p className="text-xs font-medium text-[#e8d5ad] light:text-[#8c6422]">
              {artifact.setName}
            </p>
          </div>
        </div>
        <CloseButton onClose={onClose} />
      </div>

      <div className="sleek-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
        {/* Main Stat */}
        <div className="flex items-center justify-between rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/75 px-4 py-3 light:border-[#a6844a]/22 light:bg-[#f3eee4]">
          <span className="text-xs font-semibold tracking-wider text-[#a8a095] uppercase light:text-[#6b6459]">
            Main Stat · {artifact.mainLabel}
          </span>
          <span className="font-mono text-lg font-extrabold text-[#f3ece0] tabular-nums light:text-[#2d3345]">
            +{artifact.formattedMainValue}
          </span>
        </div>

        {/* Substat Roll Quality Breakdown */}
        <div className="rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/75 p-4 light:border-[#a6844a]/22 light:bg-[#f3eee4]">
          <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold tracking-wider text-[#a8a095] uppercase light:text-[#6b6459]">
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
                      ? 'border-[#d3bc8e]/40 bg-[#d3bc8e]/[0.1] light:border-[#b69049]/45 light:bg-[#efe4cc]/70'
                      : 'border-[#d3bc8e]/12 bg-[#121726]/65 light:border-[#a6844a]/18 light:bg-[#fbf8f2]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-semibold ${
                          isHighlighted ? 'text-[#f3e6cc] light:text-[#6e4c14]' : 'text-[#ded5c4] light:text-[#2d3345]'
                        }`}
                      >
                        {sub.label}
                      </span>
                      {sub.rollCount > 0 && (
                        <span className="rounded bg-[#d3bc8e]/12 px-1.5 py-0 font-mono text-[10px] text-[#cbc3b4] light:bg-[#ebe4d5] light:text-[#5c5549]">
                          {sub.rollCount} roll{sub.rollCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      {sub.rvPercent > 0 && (
                        <span className="text-[11px] text-emerald-300 light:text-emerald-800">
                          {sub.rvPercent}% RV
                        </span>
                      )}
                      <span className="font-bold text-[#f3ece0] light:text-[#2d3345]">
                        +{sub.formattedValue}
                      </span>
                    </div>
                  </div>
                  {sub.rolls.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {sub.rolls.map((r, rIdx) => (
                        <span
                          key={`${r.id}-${rIdx}`}
                          className="inline-flex items-center gap-1 rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-[#ded5c4] light:bg-[#ebe4d5] light:text-[#3d362c]"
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
              <div className="rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/75 p-4 text-xs leading-relaxed italic text-[#a8a095] light:border-[#a6844a]/22 light:bg-[#f3eee4] light:text-[#5c5549]">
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
    <div className="rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/75 p-4 light:border-[#a6844a]/22 light:bg-[#f3eee4]">
      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#a8a095] uppercase light:text-[#6b6459]">
        <Sparkles className="h-3.5 w-3.5 text-emerald-400 light:text-emerald-700" />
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
                  ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-100 light:border-emerald-400/50 light:bg-emerald-50 light:text-emerald-900'
                  : 'border-[#d3bc8e]/12 bg-[#121726]/55 text-[#a8a095] light:border-[#a6844a]/18 light:bg-[#fbf8f2] light:text-[#5c5549]'
              }`}
            >
              <div className="mb-0.5 flex items-center gap-1.5 font-bold">
                {isActive && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 light:text-emerald-700" />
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
      <div className="flex items-start justify-between gap-3 border-b border-[#d3bc8e]/14 px-5 py-4 light:border-[#a6844a]/22">
        <div className="flex items-center gap-3.5">
          <div className="relative h-12 w-12 shrink-0 rounded-xl border border-emerald-400/35 bg-[#0b0e18] p-1 light:border-emerald-400/50 light:bg-emerald-50/40">
            <EnkaImage
              icon={icon}
              alt={setBonus.name}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 light:border-emerald-400/50 light:bg-emerald-50 light:text-emerald-800">
                {setBonus.activePieces}pc Active ({setBonus.count} Equipped)
              </span>
            </div>
            <h3 className="mt-1 truncate text-base font-bold text-[#f3ece0] sm:text-lg light:text-[#2d3345]">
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
          <p className="text-xs text-[#a8a095] light:text-[#6b6459]">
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

  const rarityClasses = getRarityFrameClass(weapon.rarity);

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-[#d3bc8e]/14 px-5 py-4 light:border-[#a6844a]/22">
        <div className="flex items-center gap-3.5">
          <div className={`relative h-14 w-14 shrink-0 rounded-xl border p-1.5 ${rarityClasses.frame}`}>
            <EnkaImage
              icon={weapon.icon}
              alt={weapon.name}
              className="h-full w-full object-contain"
            />
            <span className={`absolute -right-1.5 -bottom-1.5 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${rarityClasses.badge}`}>
              R{weapon.refinement}
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {weaponDetail?.type && (
                <span className="rounded bg-[#d99b43]/18 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#f3ca7a] uppercase light:bg-[#f3d59b]/60 light:text-[#8c540b]">
                  {weaponDetail.type}
                </span>
              )}
              <span className="text-[11px] font-semibold text-[#a8a095] light:text-[#6b6459]">
                Lv. {weapon.level}/{weapon.maxLevel} · {'★'.repeat(weapon.rarity)}
              </span>
            </div>
            <h3 className="mt-0.5 truncate text-base font-bold text-[#f3ece0] sm:text-lg light:text-[#2d3345]">
              {weapon.name}
            </h3>
          </div>
        </div>
        <CloseButton onClose={onClose} />
      </div>

      <div className="sleek-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/75 px-4 py-3 light:border-[#a6844a]/22 light:bg-[#f3eee4]">
            <div className="text-[10px] font-semibold tracking-wider text-[#a8a095] uppercase light:text-[#6b6459]">
              Base ATK
            </div>
            <div className="mt-0.5 font-mono text-lg font-extrabold text-[#f3ece0] tabular-nums light:text-[#2d3345]">
              {Math.round(weapon.baseAtk)}
            </div>
          </div>
          {weapon.substatLabel && weapon.formattedSubstatValue && (
            <div className="rounded-xl border border-[#58d5f7]/30 bg-[#58d5f7]/10 px-4 py-3 light:border-[#1889ad]/35 light:bg-[#e4f5fb]">
              <div className="text-[10px] font-semibold tracking-wider text-[#8ee7ff] uppercase light:text-[#0c5d78]">
                {weapon.substatLabel}
              </div>
              <div className="mt-0.5 font-mono text-lg font-extrabold text-[#f3ece0] tabular-nums light:text-[#2d3345]">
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
                      className="rounded-xl border border-[#d3bc8e]/25 bg-[#d3bc8e]/[0.07] p-4 light:border-[#b69049]/35 light:bg-[#f5ebd8]/75"
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#e8d5ad] light:text-[#785414]">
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
                                    ? 'bg-[#e6d5b2] text-[#231d12] light:bg-[#b98c3b] light:text-[#fffaf0]'
                                    : 'bg-[#d3bc8e]/10 text-[#a8a095] hover:bg-[#d3bc8e]/20 hover:text-[#ece5d8] light:bg-[#fbf8f2] light:text-[#6b6459] light:hover:text-[#2d3345]'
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
                        <p className="whitespace-pre-line text-xs leading-relaxed text-[#ded5c4] light:text-[#3d362c]">
                          {passiveText}
                        </p>
                      ) : (
                        <p className="text-xs text-[#a8a095] light:text-[#6b6459]">
                          Passive details unavailable.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#a8a095] light:text-[#6b6459]">
                Weapon passive details are not available from the data source for this weapon yet.
              </p>
            )}

            {weaponDetail?.description && (
              <div className="rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/75 p-4 text-xs leading-relaxed italic text-[#a8a095] light:border-[#a6844a]/22 light:bg-[#f3eee4] light:text-[#5c5549]">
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
  <div className="flex items-center gap-2 rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/75 p-4 text-xs text-[#a8a095] light:border-[#a6844a]/22 light:bg-[#f3eee4] light:text-[#5c5549]">
    <Loader2 className="h-4 w-4 animate-spin text-[#e8d5ad] light:text-[#9a7128]" />
    {label}
  </div>
);

const CloseButton: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <button
    type="button"
    onClick={onClose}
    className="shrink-0 cursor-pointer rounded-xl border border-[#d3bc8e]/18 bg-[#d3bc8e]/8 p-1.5 text-[#a8a095] transition hover:bg-[#d3bc8e]/16 hover:text-[#f3ece0] light:border-[#a6844a]/25 light:bg-[#f3eee4] light:text-[#6b6459] light:hover:bg-[#e8e0cf] light:hover:text-[#2d3345]"
    aria-label="Close details"
  >
    <X className="h-4 w-4" />
  </button>
);
