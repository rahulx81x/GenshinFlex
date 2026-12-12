import React, { useMemo } from 'react';
import { CheckCircle2, Crown, Handshake, Puzzle, Sparkles } from 'lucide-react';
import type {
  EnkaPlayerInfo,
  ParsedArtifact,
  ParsedCharacterBuild,
  SplashPosition,
} from '../types/enka';
import {
  detectServerFromUid,
  getCachedCharacterDetails,
} from '../services/enkaApi';
import {
  cleanTalentShortName,
  computeArtifactRvPercent,
  computeBuildRvPercent,
  deriveAvatarFallbackIcon,
  ELEMENT_STYLES,
  getDefaultHighlightedSubstats,
  getPieceCvBadgeClass,
  getRarityFrameClass,
  getTotalCvTier,
} from '../utils/enkaParser';
import { getLandscapeCanvasSize } from '../utils/pngExport';
import { type AppTheme, DEFAULT_SPLASH_POSITION } from '../utils/storage';
import { EnkaImage } from './EnkaImage';
import { ConstellationStrip } from './ConstellationStrip';

export interface LandscapeBuildEntry {
  build: ParsedCharacterBuild;
  highlightedProps?: string[];
  splashPosition?: SplashPosition;
}

function getSplashImageStyle(pos?: SplashPosition): React.CSSProperties {
  const resolved = pos ?? DEFAULT_SPLASH_POSITION;
  return {
    transform: `translate(${resolved.x}%, ${resolved.y}%) scale(${resolved.scale})`,
    transformOrigin: 'center center',
  };
}

interface LandscapePngSheetProps {
  entries: LandscapeBuildEntry[];
  uid: string;
  playerInfo?: EnkaPlayerInfo;
  showPlayerInfo?: boolean;
  hideUid?: boolean;
  eagerImages?: boolean;
  theme?: AppTheme;
}

const TALENT_LABELS = ['Normal', 'Skill', 'Burst'] as const;

export const LandscapePngSheet = React.forwardRef<HTMLDivElement, LandscapePngSheetProps>(
  (
    {
      entries,
      uid,
      playerInfo,
      showPlayerInfo = true,
      hideUid = false,
      eagerImages = true,
      theme = 'dark',
    },
    ref
  ) => {
    const clampedEntries = entries.slice(0, 4);
    const count = clampedEntries.length;
    const { width, height } = getLandscapeCanvasSize(count);
    const server = detectServerFromUid(uid);

    const firstGlow = clampedEntries[0]
      ? ELEMENT_STYLES[clampedEntries[0].build.element].glow
      : ELEMENT_STYLES.Unknown.glow;
    const lastGlow = clampedEntries[count - 1]
      ? ELEMENT_STYLES[clampedEntries[count - 1].build.element].glow
      : firstGlow;

    return (
      <div
        ref={ref}
        style={{
          width: `${width}px`,
          height: `${height}px`,
          WebkitTextSizeAdjust: '100%',
          textSizeAdjust: '100%',
        }}
        className={`${theme === 'light' ? 'light' : ''
          } relative flex flex-col overflow-hidden bg-[#0b0e18] text-[#f3ece0] select-none light:bg-[#f3eee4] light:text-[#2d3345]`}
      >
        {/* Outer PNG Frame Border */}
        <div className="pointer-events-none absolute inset-0 z-50 border-[3px] border-[#d3bc8e]/28 ring-1 ring-inset ring-[#d3bc8e]/14 light:border-[#a6844a]/40 light:ring-[#a6844a]/22" />
        {/* Subtle Blurred Character Backdrop (10-20% blur for Single-Build Showcase) */}
        {count === 1 && clampedEntries[0] && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <EnkaImage
              icon={clampedEntries[0].build.splashIcon}
              fallbackIcon={deriveAvatarFallbackIcon(clampedEntries[0].build.sideIcon)}
              alt=""
              eager={eagerImages}
              className="h-full w-full scale-110 object-cover object-center opacity-45 saturate-125 blur-[6px] light:opacity-30"
            />
            <div className="absolute inset-0 bg-[#0b0e18]/60 light:bg-[#f6f1e7]/70" />
          </div>
        )}

        {/* Ambient Element Glows (clipped inside inset-0 so decorative gradients never expand scrollWidth/scrollHeight) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute -top-28 -left-28 h-[560px] w-[560px] rounded-full opacity-75 light:opacity-50"
            style={{ background: firstGlow }}
          />
          <div
            className="absolute -right-28 -bottom-28 h-[560px] w-[560px] rounded-full opacity-60 light:opacity-40"
            style={{ background: lastGlow }}
          />
        </div>

        {/* Top Landscape Header Bar */}
        <header className="relative z-10 flex h-[48px] shrink-0 items-center justify-between border-b border-[#d3bc8e]/16 bg-[#0e1320]/90 px-5 light:border-[#a6844a]/24 light:bg-[#fbf8f2]/95">
          <div className="flex items-center gap-3.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#e6d5b2]/25 to-[#caa96c]/20 ring-1 ring-[#d3bc8e]/30 light:from-[#b98c3b]/18 light:to-[#9a7128]/15 light:ring-[#a6844a]/35">
                <Sparkles className="h-3.5 w-3.5 text-[#e8d5ad] light:text-[#9a7128]" />
              </div>
              <span className="text-sm font-extrabold tracking-tight text-[#f3ece0] light:text-[#2d3345]">
                Inteyvat
              </span>
            </div>

            {showPlayerInfo && (
              <>
                <span className="h-4 w-px bg-[#d3bc8e]/20 light:bg-[#a6844a]/28" />
                <div className="flex items-center gap-2.5 text-xs whitespace-nowrap">
                  <span className="font-bold text-[#f3ece0] light:text-[#2d3345]">
                    {playerInfo?.nickname ?? (hideUid ? 'Traveler' : `Traveler ${uid}`)}
                  </span>
                  {!hideUid && (
                    <span className="whitespace-nowrap rounded-md border border-[#d3bc8e]/18 bg-[#d3bc8e]/8 px-2 py-0.5 font-mono text-[11px] text-[#ded5c4] light:border-[#a6844a]/25 light:bg-[#f3eee4] light:text-[#4c453a]">
                      UID {uid}
                    </span>
                  )}
                  {server && (
                    <span
                      className={`whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold ${server.colorClass}`}
                    >
                      {server.label}
                    </span>
                  )}
                  {playerInfo?.level && (
                    <span className="whitespace-nowrap rounded-md border border-[#d3bc8e]/16 bg-[#d3bc8e]/6 px-2 py-0.5 text-[11px] text-[#ded5c4] tabular-nums light:border-[#a6844a]/22 light:bg-[#f3eee4] light:text-[#5c5549]">
                      AR <strong className="text-[#f3ece0] light:text-[#2d3345]">{playerInfo.level}</strong>
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <span className="whitespace-nowrap rounded-full border border-[#d3bc8e]/32 bg-[#d3bc8e]/12 px-3 py-0.5 text-[11px] font-semibold text-[#f3e6cc] light:border-[#a6844a]/35 light:bg-[#efe4cc] light:text-[#6e4c14]">
              {count === 1 ? 'Single Build Card' : `${count}-Character Showcase`}
            </span>
            <span className="whitespace-nowrap text-[11px] font-medium text-[#9c9487] light:text-[#7a7264]">
              Data via Enka.Network
            </span>
          </div>
        </header>

        {/* Main Landscape Canvas Content */}
        <div className="relative z-10 min-h-0 flex-1 p-4">
          {count === 1 && clampedEntries[0] && (
            <SingleBuildLandscapePanel
              entry={clampedEntries[0]}
              eagerImages={eagerImages}
            />
          )}

          {count === 2 && (
            <div className="grid h-full grid-cols-2 gap-4">
              {clampedEntries.map((entry) => (
                <DualBuildLandscapePanel
                  key={entry.build.avatarId}
                  entry={entry}
                  eagerImages={eagerImages}
                />
              ))}
            </div>
          )}

          {count === 3 && (
            <div className="grid h-full grid-cols-3 gap-3.5">
              {clampedEntries.map((entry) => (
                <ColumnBuildLandscapePanel
                  key={entry.build.avatarId}
                  entry={entry}
                  isThreeCol
                  eagerImages={eagerImages}
                />
              ))}
            </div>
          )}

          {count >= 4 && (
            <div className="grid h-full grid-cols-2 grid-rows-2 gap-3.5">
              {clampedEntries.map((entry) => (
                <QuadBuildLandscapePanel
                  key={entry.build.avatarId}
                  entry={entry}
                  eagerImages={eagerImages}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
);

LandscapePngSheet.displayName = 'LandscapePngSheet';

function useResolvedBuildMetrics(entry: LandscapeBuildEntry) {
  const { build, highlightedProps } = entry;
  const highlightedSet = useMemo(
    () => new Set(highlightedProps ?? getDefaultHighlightedSubstats(build)),
    [build, highlightedProps]
  );
  const totalRv = useMemo(
    () => computeBuildRvPercent(build.artifacts, highlightedSet),
    [build.artifacts, highlightedSet]
  );
  const elStyle = ELEMENT_STYLES[build.element];
  const cvTier = getTotalCvTier(build.totalCritValue);
  const charDetails = getCachedCharacterDetails(build.avatarId, build.element);
  return { build, highlightedSet, totalRv, elStyle, cvTier, charDetails };
}

/* ============================================================================
 * 1-CHARACTER LANDSCAPE PANEL (1120 x 760 canvas, ~3:2 / 4:3 ratio)
 * ========================================================================== */
const SingleBuildLandscapePanel: React.FC<{
  entry: LandscapeBuildEntry;
  eagerImages: boolean;
}> = ({ entry, eagerImages }) => {
  const { build, highlightedSet, totalRv, elStyle, cvTier, charDetails } =
    useResolvedBuildMetrics(entry);

  return (
    <div className="grid h-full grid-cols-[minmax(0,30fr)_minmax(0,30fr)_minmax(0,44fr)] gap-3">
      {/* LEFT: Full-Bleed Splash Art Fading Behind Character Meta & Talents */}
      <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[#d3bc8e]/16 bg-[#0b0e18] p-3.5 light:border-[#a6844a]/25 light:bg-[#f3eee4]">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: elStyle.glow }}
        />

        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <EnkaImage
            icon={build.splashIcon}
            fallbackIcon={deriveAvatarFallbackIcon(build.sideIcon)}
            alt={build.name}
            eager={eagerImages}
            style={getSplashImageStyle(entry.splashPosition)}
            className="h-full w-full object-cover object-center drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)] light:drop-shadow-[0_10px_20px_rgba(68,52,24,0.2)]"
          />
        </div>

        {/* Gradient Fades Behind Top Meta & Bottom Talents */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-36 bg-gradient-to-b from-[#0b0e18]/90 via-[#0b0e18]/45 to-transparent light:from-[#f6f1e7]/95 light:via-[#f6f1e7]/60" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-52 bg-gradient-to-t from-[#0b0e18]/95 via-[#0b0e18]/72 to-transparent light:from-[#f6f1e7]/95 light:via-[#f6f1e7]/80" />
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-2/3 bg-gradient-to-r from-[#0b0e18]/35 via-transparent to-transparent light:from-[#f6f1e7]/40" />

        <div className="relative z-20 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${elStyle.badge}`}
              >
                {build.element}
              </span>
              <span className="rounded-md border border-[#d3bc8e]/22 bg-[#0b0e18]/75 px-2 py-0.5 text-[11px] font-bold text-[#f3ece0] tabular-nums light:border-[#a6844a]/30 light:bg-[#fbf8f2]/90 light:text-[#2d3345]">
                C{build.constellation}
              </span>
              {build.source === 'archive' && (
                <span className="rounded-md border border-[#a27bd6]/40 bg-[#a27bd6]/20 px-2 py-0.5 text-[10px] font-semibold text-[#dfcaf9] light:border-[#8e63c7]/40 light:bg-[#efe6fa] light:text-[#5b3191]">
                  Archived
                </span>
              )}
            </div>
            <h2 className="mt-2 text-2xl font-extrabold leading-tight text-[#f8f3e8] light:text-[#2d3345]">
              {build.name}
            </h2>
            <p className="text-xs font-medium text-[#ded5c4] tabular-nums light:text-[#5c5549]">
              Lv. {build.level} / {build.maxLevel}
            </p>
          </div>

          <div className="pointer-events-auto flex shrink-0 flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5 rounded-lg border border-[#d3bc8e]/22 bg-[#0b0e18]/75 px-2.5 py-1 text-xs font-semibold text-[#f3e6cc] tabular-nums light:border-[#a6844a]/30 light:bg-[#fbf8f2]/90 light:text-[#785414]">
              <Handshake className="h-3.5 w-3.5 text-[#e8d5ad] light:text-[#9a7128]" />
              {build.friendship}
            </div>
            <ConstellationStrip
              constellations={build.constellations}
              eagerImages={eagerImages}
              size="md"
            />
          </div>
        </div>

        {/* Bottom Artifact Values (CV/RV + Set Bonuses) */}
        <div className="relative z-20 space-y-2">
          <CvRvPair
            totalCritValue={build.totalCritValue}
            cvTier={cvTier}
            totalRv={totalRv}
            compact
          />
          <SetBonusesCard build={build} compact />
        </div>
      </div>

      {/* CENTER: Weapon, Final Attributes & Combat Talents */}
      <div className="flex h-full min-h-0 flex-col gap-2">
        {build.weapon && <WeaponCard build={build} eagerImages={eagerImages} compact />}

        {/* Final Attributes */}
        <div className="flex min-h-0 flex-1 flex-col justify-between rounded-xl border border-[#d3bc8e]/16 bg-[#111624]/80 p-3 backdrop-blur-xl light:border-[#a6844a]/25 light:bg-[#fbf8f2]/88">
          <h3 className="mb-1 text-[10px] font-semibold tracking-wider text-[#a8a095] uppercase light:text-[#6b6459]">
            Final Attributes
          </h3>
          <div className="flex flex-1 flex-col justify-between divide-y divide-[#d3bc8e]/10 light:divide-[#a6844a]/16">
            <StatListRow label="Max HP" value={Math.round(build.stats.maxHp).toLocaleString('en-US')} />
            <StatListRow label="ATK" value={Math.round(build.stats.atk).toLocaleString('en-US')} />
            <StatListRow label="DEF" value={Math.round(build.stats.def).toLocaleString('en-US')} />
            <StatListRow label="Elemental Mastery" value={Math.round(build.stats.em).toLocaleString('en-US')} />
            <StatListRow label="CRIT Rate" value={`${build.stats.critRate.toFixed(1)}%`} accent="text-[#8ee7ff] light:text-[#0c5d78]" />
            <StatListRow label="CRIT DMG" value={`${build.stats.critDmg.toFixed(1)}%`} accent="text-[#8ee7ff] light:text-[#0c5d78]" />
            <StatListRow label="Energy Recharge" value={`${build.stats.er.toFixed(1)}%`} />
            <StatListRow
              label={build.stats.dmgBonusLabel}
              value={`${build.stats.dmgBonusValue.toFixed(1)}%`}
              accent={build.stats.dmgBonusValue > 0.05 ? elStyle.text : undefined}
            />
            {build.stats.healingBonus > 0.1 && (
              <StatListRow
                label="Healing Bonus"
                value={`${build.stats.healingBonus.toFixed(1)}%`}
              />
            )}
          </div>
        </div>

        {/* Combat Talents */}
        <div className="flex flex-col justify-center rounded-xl border border-[#d3bc8e]/16 bg-[#111624]/80 p-3 backdrop-blur-xl light:border-[#a6844a]/25 light:bg-[#fbf8f2]/88">
          <div className="mb-1.5 text-[10px] font-semibold tracking-wider text-[#a8a095] uppercase light:text-[#6b6459]">
            Combat Talents
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {build.talents.map((talent, idx) => (
              <TalentPill
                key={talent.id}
                talent={talent}
                label={cleanTalentShortName(
                  charDetails?.talents[idx]?.name ?? talent.name,
                  TALENT_LABELS[idx] ?? `T${idx + 1}`
                )}
                talentType={TALENT_LABELS[idx] ?? `T${idx + 1}`}
                fallbackIcon={charDetails?.talents[idx]?.icon}
                eagerImages={eagerImages}
              />
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT: 5 Artifacts */}
      <div className="flex h-full min-h-0 flex-col gap-2">
        {build.artifacts.length === 0 ? (
          <EmptyArtifactsBox />
        ) : (
          build.artifacts.map((art) => (
            <ArtifactRowCard
              key={`${art.slot}-${art.itemId}`}
              artifact={art}
              highlightedSet={highlightedSet}
              eagerImages={eagerImages}
              density="spacious"
              fillHeight
            />
          ))
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 2-CHARACTER LANDSCAPE PANEL (1320 x 960 canvas -> 2 vertical cards)
 * ========================================================================== */
const DualBuildLandscapePanel: React.FC<{
  entry: LandscapeBuildEntry;
  eagerImages: boolean;
}> = ({ entry, eagerImages }) => {
  const { build, highlightedSet, totalRv, elStyle, cvTier, charDetails } =
    useResolvedBuildMetrics(entry);

  return (
    <div className="relative flex h-full flex-col gap-2 overflow-hidden rounded-2xl border border-[#d3bc8e]/16 bg-[#0b0e18] p-3 light:border-[#a6844a]/25 light:bg-[#f3eee4]">
      {/* Per-Character Blurred Splash Background (10-20% blur) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <EnkaImage
          icon={build.splashIcon}
          fallbackIcon={deriveAvatarFallbackIcon(build.sideIcon)}
          alt=""
          eager={eagerImages}
          className="h-full w-full scale-110 object-cover object-center opacity-40 saturate-125 blur-[6px] light:opacity-28"
        />
        <div className="absolute inset-0 bg-[#0b0e18]/62 light:bg-[#f6f1e7]/70" />
      </div>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-20 -left-20 h-72 w-72 rounded-full opacity-45 light:opacity-30"
          style={{ background: elStyle.glow }}
        />
      </div>

      {/* Top Section: Splash Hero (left) + Weapon, Sets, Stats & Talents (right) */}
      <div className="relative z-10 grid shrink-0 grid-cols-12 gap-2.5">
        <div className="relative col-span-5 flex min-h-0 flex-col justify-between overflow-hidden rounded-xl border border-[#d3bc8e]/16 bg-[#0b0e18] p-2.5 light:border-[#a6844a]/25 light:bg-[#f3eee4]">
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: elStyle.glow }}
          />
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <EnkaImage
              icon={build.splashIcon}
              fallbackIcon={deriveAvatarFallbackIcon(build.sideIcon)}
              alt={build.name}
              eager={eagerImages}
              style={getSplashImageStyle(entry.splashPosition)}
              className="h-full w-full object-cover object-center drop-shadow-[0_10px_24px_rgba(0,0,0,0.85)] light:drop-shadow-[0_8px_16px_rgba(68,52,24,0.2)]"
            />
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-[#0b0e18]/90 via-[#0b0e18]/45 to-transparent light:from-[#f6f1e7]/95 light:via-[#f6f1e7]/60" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 bg-gradient-to-t from-[#0b0e18]/95 via-[#0b0e18]/65 to-transparent light:from-[#f6f1e7]/95 light:via-[#f6f1e7]/75" />

          <div className="relative z-20 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`whitespace-nowrap rounded border px-1.5 py-0.5 text-[10px] font-semibold ${elStyle.badge}`}
                >
                  {build.element}
                </span>
                <span className="whitespace-nowrap rounded border border-[#d3bc8e]/22 bg-[#0b0e18]/75 px-1.5 py-0.5 text-[10px] font-bold text-[#f3ece0] tabular-nums light:border-[#a6844a]/30 light:bg-[#fbf8f2]/90 light:text-[#2d3345]">
                  C{build.constellation}
                </span>
                <span className="whitespace-nowrap text-[11px] font-medium text-[#ded5c4] tabular-nums light:text-[#5c5549]">
                  Lv.{build.level}
                </span>
              </div>
              <h3 className="mt-1 truncate text-lg font-extrabold leading-tight text-[#f8f3e8] light:text-[#2d3345]">
                {build.name}
              </h3>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <div className="flex items-center gap-1 rounded-md border border-[#d3bc8e]/22 bg-[#0b0e18]/75 px-2 py-0.5 text-[11px] font-semibold text-[#f3e6cc] tabular-nums light:border-[#a6844a]/30 light:bg-[#fbf8f2]/90 light:text-[#785414]">
                <Handshake className="h-3 w-3 text-[#e8d5ad] light:text-[#9a7128]" />
                {build.friendship}
              </div>
              <ConstellationStrip
                constellations={build.constellations}
                eagerImages={eagerImages}
                size="sm"
              />
            </div>
          </div>

          <div className="relative z-20 mt-3">
            <CvRvPair
              totalCritValue={build.totalCritValue}
              cvTier={cvTier}
              totalRv={totalRv}
              compact
            />
          </div>
        </div>

        <div className="col-span-7 flex min-w-0 flex-col gap-1.5">
          {build.weapon && <WeaponCard build={build} eagerImages={eagerImages} compact />}
          <SetBonusesCard build={build} compact />
          <CompactStatsGrid build={build} elAccent={elStyle.text} dense />
          <div className="grid grid-cols-1 gap-1">
            {build.talents.map((talent, idx) => (
              <TalentPill
                key={talent.id}
                talent={talent}
                label={cleanTalentShortName(
                  charDetails?.talents[idx]?.name ?? talent.name,
                  TALENT_LABELS[idx] ?? `T${idx + 1}`
                )}
                talentType={TALENT_LABELS[idx] ?? `T${idx + 1}`}
                fallbackIcon={charDetails?.talents[idx]?.icon}
                eagerImages={eagerImages}
                compact
              />
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Section: Full-Width 5 Artifacts */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-1.5">
        {build.artifacts.length === 0 ? (
          <EmptyArtifactsBox />
        ) : (
          build.artifacts.map((art) => (
            <ArtifactRowCard
              key={`${art.slot}-${art.itemId}`}
              artifact={art}
              highlightedSet={highlightedSet}
              eagerImages={eagerImages}
              density="medium"
              fillHeight
            />
          ))
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 4-CHARACTER LANDSCAPE 2x2 QUAD PANEL (1660 x 1160 canvas -> 4 quadrants)
 * ========================================================================== */
const QuadBuildLandscapePanel: React.FC<{
  entry: LandscapeBuildEntry;
  eagerImages: boolean;
}> = ({ entry, eagerImages }) => {
  const { build, highlightedSet, totalRv, elStyle, cvTier, charDetails } =
    useResolvedBuildMetrics(entry);

  return (
    <div className="relative grid h-full grid-cols-12 gap-2.5 overflow-hidden rounded-2xl border border-[#d3bc8e]/16 bg-[#0b0e18] p-2.5 light:border-[#a6844a]/25 light:bg-[#f3eee4]">
      {/* Per-Character Blurred Splash Background (10-20% blur) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <EnkaImage
          icon={build.splashIcon}
          fallbackIcon={deriveAvatarFallbackIcon(build.sideIcon)}
          alt=""
          eager={eagerImages}
          className="h-full w-full scale-110 object-cover object-center opacity-40 saturate-125 blur-[6px] light:opacity-28"
        />
        <div className="absolute inset-0 bg-[#0b0e18]/62 light:bg-[#f6f1e7]/70" />
      </div>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-20 -left-20 h-64 w-64 rounded-full opacity-45 light:opacity-30"
          style={{ background: elStyle.glow }}
        />
      </div>

      {/* Left Subcolumn: Full-Bleed Splash Hero + CV/RV + Sets + Weapon + Compact Talents */}
      <div className="relative z-10 col-span-5 flex h-full min-h-0 flex-col gap-1.5">
        <div className="relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-xl border border-[#d3bc8e]/16 bg-[#0b0e18] p-2.5 light:border-[#a6844a]/25 light:bg-[#f3eee4]">
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: elStyle.glow }}
          />
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <EnkaImage
              icon={build.splashIcon}
              fallbackIcon={deriveAvatarFallbackIcon(build.sideIcon)}
              alt={build.name}
              eager={eagerImages}
              style={getSplashImageStyle(entry.splashPosition)}
              className="h-full w-full object-cover object-center drop-shadow-[0_10px_24px_rgba(0,0,0,0.85)] light:drop-shadow-[0_8px_16px_rgba(68,52,24,0.2)]"
            />
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-24 bg-gradient-to-b from-[#0b0e18]/90 via-[#0b0e18]/45 to-transparent light:from-[#f6f1e7]/95 light:via-[#f6f1e7]/60" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 bg-gradient-to-t from-[#0b0e18]/95 via-[#0b0e18]/70 to-transparent light:from-[#f6f1e7]/95 light:via-[#f6f1e7]/80" />

          <div className="relative z-20 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1">
                <h3 className="truncate text-base font-extrabold leading-tight text-[#f8f3e8] light:text-[#2d3345]">
                  {build.name}
                </h3>
                <span
                  className={`shrink-0 whitespace-nowrap rounded border px-1.5 py-0.5 text-[9px] font-bold ${elStyle.badge}`}
                >
                  {build.element}
                </span>
                <span className="shrink-0 whitespace-nowrap rounded border border-[#d3bc8e]/22 bg-[#0b0e18]/85 px-1.5 py-0.5 text-[9px] font-bold text-[#f3ece0] tabular-nums light:border-[#a6844a]/30 light:bg-[#fbf8f2]/92 light:text-[#2d3345]">
                  C{build.constellation}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-[#ded5c4] tabular-nums light:text-[#5c5549]">
                Lv.{build.level} / {build.maxLevel}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <div className="flex items-center gap-1 rounded-md border border-[#d3bc8e]/22 bg-[#0b0e18]/75 px-1.5 py-0.5 text-[10px] font-semibold text-[#f3e6cc] tabular-nums light:border-[#a6844a]/30 light:bg-[#fbf8f2]/90 light:text-[#785414]">
                <Handshake className="h-2.5 w-2.5 text-[#e8d5ad] light:text-[#9a7128]" />
                {build.friendship}
              </div>
              <ConstellationStrip
                constellations={build.constellations}
                eagerImages={eagerImages}
                size="xs"
              />
            </div>
          </div>

          <div className="relative z-20 space-y-1">
            <CvRvPair
              totalCritValue={build.totalCritValue}
              cvTier={cvTier}
              totalRv={totalRv}
              compact
            />
            <div className="flex min-h-[24px] items-center gap-1 overflow-hidden">
              {build.setBonuses.length === 0 ? (
                <span className="rounded-lg border border-[#d3bc8e]/14 bg-[#0b0e18]/75 px-2 py-0.5 text-[10px] text-[#9c9487] light:border-[#a6844a]/22 light:bg-[#fbf8f2]/85 light:text-[#6b6459]">
                  No active set bonus
                </span>
              ) : (
                build.setBonuses.map((bonus) => (
                  <span
                    key={bonus.name}
                    className="flex min-w-0 flex-1 items-center justify-between gap-1 rounded-lg border border-emerald-500/35 bg-emerald-950/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 backdrop-blur-md light:border-emerald-400/50 light:bg-emerald-50/90 light:text-emerald-800"
                  >
                    <span className="truncate">{bonus.name}</span>
                    <span className="shrink-0 whitespace-nowrap font-mono text-[9.5px] text-emerald-200 light:text-emerald-800">
                      {bonus.activePieces}pc
                    </span>
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        {build.weapon && <WeaponCard build={build} eagerImages={eagerImages} compact />}

        {/* Compact 3 Generic Talents Row */}
        <div className="grid grid-cols-3 gap-1">
          {build.talents.map((talent, idx) => (
            <div
              key={talent.id}
              className="flex items-center gap-1 rounded-lg border border-[#d3bc8e]/14 bg-[#0b0e18]/75 px-1.5 py-1 backdrop-blur-2xl light:border-[#a6844a]/22 light:bg-[#fbf8f2]/88"
            >
              <div
                className={`relative h-5 w-5 shrink-0 rounded-full border p-0.5 ${
                  talent.isCrowned
                    ? 'border-[#e2ad54]/80 bg-gradient-to-br from-[#d99b43]/35 via-[#e2ad54]/15 to-[#121726] shadow-[0_0_10px_rgba(226,173,84,0.5)] ring-1 ring-[#e2ad54]/40 light:border-[#c9872b] light:to-[#2d3345]'
                    : talent.extraLevel > 0
                      ? 'border-[#58d5f7]/70 bg-[#10182b] shadow-[0_0_10px_rgba(88,213,247,0.42)] ring-1 ring-[#58d5f7]/35 light:border-[#1889ad] light:bg-[#1b2840]'
                      : 'border-[#d3bc8e]/20 bg-[#1a2033] light:border-[#a6844a]/30 light:bg-[#2d3345]'
                }`}
              >
                <EnkaImage
                  icon={talent.icon || charDetails?.talents[idx]?.icon || ''}
                  alt={TALENT_LABELS[idx] ?? 'Talent'}
                  eager={eagerImages}
                  className="h-full w-full rounded-full object-contain"
                  fallbackText={TALENT_LABELS[idx]?.slice(0, 1)}
                  fallbackClassName="rounded-full bg-transparent text-[9px] font-bold text-[#f3ece0]"
                />
                {talent.isCrowned && (
                  <Crown className="absolute -top-1 -right-1 h-2.5 w-2.5 fill-[#f3ca7a] text-[#e2ad54]" />
                )}
              </div>
              <span className="truncate text-[9px] font-medium text-[#a8a095] light:text-[#6b6459]">
                {TALENT_LABELS[idx] ?? `T${idx + 1}`}
              </span>
              <span
                className={`ml-auto shrink-0 whitespace-nowrap font-mono text-xs font-bold tabular-nums ${
                  talent.extraLevel > 0 ? 'text-[#8ee7ff] light:text-[#0c5d78]' : 'text-[#f3ece0] light:text-[#2d3345]'
                }`}
              >
                {talent.totalLevel}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Right Subcolumn: Compact Stats Grid + 5 Artifacts */}
      <div className="relative z-10 col-span-7 flex h-full min-h-0 flex-col gap-1.5">
        <CompactStatsGrid build={build} elAccent={elStyle.text} dense />

        <div className="flex min-h-0 flex-1 flex-col gap-1">
          {build.artifacts.length === 0 ? (
            <EmptyArtifactsBox />
          ) : (
            build.artifacts.map((art) => (
              <ArtifactRowCard
                key={`${art.slot}-${art.itemId}`}
                artifact={art}
                highlightedSet={highlightedSet}
                eagerImages={eagerImages}
                density="compact"
                fillHeight
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3- OR 4-CHARACTER LANDSCAPE COLUMN (1920 x 1080 canvas)
 * ========================================================================== */
const ColumnBuildLandscapePanel: React.FC<{
  entry: LandscapeBuildEntry;
  isThreeCol: boolean;
  eagerImages: boolean;
}> = ({ entry, isThreeCol, eagerImages }) => {
  const { build, highlightedSet, totalRv, elStyle, cvTier, charDetails } =
    useResolvedBuildMetrics(entry);

  return (
    <div className="relative flex h-full flex-col gap-2 overflow-hidden rounded-2xl border border-[#d3bc8e]/16 bg-[#0b0e18] p-3 light:border-[#a6844a]/25 light:bg-[#f3eee4]">
      {/* Per-Character Blurred Splash Background (10-20% blur) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <EnkaImage
          icon={build.splashIcon}
          fallbackIcon={deriveAvatarFallbackIcon(build.sideIcon)}
          alt=""
          eager={eagerImages}
          className="h-full w-full scale-110 object-cover object-center opacity-40 saturate-125 blur-[6px] light:opacity-28"
        />
        <div className="absolute inset-0 bg-[#0b0e18]/62 light:bg-[#f6f1e7]/70" />
      </div>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-16 -left-16 h-56 w-56 rounded-full opacity-45 light:opacity-30"
          style={{ background: elStyle.glow }}
        />
      </div>

      {/* Top Hero Row: Portrait + Name/Talents/Weapon */}
      <div className="relative z-10 flex gap-2.5">
        <div
          className={`relative shrink-0 overflow-hidden rounded-xl border border-[#d3bc8e]/16 bg-[#0b0e18]/85 light:border-[#a6844a]/25 light:bg-[#f3eee4] ${isThreeCol ? 'h-[152px] w-[144px]' : 'h-[142px] w-[122px]'
            }`}
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: elStyle.glow }}
          />
          <EnkaImage
            icon={build.splashIcon}
            fallbackIcon={deriveAvatarFallbackIcon(build.sideIcon)}
            alt={build.name}
            eager={eagerImages}
            style={getSplashImageStyle(entry.splashPosition)}
            className="relative z-10 h-full w-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-10 bg-gradient-to-t from-[#0b0e18] to-transparent light:from-[#f6f1e7]/92" />
          <div className="absolute inset-x-1.5 bottom-1.5 z-30 flex items-center justify-between text-[10px] font-semibold">
            <span className="rounded bg-[#0b0e18]/85 px-1.5 py-0.5 text-[#ece5d8] tabular-nums light:bg-[#fbf8f2]/92 light:text-[#2d3345]">
              Lv.{build.level}
            </span>
            <span className="flex items-center gap-1 rounded bg-[#0b0e18]/85 px-1.5 py-0.5 text-[#f3e6cc] tabular-nums light:bg-[#fbf8f2]/92 light:text-[#785414]">
              <Handshake className="h-2.5 w-2.5 text-[#e8d5ad] light:text-[#9a7128]" />
              {build.friendship}
            </span>
          </div>
        </div>

        {/* Name + Talents + Weapon */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3
              className={`font-extrabold leading-tight text-[#f8f3e8] light:text-[#2d3345] ${isThreeCol ? 'text-lg' : 'text-base'
                }`}
            >
              {build.name}
            </h3>
            <span
              className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-bold ${elStyle.badge}`}
            >
              {build.element}
            </span>
            <span className="shrink-0 rounded border border-[#d3bc8e]/22 bg-[#0b0e18]/85 px-1.5 py-0.5 text-[9px] font-bold text-[#f3ece0] tabular-nums light:border-[#a6844a]/30 light:bg-[#fbf8f2]/92 light:text-[#2d3345]">
              C{build.constellation}
            </span>
            {build.source === 'archive' && (
              <span className="shrink-0 rounded border border-[#a27bd6]/35 bg-[#a27bd6]/18 px-1.5 py-0.5 text-[9px] font-semibold text-[#dfcaf9] light:border-[#8e63c7]/40 light:bg-[#efe6fa] light:text-[#5b3191]">
                Arch
              </span>
            )}
          </div>
          <ConstellationStrip
            constellations={build.constellations}
            eagerImages={eagerImages}
            orientation="horizontal"
            size="xs"
          />

          {/* Compact 3 Talents */}
          <div className="grid grid-cols-3 gap-1">
            {build.talents.map((talent, idx) => (
              <div
                key={talent.id}
                className="flex items-center gap-1 rounded-lg border border-[#d3bc8e]/14 bg-[#0b0e18]/75 px-1.5 py-1 backdrop-blur-2xl light:border-[#a6844a]/22 light:bg-[#fbf8f2]/88"
              >
                <div
                  className={`relative h-5 w-5 shrink-0 rounded-full border p-0.5 ${
                    talent.isCrowned
                      ? 'border-[#e2ad54]/80 bg-gradient-to-br from-[#d99b43]/35 via-[#e2ad54]/15 to-[#121726] shadow-[0_0_10px_rgba(226,173,84,0.5)] ring-1 ring-[#e2ad54]/40 light:border-[#c9872b] light:to-[#2d3345]'
                      : talent.extraLevel > 0
                        ? 'border-[#58d5f7]/70 bg-[#10182b] shadow-[0_0_10px_rgba(88,213,247,0.42)] ring-1 ring-[#58d5f7]/35 light:border-[#1889ad] light:bg-[#1b2840]'
                        : 'border-[#d3bc8e]/20 bg-[#1a2033] light:border-[#a6844a]/30 light:bg-[#2d3345]'
                  }`}
                >
                  <EnkaImage
                    icon={talent.icon || charDetails?.talents[idx]?.icon || ''}
                    alt={TALENT_LABELS[idx] ?? 'Talent'}
                    eager={eagerImages}
                    className="h-full w-full rounded-full object-contain"
                    fallbackText={TALENT_LABELS[idx]?.slice(0, 1)}
                    fallbackClassName="rounded-full bg-transparent text-[9px] font-bold text-[#f3ece0]"
                  />
                  {talent.isCrowned && (
                    <Crown className="absolute -top-1 -right-1 h-2.5 w-2.5 fill-[#f3ca7a] text-[#e2ad54]" />
                  )}
                </div>
                <span className="truncate text-[9px] font-medium text-[#a8a095] light:text-[#6b6459]">
                  {TALENT_LABELS[idx] ?? `T${idx + 1}`}
                </span>
                <span
                  className={`ml-auto shrink-0 font-mono text-xs font-bold tabular-nums ${
                    talent.extraLevel > 0 ? 'text-[#8ee7ff] light:text-[#0c5d78]' : 'text-[#f3ece0] light:text-[#2d3345]'
                  }`}
                >
                  {talent.totalLevel}
                </span>
              </div>
            ))}
          </div>

          {/* Weapon Mini Card */}
          {build.weapon && (() => {
            const wRarity = getRarityFrameClass(build.weapon.rarity);
            return (
              <div className="flex items-center gap-2 rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/75 p-1.5 backdrop-blur-2xl light:border-[#a6844a]/22 light:bg-[#fbf8f2]/88">
                <div className={`relative h-10 w-10 shrink-0 rounded-lg border p-0.5 ${wRarity.frame}`}>
                  <EnkaImage
                    icon={build.weapon.icon}
                    alt={build.weapon.name}
                    eager={eagerImages}
                    className="h-full w-full object-contain"
                  />
                  <span className={`absolute -right-1 -bottom-1 rounded border px-1 py-0 font-mono text-[9px] font-bold ${wRarity.badge}`}>
                    R{build.weapon.refinement}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-bold text-[#f3ece0] light:text-[#2d3345]">
                    {build.weapon.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-[#a8a095] tabular-nums light:text-[#6b6459]">
                    <span>Lv.{build.weapon.level}</span>
                    <span>·</span>
                    <span>ATK {Math.round(build.weapon.baseAtk)}</span>
                    {build.weapon.substatLabel && build.weapon.formattedSubstatValue && (
                      <>
                        <span>·</span>
                        <span className="truncate text-[#8ee7ff] light:text-[#0c5d78]">
                          {build.weapon.substatLabel} {build.weapon.formattedSubstatValue}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* CV / RV + Set Bonuses */}
      <div className="relative z-10 flex flex-col gap-1.5">
        <div className="grid grid-cols-2 gap-2">
          <div className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 backdrop-blur-2xl ${cvTier.badgeClass}`}>
            <div>
              <div className="text-[9px] font-semibold tracking-wider uppercase opacity-80">
                Artifact CV
              </div>
              <div className="font-mono text-base font-extrabold leading-tight tabular-nums">
                {build.totalCritValue.toFixed(1)}
              </div>
            </div>
            <span className="rounded bg-black/25 px-1.5 py-0.5 text-[9px] font-bold uppercase light:bg-[#fbf8f2]/80">
              {cvTier.label}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1.5 text-emerald-200 backdrop-blur-2xl light:border-emerald-400/50 light:bg-emerald-50/90 light:text-emerald-800">
            <div>
              <div className="text-[9px] font-semibold tracking-wider uppercase opacity-80">
                Selected RV
              </div>
              <div className="font-mono text-base font-extrabold leading-tight tabular-nums">
                {totalRv}%
              </div>
            </div>
            <Sparkles className="h-3.5 w-3.5 text-emerald-300 light:text-emerald-700" />
          </div>
        </div>

        {/* Set Bonuses Inline */}
        <div className="flex min-h-[26px] items-center gap-1.5 overflow-hidden">
          {build.setBonuses.length === 0 ? (
            <span className="rounded-lg border border-[#d3bc8e]/14 bg-[#d3bc8e]/[0.04] px-2 py-1 text-[10px] text-[#9c9487] light:border-[#a6844a]/22 light:bg-[#fbf8f2]">
              No active 2pc/4pc set bonus
            </span>
          ) : (
            build.setBonuses.map((bonus) => (
              <span
                key={bonus.name}
                className="flex min-w-0 flex-1 items-center justify-between gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-300 light:border-emerald-400/50 light:bg-emerald-50/90 light:text-emerald-800"
              >
                <span className="truncate">{bonus.name}</span>
                <span className="shrink-0 font-mono text-[10px] text-emerald-200 light:text-emerald-800">
                  {bonus.activePieces}pc
                </span>
              </span>
            ))
          )}
        </div>
      </div>

      {/* Compact Stats Grid */}
      <div className="relative z-10">
        <CompactStatsGrid build={build} elAccent={elStyle.text} dense />
      </div>

      {/* 5 Artifacts */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-1.5">
        {build.artifacts.length === 0 ? (
          <EmptyArtifactsBox />
        ) : (
          build.artifacts.map((art) => (
            <ArtifactRowCard
              key={`${art.slot}-${art.itemId}`}
              artifact={art}
              highlightedSet={highlightedSet}
              eagerImages={eagerImages}
              density="compact"
              fillHeight
            />
          ))
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * SHARED SUBCOMPONENTS
 * ========================================================================== */

const TalentPill: React.FC<{
  talent: ParsedCharacterBuild['talents'][number];
  label?: string;
  talentType: string;
  fallbackIcon?: string;
  eagerImages: boolean;
  compact?: boolean;
}> = ({ talent, label, talentType, fallbackIcon, eagerImages, compact = false }) => {
  const displayAlt = label ?? talentType;
  return (
    <div
      className={`flex items-center rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/80 backdrop-blur-2xl light:border-[#a6844a]/22 light:bg-[#fbf8f2]/90 ${compact ? 'gap-2 px-2 py-1' : 'gap-2.5 px-2.5 py-1.5'
        }`}
    >
      <div
        className={`relative shrink-0 rounded-full border p-1 ${
          compact ? 'h-6 w-6' : 'h-7 w-7'
        } ${
          talent.isCrowned
            ? 'border-[#e2ad54]/80 bg-gradient-to-br from-[#d99b43]/35 via-[#e2ad54]/15 to-[#121726] shadow-[0_0_14px_rgba(226,173,84,0.5)] ring-1 ring-[#e2ad54]/40 light:border-[#c9872b] light:from-[#f3d59b] light:via-[#e8c36e] light:to-[#2d3345] light:shadow-[0_0_12px_rgba(201,135,43,0.4)]'
            : 'border-[#d3bc8e]/22 bg-[#1a2033] light:border-[#a6844a]/35 light:bg-[#2d3345]'
        }`}
      >
        <EnkaImage
          icon={talent.icon || fallbackIcon || ''}
          alt={displayAlt}
          eager={eagerImages}
          className="h-full w-full rounded-full object-contain"
          fallbackText={displayAlt.slice(0, 1)}
          fallbackClassName="rounded-full bg-transparent text-[10px] font-bold text-[#f3ece0]"
        />
      </div>
      <div className="min-w-0 flex-1">
        <div
          className={`truncate font-semibold leading-tight text-[#f3ece0] light:text-[#2d3345] ${
            compact ? 'text-[10px]' : 'text-[11px]'
          }`}
        >
          {label ?? talentType}
        </div>
        {label && (
          <div
            className={`mt-0.5 truncate font-medium leading-tight text-[#a8a095] light:text-[#6b6459] ${
              compact ? 'text-[9px]' : 'text-[10px]'
            }`}
          >
            {talentType}
          </div>
        )}
      </div>
    <div className="flex shrink-0 items-center gap-1">
      {talent.isCrowned && (
        <Crown
          className={`shrink-0 fill-[#f3ca7a] text-[#e2ad54] drop-shadow light:fill-[#d99b43] light:text-[#b87b22] ${
            compact ? 'h-3.5 w-3.5' : 'h-4 w-4'
          }`}
        />
      )}
      <div
        className={`shrink-0 whitespace-nowrap rounded-md border font-mono font-extrabold tabular-nums ${
          compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-xs'
        } ${
          talent.extraLevel > 0
            ? 'border-[#58d5f7]/65 bg-[#58d5f7]/15 text-[#8ee7ff] shadow-[0_0_12px_rgba(88,213,247,0.42)] ring-1 ring-[#58d5f7]/35 light:border-[#1889ad] light:bg-[#e0f6fc] light:text-[#0c5d78] light:shadow-[0_0_10px_rgba(24,137,173,0.28)] light:ring-[#1889ad]/30'
            : talent.isCrowned
              ? 'border-[#e2ad54]/45 bg-[#d99b43]/18 text-[#f3ca7a] light:border-[#c9872b]/45 light:bg-[#f3d59b]/50 light:text-[#7d4e0d]'
              : 'border-[#d3bc8e]/16 bg-[#d3bc8e]/8 text-[#f3ece0] light:border-[#a6844a]/22 light:bg-[#f3eee4] light:text-[#2d3345]'
        }`}
      >
        Lvl. {talent.totalLevel}
      </div>
      </div>
    </div>
  );
};

const CvRvPair: React.FC<{
  totalCritValue: number;
  cvTier: ReturnType<typeof getTotalCvTier>;
  totalRv: number;
  compact?: boolean;
}> = ({ totalCritValue, cvTier, totalRv, compact = false }) => (
  <div className={`grid grid-cols-2 ${compact ? 'gap-1.5' : 'gap-2'}`}>
    <div
      className={`flex items-center justify-between rounded-xl border backdrop-blur-xl ${cvTier.badgeClass} ${compact ? 'px-2.5 py-1.5' : 'px-3.5 py-2.5'
        }`}
    >
      <div className="min-w-0">
        <div className="whitespace-nowrap text-[9.5px] font-semibold tracking-wider uppercase opacity-80">
          Artifact CV
        </div>
        <div
          className={`font-mono font-extrabold leading-tight tabular-nums ${compact ? 'text-base' : 'text-xl'
            }`}
        >
          {totalCritValue.toFixed(1)}
        </div>
      </div>
      <span className="shrink-0 whitespace-nowrap rounded bg-black/25 px-1.5 py-0.5 text-[9px] font-bold uppercase light:bg-[#fbf8f2]/80">
        {cvTier.label}
      </span>
    </div>

    <div
      className={`flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-200 backdrop-blur-xl light:border-emerald-400/50 light:bg-emerald-50/90 light:text-emerald-800 ${compact ? 'px-2.5 py-1.5' : 'px-3.5 py-2.5'
        }`}
    >
      <div className="min-w-0">
        <div className="whitespace-nowrap text-[9.5px] font-semibold tracking-wider uppercase opacity-80">
          Selected RV
        </div>
        <div
          className={`font-mono font-extrabold leading-tight tabular-nums ${compact ? 'text-base' : 'text-xl'
            }`}
        >
          {totalRv}%
        </div>
      </div>
      <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-300 light:text-emerald-700" />
    </div>
  </div>
);

const WeaponCard: React.FC<{
  build: ParsedCharacterBuild;
  eagerImages: boolean;
  compact?: boolean;
}> = ({ build, eagerImages, compact = false }) => {
  if (!build.weapon) return null;
  const weaponRarity = getRarityFrameClass(build.weapon.rarity);
  return (
    <div
      className={`flex flex-col justify-center rounded-xl border border-[#d3bc8e]/16 bg-[#111624]/80 backdrop-blur-xl light:border-[#a6844a]/25 light:bg-[#fbf8f2]/88 ${compact ? 'p-3' : 'p-3.5'
        }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`relative shrink-0 rounded-xl border p-1.5 ${weaponRarity.frame} ${compact ? 'h-12 w-12' : 'h-14 w-14'
            }`}
        >
          <EnkaImage
            icon={build.weapon.icon}
            alt={build.weapon.name}
            eager={eagerImages}
            className="h-full w-full object-contain"
          />
          <span className={`absolute -right-1.5 -bottom-1.5 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${weaponRarity.badge}`}>
            R{build.weapon.refinement}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold text-[#f3ece0] light:text-[#2d3345]">
            {build.weapon.name}
          </div>
          <div className="text-[11px] text-[#a8a095] tabular-nums light:text-[#6b6459]">
            Lv. {build.weapon.level}/{build.weapon.maxLevel} · {'★'.repeat(build.weapon.rarity)}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <span className="whitespace-nowrap rounded-md border border-[#d3bc8e]/16 bg-[#d3bc8e]/8 px-2 py-0.5 font-mono text-[11px] text-[#ece5d8] tabular-nums light:border-[#a6844a]/22 light:bg-[#f3eee4] light:text-[#3d362c]">
              Base ATK {Math.round(build.weapon.baseAtk)}
            </span>
            {build.weapon.substatLabel && build.weapon.formattedSubstatValue && (
              <span className="whitespace-nowrap rounded-md border border-[#58d5f7]/30 bg-[#58d5f7]/10 px-2 py-0.5 font-mono text-[11px] text-[#8ee7ff] tabular-nums light:border-[#1889ad]/35 light:bg-[#e4f5fb] light:text-[#0c5d78]">
                {build.weapon.substatLabel} {build.weapon.formattedSubstatValue}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const SetBonusesCard: React.FC<{
  build: ParsedCharacterBuild;
  compact?: boolean;
}> = ({ build, compact = false }) => (
  <div
    className={`rounded-xl border border-[#d3bc8e]/16 bg-[#111624]/80 backdrop-blur-xl light:border-[#a6844a]/25 light:bg-[#fbf8f2]/88 ${compact ? 'p-2.5' : 'p-3'
      }`}
  >
    <h3 className="mb-1.5 text-[11px] font-semibold tracking-wider text-[#a8a095] uppercase light:text-[#6b6459]">
      Active Set Bonuses
    </h3>
    {build.setBonuses.length === 0 ? (
      <p className="text-xs text-[#9c9487]">No active 2pc or 4pc set bonus</p>
    ) : (
      <div className="space-y-1">
        {build.setBonuses.map((bonus) => (
          <div
            key={bonus.name}
            className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 light:border-emerald-400/50 light:bg-emerald-50/90 light:text-emerald-800"
          >
            <span className="flex items-center gap-1.5 truncate">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400 light:text-emerald-700" />
              <span className="truncate">{bonus.name}</span>
            </span>
            <span className="ml-2 shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] text-emerald-200 light:bg-emerald-100 light:text-emerald-800">
              {bonus.activePieces}pc
            </span>
          </div>
        ))}
      </div>
    )}
  </div>
);

const StatListRow: React.FC<{ label: string; value: string; accent?: string }> = ({
  label,
  value,
  accent,
}) => (
  <div className="flex items-center justify-between py-1.5">
    <span className="text-xs font-medium text-[#a8a095] light:text-[#6b6459]">{label}</span>
    <span className={`font-mono text-sm font-bold tabular-nums ${accent ?? 'text-[#f3ece0] light:text-[#2d3345]'}`}>
      {value}
    </span>
  </div>
);

const CompactStatsGrid: React.FC<{
  build: ParsedCharacterBuild;
  elAccent: string;
  dense?: boolean;
}> = ({ build, elAccent, dense = false }) => {
  const rows: Array<{ label: string; value: string; accent?: string }> = [
    { label: 'Max HP', value: Math.round(build.stats.maxHp).toLocaleString('en-US') },
    { label: 'ATK', value: Math.round(build.stats.atk).toLocaleString('en-US') },
    { label: 'DEF', value: Math.round(build.stats.def).toLocaleString('en-US') },
    { label: 'EM', value: Math.round(build.stats.em).toLocaleString('en-US') },
    { label: 'CRIT Rate', value: `${build.stats.critRate.toFixed(1)}%`, accent: 'text-[#8ee7ff] light:text-[#0c5d78]' },
    { label: 'CRIT DMG', value: `${build.stats.critDmg.toFixed(1)}%`, accent: 'text-[#8ee7ff] light:text-[#0c5d78]' },
    { label: 'ER%', value: `${build.stats.er.toFixed(1)}%` },
    {
      label: build.stats.dmgBonusLabel,
      value: `${build.stats.dmgBonusValue.toFixed(1)}%`,
      accent: build.stats.dmgBonusValue > 0.05 ? elAccent : undefined,
    },
  ];
  if (build.stats.healingBonus > 0.1) {
    rows.push({
      label: 'Heal%',
      value: `${build.stats.healingBonus.toFixed(1)}%`,
    });
  }

  return (
    <div
      className={`grid grid-cols-2 gap-1 rounded-xl border border-[#d3bc8e]/16 bg-[#111624]/80 backdrop-blur-xl light:border-[#a6844a]/25 light:bg-[#fbf8f2]/88 ${dense ? 'p-1.5' : 'p-2'
        }`}
    >
      {rows.map((r) => (
        <div
          key={r.label}
          className={`flex items-center justify-between rounded-lg bg-[#d3bc8e]/[0.05] light:bg-[#f3eee4]/90 light:ring-1 light:ring-[#a6844a]/18 ${dense ? 'px-2 py-1' : 'px-2.5 py-1.5'
            }`}
        >
          <span className="truncate text-[10px] font-medium text-[#a8a095] light:text-[#6b6459]">
            {r.label}
          </span>
          <span
            className={`ml-1.5 shrink-0 font-mono font-bold tabular-nums ${dense ? 'text-[11px]' : 'text-xs'
              } ${r.accent ?? 'text-[#f3ece0] light:text-[#2d3345]'}`}
          >
            {r.value}
          </span>
        </div>
      ))}
    </div>
  );
};

const ArtifactRowCard: React.FC<{
  artifact: ParsedArtifact;
  highlightedSet: Set<string>;
  eagerImages: boolean;
  density: 'spacious' | 'medium' | 'compact';
  fillHeight?: boolean;
}> = ({ artifact, highlightedSet, eagerImages, density, fillHeight = false }) => {
  const pieceRv = computeArtifactRvPercent(artifact, highlightedSet);
  const isCompact = density === 'compact';
  const isMedium = density === 'medium';

  return (
    <div
      className={`rounded-xl border backdrop-blur-xl ${fillHeight ? 'flex flex-1 flex-col justify-between' : ''
        } ${artifact.isOffPiece
          ? 'border-[#d3bc8e]/45 bg-[#141a2b]/85 ring-1 ring-[#d3bc8e]/22 light:border-[#b69049]/65 light:bg-[#f5ebd8]/75 light:ring-[#b69049]/30'
          : 'border-[#d3bc8e]/16 bg-[#111624]/80 light:border-[#a6844a]/25 light:bg-[#fbf8f2]/88'
        } ${isCompact ? 'px-2 py-1.5' : isMedium ? 'px-2.5 py-1.5' : 'px-3 py-2.5'
        }`}
    >
      <div className="flex items-center gap-2">
        <div
          className={`relative shrink-0 rounded-lg border border-[#d3bc8e]/18 bg-[#0b0e18] p-0.5 light:border-[#a6844a]/25 light:bg-[#fbf8f2] ${isCompact ? 'h-8 w-8' : isMedium ? 'h-9 w-9' : 'h-10 w-10'
            }`}
        >
          <EnkaImage
            icon={artifact.icon}
            alt={artifact.name}
            eager={eagerImages}
            className="h-full w-full object-contain"
          />
          <span className="absolute -right-1 -bottom-1 rounded bg-[#0b0e18]/95 px-1 py-0 font-mono text-[9px] font-bold text-[#ece5d8] ring-1 ring-[#d3bc8e]/22 light:bg-[#2d3345] light:text-[#fbf8f2] light:ring-[#a6844a]/35">
            +{artifact.level}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <span
              className={`mr-3 truncate font-semibold leading-tight text-[#ece5d8] light:text-[#2d3345] ${
                isCompact ? 'text-[10px]' : 'text-[10.5px]'
              }`}
            >
              {artifact.name}
            </span>
            <div className="flex shrink-0 items-center gap-1">
              <span
                className={`whitespace-nowrap rounded border px-1.5 py-0 font-mono text-[9px] font-bold tabular-nums ${getPieceCvBadgeClass(artifact.critValue)}`}
              >
                {artifact.critValue.toFixed(1)} CV
              </span>
              <span className="whitespace-nowrap rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0 font-mono text-[9px] font-semibold text-emerald-300 tabular-nums light:border-emerald-400/50 light:bg-emerald-50 light:text-emerald-800">
                {pieceRv}% RV
              </span>
            </div>
          </div>

          <div className="mt-0.5 flex items-center gap-1.5 min-w-0">
            <span
              className={`truncate font-medium leading-tight text-[#a8a095] light:text-[#6b6459] ${
                isCompact ? 'text-[8.5px]' : 'text-[9.5px]'
              }`}
            >
              {artifact.setName}
            </span>
            {artifact.isOffPiece && (
              <Puzzle
                className={`shrink-0 text-[#e8d5ad] light:text-[#9a7128] ${
                  isCompact ? 'h-2.5 w-2.5' : 'h-3 w-3'
                }`}
              />
            )}
          </div>

          <div className="mt-0.5 flex items-baseline justify-between gap-2">
            <span
              className={`truncate font-semibold text-[#ded5c4] light:text-[#3d362c] ${isCompact ? 'text-[11px]' : 'text-xs'
                }`}
            >
              {artifact.mainLabel}
            </span>
            <span
              className={`shrink-0 font-mono font-bold text-[#f3ece0] tabular-nums light:text-[#2d3345] ${isCompact ? 'text-xs' : 'text-sm'
                }`}
            >
              {artifact.formattedMainValue}
            </span>
          </div>
        </div>
      </div>

      {/* Single-Line 4-Substat Row */}
      <div
        className={`grid grid-cols-4 gap-1 border-t border-[#d3bc8e]/10 light:border-[#a6844a]/16 ${
          isCompact ? 'mt-1 pt-1' : 'mt-1.5 pt-1.5'
        }`}
      >
        {artifact.substats.map((sub) => {
          const isHighlighted = highlightedSet.has(sub.prop);
          return (
            <div
              key={sub.prop}
              className={`flex items-center justify-between gap-0.5 rounded-md ${
                isCompact ? 'px-1 py-0.5 text-[9px]' : 'px-1.5 py-0.5 text-[10px]'
              } ${
                isHighlighted
                  ? 'bg-[#d3bc8e]/[0.12] ring-1 ring-[#d3bc8e]/35 light:bg-[#efe4cc]/80 light:ring-[#b69049]/50'
                  : 'bg-[#d3bc8e]/[0.03] light:bg-[#f3eee4]/80 light:ring-1 light:ring-[#a6844a]/18'
              }`}
            >
              <span
                className={`shrink-0 truncate font-medium ${
                  isCompact ? 'min-w-[22px]' : 'min-w-[26px]'
                } ${
                  isHighlighted ? 'text-[#f3e6cc] light:text-[#6e4c14]' : 'text-[#cbc3b4] light:text-[#5c5549]'
                }`}
              >
                {sub.shortLabel}
              </span>
              <span className="flex min-w-0 flex-1 items-center justify-end gap-0.5 font-mono tabular-nums">
                {sub.rollCount > 1 ? (
                  <span
                    className={`shrink-0 rounded border border-[#d3bc8e]/20 bg-[#d3bc8e]/10 py-0 text-center font-semibold text-[#ded5c4] light:border-[#a6844a]/30 light:bg-[#e8e0cf] light:text-[#4c453a] ${
                      isCompact ? 'w-[16px] text-[7.5px]' : 'w-[18px] text-[8px]'
                    }`}
                  >
                    &times;{sub.rollCount}
                  </span>
                ) : (
                  <span
                    className={`shrink-0 ${isCompact ? 'w-[16px]' : 'w-[18px]'}`}
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`shrink-0 whitespace-nowrap text-right font-semibold ${
                    isHighlighted ? 'text-[#f8f3e8] light:text-[#2d3345]' : 'text-[#ded5c4] light:text-[#3d362c]'
                  }`}
                >
                  +{sub.formattedValue}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const EmptyArtifactsBox: React.FC = () => (
  <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-[#d3bc8e]/18 bg-[#111624]/55 p-4 text-center text-xs text-[#9c9487] light:border-[#a6844a]/30 light:bg-[#fbf8f2]">
    No artifacts equipped on this character.
  </div>
);
