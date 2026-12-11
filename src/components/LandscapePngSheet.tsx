import React, { useMemo } from 'react';
import { CheckCircle2, Crown, Heart, Sparkles } from 'lucide-react';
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
        style={{ width: `${width}px`, height: `${height}px` }}
        className={`${
          theme === 'light' ? 'light' : ''
        } relative flex flex-col overflow-hidden bg-[#090d16] text-slate-100 select-none light:bg-slate-100 light:text-slate-900`}
      >
        {/* Outer PNG Frame Border */}
        <div className="pointer-events-none absolute inset-0 z-50 border-[3px] border-white/20 ring-1 ring-inset ring-white/10 light:border-slate-300 light:ring-slate-400/35" />
        {/* Subtle Blurred Character Backdrop (10-20% blur for Single-Build Showcase) */}
        {count === 1 && clampedEntries[0] && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <EnkaImage
              icon={clampedEntries[0].build.splashIcon}
              fallbackIcon={deriveAvatarFallbackIcon(clampedEntries[0].build.sideIcon)}
              alt=""
              eager={eagerImages}
              className="h-full w-full scale-110 object-cover object-center opacity-45 saturate-125 blur-[6px] light:opacity-35"
            />
            <div className="absolute inset-0 bg-[#090d16]/58 light:bg-white/62" />
          </div>
        )}

        {/* Ambient Element Glows (radial-gradient without CSS blur filter for fast SVG/PNG rasterization) */}
        <div
          className="pointer-events-none absolute -top-28 -left-28 h-[560px] w-[560px] rounded-full opacity-75 light:opacity-55"
          style={{ background: firstGlow }}
        />
        <div
          className="pointer-events-none absolute -right-28 -bottom-28 h-[560px] w-[560px] rounded-full opacity-60 light:opacity-45"
          style={{ background: lastGlow }}
        />

        {/* Top Landscape Header Bar */}
        <header className="relative z-10 flex h-[48px] shrink-0 items-center justify-between border-b border-white/10 bg-[#0d1322]/90 px-5 light:border-slate-200 light:bg-white/95">
          <div className="flex items-center gap-3.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500/30 to-indigo-500/30 ring-1 ring-white/20 light:from-sky-500/15 light:to-indigo-500/15 light:ring-sky-500/30">
                <Sparkles className="h-3.5 w-3.5 text-sky-300 light:text-sky-600" />
              </div>
              <span className="text-sm font-extrabold tracking-tight text-white light:text-slate-900">
                Genshin Flex
              </span>
            </div>

            {showPlayerInfo && (
              <>
                <span className="h-4 w-px bg-white/15 light:bg-slate-300" />
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="font-bold text-white light:text-slate-900">
                    {playerInfo?.nickname ?? (hideUid ? 'Traveler' : `Traveler ${uid}`)}
                  </span>
                  {!hideUid && (
                    <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-slate-300 light:border-slate-300 light:bg-slate-100 light:text-slate-700">
                      UID {uid}
                    </span>
                  )}
                  {server && (
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${server.colorClass}`}
                    >
                      {server.label}
                    </span>
                  )}
                  {playerInfo?.level && (
                    <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-300 tabular-nums light:border-slate-200 light:bg-slate-50 light:text-slate-600">
                      AR <strong className="text-white light:text-slate-900">{playerInfo.level}</strong>
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-0.5 text-[11px] font-semibold text-sky-200 light:border-sky-300 light:bg-sky-50 light:text-sky-700">
              {count === 1 ? 'Single Build Card' : `${count}-Character Showcase`}
            </span>
            <span className="text-[11px] font-medium text-slate-500 light:text-slate-400">
              Data via Enka.Network
            </span>
          </div>
        </header>

        {/* Main Landscape Canvas Content */}
        <div className="relative z-10 min-h-0 flex-1 p-3.5">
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

          {count >= 3 && (
            <div
              className={`grid h-full gap-3.5 ${
                count === 3 ? 'grid-cols-3' : 'grid-cols-4'
              }`}
            >
              {clampedEntries.map((entry) => (
                <ColumnBuildLandscapePanel
                  key={entry.build.avatarId}
                  entry={entry}
                  isThreeCol={count === 3}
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
 * 1-CHARACTER LANDSCAPE PANEL (1600 x 900 canvas)
 * ========================================================================== */
const SingleBuildLandscapePanel: React.FC<{
  entry: LandscapeBuildEntry;
  eagerImages: boolean;
}> = ({ entry, eagerImages }) => {
  const { build, highlightedSet, totalRv, elStyle, cvTier, charDetails } =
    useResolvedBuildMetrics(entry);

  return (
    <div className="grid h-full grid-cols-12 gap-3">
      {/* LEFT: Full-Bleed Splash Art Fading Behind Character Meta & Talents */}
      <div className="relative col-span-4 flex h-full flex-col justify-between overflow-hidden rounded-xl border border-white/12 bg-[#090d16] p-3.5 light:border-slate-200/90 light:bg-white">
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
            className="h-full w-full object-cover object-center drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)] light:drop-shadow-[0_10px_20px_rgba(15,23,42,0.2)]"
          />
        </div>

        {/* Gradient Fades Behind Top Meta & Bottom Talents */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-36 bg-gradient-to-b from-[#090d16]/90 via-[#090d16]/45 to-transparent light:from-white/95 light:via-white/60" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-40 bg-gradient-to-t from-[#090d16]/95 via-[#090d16]/65 to-transparent light:from-white/95 light:via-white/75" />
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-2/3 bg-gradient-to-r from-[#090d16]/35 via-transparent to-transparent light:from-white/40" />

        <div className="relative z-20 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${elStyle.badge}`}
              >
                {build.element}
              </span>
              <span className="rounded-md border border-white/15 bg-[#090d16]/70 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums light:border-slate-300/80 light:bg-white/85 light:text-slate-900">
                C{build.constellation}
              </span>
              {build.source === 'archive' && (
                <span className="rounded-md border border-purple-400/30 bg-purple-500/20 px-2 py-0.5 text-[10px] font-semibold text-purple-200 light:border-purple-300 light:bg-purple-50 light:text-purple-700">
                  Archived
                </span>
              )}
            </div>
            <h2 className="mt-2 truncate text-2xl font-extrabold tracking-tight text-white light:text-slate-900">
              {build.name}
            </h2>
            <p className="text-xs font-medium text-slate-300 tabular-nums light:text-slate-600">
              Lv. {build.level} / {build.maxLevel}
            </p>
          </div>

          <div className="pointer-events-auto flex shrink-0 flex-col items-end gap-1.5">
            <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#090d16]/70 px-2.5 py-1 text-xs font-semibold text-rose-300 tabular-nums light:border-slate-300/80 light:bg-white/85 light:text-rose-600">
              <Heart className="h-3.5 w-3.5 fill-rose-400/70 text-rose-400 light:fill-rose-500 light:text-rose-500" />
              {build.friendship}
            </div>
            <ConstellationStrip
              constellations={build.constellations}
              eagerImages={eagerImages}
              size="md"
            />
          </div>
        </div>

        {/* Talents */}
        <div className="relative z-20">
          <div className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-300 uppercase light:text-slate-600">
            Combat Talents
          </div>
          <div className="grid grid-cols-3 gap-2">
            {build.talents.map((talent, idx) => (
              <TalentPill
                key={talent.id}
                talent={talent}
                label={cleanTalentShortName(
                  charDetails?.talents[idx]?.name ?? talent.name,
                  TALENT_LABELS[idx] ?? `T${idx + 1}`
                )}
                fallbackIcon={charDetails?.talents[idx]?.icon}
                eagerImages={eagerImages}
              />
            ))}
          </div>
        </div>
      </div>

      {/* CENTER: CV/RV Badges, Stats, Weapon & Set Bonuses */}
      <div className="col-span-4 flex h-full min-h-0 flex-col gap-2">
        <CvRvPair
          totalCritValue={build.totalCritValue}
          cvTier={cvTier}
          totalRv={totalRv}
          compact
        />

        {/* Final Attributes */}
        <div className="flex min-h-0 flex-1 flex-col justify-between rounded-xl border border-white/12 bg-[#0d1322]/78 p-3 backdrop-blur-xl light:border-slate-200/90 light:bg-white/82">
          <h3 className="mb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase light:text-slate-500">
            Final Attributes
          </h3>
          <div className="flex flex-1 flex-col justify-between divide-y divide-white/[0.06] light:divide-slate-200/80">
            <StatListRow label="Max HP" value={Math.round(build.stats.maxHp).toLocaleString('en-US')} />
            <StatListRow label="ATK" value={Math.round(build.stats.atk).toLocaleString('en-US')} />
            <StatListRow label="DEF" value={Math.round(build.stats.def).toLocaleString('en-US')} />
            <StatListRow label="Elemental Mastery" value={Math.round(build.stats.em).toLocaleString('en-US')} />
            <StatListRow label="CRIT Rate" value={`${build.stats.critRate.toFixed(1)}%`} accent="text-sky-300 light:text-sky-700" />
            <StatListRow label="CRIT DMG" value={`${build.stats.critDmg.toFixed(1)}%`} accent="text-sky-300 light:text-sky-700" />
            <StatListRow label="Energy Recharge" value={`${build.stats.er.toFixed(1)}%`} />
            <StatListRow
              label={build.stats.dmgBonusLabel}
              value={`${build.stats.dmgBonusValue.toFixed(1)}%`}
              accent={elStyle.text}
            />
            {build.stats.healingBonus > 0.1 && (
              <StatListRow
                label="Healing Bonus"
                value={`${build.stats.healingBonus.toFixed(1)}%`}
              />
            )}
          </div>
        </div>

        {build.weapon && <WeaponCard build={build} eagerImages={eagerImages} compact />}

        <SetBonusesCard build={build} compact />
      </div>

      {/* RIGHT: 5 Artifacts */}
      <div className="col-span-4 flex h-full min-h-0 flex-col gap-2">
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
 * 2-CHARACTER LANDSCAPE PANEL (1920 x 1080 canvas -> 2 halves)
 * ========================================================================== */
const DualBuildLandscapePanel: React.FC<{
  entry: LandscapeBuildEntry;
  eagerImages: boolean;
}> = ({ entry, eagerImages }) => {
  const { build, highlightedSet, totalRv, elStyle, cvTier, charDetails } =
    useResolvedBuildMetrics(entry);

  return (
    <div className="relative grid h-full grid-cols-12 gap-3.5 overflow-hidden rounded-2xl border border-white/10 bg-[#090d16] p-3.5 light:border-slate-200 light:bg-slate-100">
      {/* Per-Character Blurred Splash Background (10-20% blur) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <EnkaImage
          icon={build.splashIcon}
          fallbackIcon={deriveAvatarFallbackIcon(build.sideIcon)}
          alt=""
          eager={eagerImages}
          className="h-full w-full scale-110 object-cover object-center opacity-40 saturate-125 blur-[6px] light:opacity-32"
        />
        <div className="absolute inset-0 bg-[#0b101d]/60 light:bg-white/64" />
      </div>

      <div
        className="pointer-events-none absolute -top-20 -left-20 h-72 w-72 rounded-full opacity-45 light:opacity-30"
        style={{ background: elStyle.glow }}
      />

      {/* Left Subcolumn: Full-Bleed Splash Hero + CV/RV + Weapon + Sets */}
      <div className="relative z-10 col-span-5 flex h-full min-h-0 flex-col gap-2">
        <div className="relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#090d16] p-2.5 light:border-slate-200 light:bg-slate-50">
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
              className="h-full w-full object-cover object-center drop-shadow-[0_10px_24px_rgba(0,0,0,0.85)] light:drop-shadow-[0_8px_16px_rgba(15,23,42,0.2)]"
            />
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-[#090d16]/90 via-[#090d16]/45 to-transparent light:from-white/95 light:via-white/60" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 bg-gradient-to-t from-[#090d16]/95 via-[#090d16]/65 to-transparent light:from-white/95 light:via-white/75" />

          <div className="relative z-20 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${elStyle.badge}`}
                >
                  {build.element}
                </span>
                <span className="rounded border border-white/15 bg-[#090d16]/70 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums light:border-slate-300/80 light:bg-white/85 light:text-slate-900">
                  C{build.constellation}
                </span>
                <span className="text-[11px] font-medium text-slate-300 tabular-nums light:text-slate-600">
                  Lv.{build.level}
                </span>
              </div>
              <h3 className="mt-1 truncate text-xl font-extrabold text-white light:text-slate-900">
                {build.name}
              </h3>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <div className="flex items-center gap-1 rounded-md border border-white/15 bg-[#090d16]/70 px-2 py-0.5 text-[11px] font-semibold text-rose-300 tabular-nums light:border-slate-300/80 light:bg-white/85 light:text-rose-600">
                <Heart className="h-3 w-3 fill-rose-400/70 text-rose-400 light:fill-rose-500 light:text-rose-500" />
                {build.friendship}
              </div>
              <ConstellationStrip
                constellations={build.constellations}
                eagerImages={eagerImages}
                size="sm"
              />
            </div>
          </div>

          <div className="relative z-20 grid grid-cols-3 gap-1.5">
            {build.talents.map((talent, idx) => (
              <TalentPill
                key={talent.id}
                talent={talent}
                label={cleanTalentShortName(
                  charDetails?.talents[idx]?.name ?? talent.name,
                  TALENT_LABELS[idx] ?? `T${idx + 1}`
                )}
                fallbackIcon={charDetails?.talents[idx]?.icon}
                eagerImages={eagerImages}
                compact
              />
            ))}
          </div>
        </div>

        <CvRvPair
          totalCritValue={build.totalCritValue}
          cvTier={cvTier}
          totalRv={totalRv}
          compact
        />

        {build.weapon && <WeaponCard build={build} eagerImages={eagerImages} compact />}

        <SetBonusesCard build={build} compact />
      </div>

      {/* Right Subcolumn: Compact Stats Grid + 5 Artifacts */}
      <div className="relative z-10 col-span-7 flex h-full min-h-0 flex-col gap-2">
        <CompactStatsGrid build={build} elAccent={elStyle.text} />

        <div className="flex min-h-0 flex-1 flex-col gap-1.5">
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
    <div className="relative flex h-full flex-col gap-2 overflow-hidden rounded-2xl border border-white/10 bg-[#090d16] p-3 light:border-slate-200 light:bg-slate-100">
      {/* Per-Character Blurred Splash Background (10-20% blur) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <EnkaImage
          icon={build.splashIcon}
          fallbackIcon={deriveAvatarFallbackIcon(build.sideIcon)}
          alt=""
          eager={eagerImages}
          className="h-full w-full scale-110 object-cover object-center opacity-40 saturate-125 blur-[6px] light:opacity-32"
        />
        <div className="absolute inset-0 bg-[#0b101d]/60 light:bg-white/64" />
      </div>

      <div
        className="pointer-events-none absolute -top-16 -left-16 h-56 w-56 rounded-full opacity-45 light:opacity-30"
        style={{ background: elStyle.glow }}
      />

      {/* Top Hero Row: Portrait + Name/Talents/Weapon */}
      <div className="relative z-10 flex gap-2.5">
        <div
          className={`relative shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#090d16]/85 light:border-slate-200 light:bg-slate-100 ${
            isThreeCol ? 'h-[152px] w-[144px]' : 'h-[142px] w-[122px]'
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
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-10 bg-gradient-to-t from-[#090d16] to-transparent light:from-white/90" />
          <div className="absolute top-1.5 left-1.5 z-30 flex items-center gap-1">
            <span
              className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${elStyle.badge}`}
            >
              {build.element}
            </span>
            <span className="rounded border border-white/15 bg-[#090d16]/85 px-1.5 py-0.5 text-[9px] font-bold text-white tabular-nums light:border-slate-300/80 light:bg-white/90 light:text-slate-900">
              C{build.constellation}
            </span>
          </div>
          <div className="absolute inset-x-1.5 bottom-1.5 z-30 flex items-center justify-between text-[10px] font-semibold">
            <span className="rounded bg-[#090d16]/85 px-1.5 py-0.5 text-slate-200 tabular-nums light:bg-white/90 light:text-slate-800">
              Lv.{build.level}
            </span>
            <span className="flex items-center gap-0.5 rounded bg-[#090d16]/85 px-1.5 py-0.5 text-rose-300 tabular-nums light:bg-white/90 light:text-rose-600">
              <Heart className="h-2.5 w-2.5 fill-rose-400/70 text-rose-400 light:fill-rose-500 light:text-rose-500" />
              {build.friendship}
            </span>
          </div>
        </div>

        {/* Name + Talents + Weapon */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between gap-1.5">
            <h3
              className={`truncate font-extrabold tracking-tight text-white light:text-slate-900 ${
                isThreeCol ? 'text-lg' : 'text-base'
              }`}
            >
              {build.name}
            </h3>
            {build.source === 'archive' && (
              <span className="shrink-0 rounded border border-purple-400/30 bg-purple-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-purple-200 light:border-purple-300 light:bg-purple-50 light:text-purple-700">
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
                className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#090d16]/75 px-1.5 py-1 backdrop-blur-2xl light:border-slate-200 light:bg-white/80"
              >
                <div className="relative h-5 w-5 shrink-0 rounded-full border border-white/15 bg-slate-900 p-0.5 light:border-slate-300 light:bg-slate-800">
                  <EnkaImage
                    icon={talent.icon || charDetails?.talents[idx]?.icon || ''}
                    alt={cleanTalentShortName(
                      charDetails?.talents[idx]?.name ?? talent.name,
                      TALENT_LABELS[idx] ?? 'Talent'
                    )}
                    eager={eagerImages}
                    className="h-full w-full rounded-full object-contain"
                    fallbackText={TALENT_LABELS[idx]?.slice(0, 1)}
                    fallbackClassName="rounded-full bg-transparent text-[9px] font-bold text-slate-200"
                  />
                  {talent.isCrowned && (
                    <Crown className="absolute -top-1 -right-1 h-2.5 w-2.5 fill-amber-400 text-amber-300" />
                  )}
                </div>
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    talent.extraLevel > 0 ? 'text-sky-300 light:text-sky-700' : 'text-white light:text-slate-900'
                  }`}
                >
                  {talent.totalLevel}
                </span>
              </div>
            ))}
          </div>

          {/* Weapon Mini Card */}
          {build.weapon && (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#090d16]/75 p-1.5 backdrop-blur-2xl light:border-slate-200 light:bg-white/80">
              <div className="relative h-10 w-10 shrink-0 rounded-lg border border-amber-400/30 bg-gradient-to-br from-amber-500/15 to-slate-900 p-0.5 light:border-amber-400/50 light:from-amber-100 light:to-slate-200">
                <EnkaImage
                  icon={build.weapon.icon}
                  alt={build.weapon.name}
                  eager={eagerImages}
                  className="h-full w-full object-contain"
                />
                <span className="absolute -right-1 -bottom-1 rounded border border-amber-400/40 bg-[#090d16] px-1 py-0 font-mono text-[9px] font-bold text-amber-300 light:border-amber-500/50 light:bg-amber-50 light:text-amber-700">
                  R{build.weapon.refinement}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-bold text-white light:text-slate-900">
                  {build.weapon.name}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400 tabular-nums light:text-slate-500">
                  <span>Lv.{build.weapon.level}</span>
                  <span>·</span>
                  <span>ATK {Math.round(build.weapon.baseAtk)}</span>
                  {build.weapon.substatLabel && build.weapon.formattedSubstatValue && (
                    <>
                      <span>·</span>
                      <span className="truncate text-sky-300 light:text-sky-700">
                        {build.weapon.substatLabel} {build.weapon.formattedSubstatValue}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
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
            <span className="rounded bg-black/25 px-1.5 py-0.5 text-[9px] font-bold uppercase light:bg-white/70">
              {cvTier.label}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1.5 text-emerald-200 backdrop-blur-2xl light:border-emerald-300 light:bg-emerald-50/85 light:text-emerald-800">
            <div>
              <div className="text-[9px] font-semibold tracking-wider uppercase opacity-80">
                Selected RV
              </div>
              <div className="font-mono text-base font-extrabold leading-tight tabular-nums">
                {totalRv}%
              </div>
            </div>
            <Sparkles className="h-3.5 w-3.5 text-emerald-300 light:text-emerald-600" />
          </div>
        </div>

        {/* Set Bonuses Inline */}
        <div className="flex min-h-[26px] items-center gap-1.5 overflow-hidden">
          {build.setBonuses.length === 0 ? (
            <span className="rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-slate-500 light:border-slate-200 light:bg-slate-50">
              No active 2pc/4pc set bonus
            </span>
          ) : (
            build.setBonuses.map((bonus) => (
              <span
                key={bonus.name}
                className="flex min-w-0 flex-1 items-center justify-between gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-300 light:border-emerald-300 light:bg-emerald-50 light:text-emerald-800"
              >
                <span className="truncate">{bonus.name}</span>
                <span className="shrink-0 font-mono text-[10px] text-emerald-200 light:text-emerald-700">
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
  label: string;
  fallbackIcon?: string;
  eagerImages: boolean;
  compact?: boolean;
}> = ({ talent, label, fallbackIcon, eagerImages, compact = false }) => (
  <div
    className={`flex items-center gap-2 rounded-xl border border-white/10 bg-[#090d16]/75 backdrop-blur-2xl light:border-slate-200/90 light:bg-white/82 ${
      compact ? 'px-2 py-1.5' : 'px-2.5 py-2'
    }`}
  >
    <div
      className={`relative shrink-0 rounded-full border border-white/15 bg-slate-900 p-1 light:border-slate-300 light:bg-slate-800 ${
        compact ? 'h-7 w-7' : 'h-8 w-8'
      }`}
    >
      <EnkaImage
        icon={talent.icon || fallbackIcon || ''}
        alt={label}
        eager={eagerImages}
        className="h-full w-full rounded-full object-contain"
        fallbackText={label.slice(0, 1)}
        fallbackClassName="rounded-full bg-transparent text-[10px] font-bold text-slate-200"
      />
      {talent.isCrowned && (
        <Crown className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 fill-amber-400 text-amber-300 drop-shadow" />
      )}
    </div>
    <div className="min-w-0">
      <div className="truncate text-[10px] text-slate-300 light:text-slate-600">{label}</div>
      <div className="flex items-baseline gap-0.5 font-mono text-xs font-bold text-white tabular-nums light:text-slate-900">
        <span className={talent.extraLevel > 0 ? 'text-sky-300 light:text-sky-700' : ''}>
          {talent.totalLevel}
        </span>
        {talent.extraLevel > 0 && (
          <span className="text-[9px] font-semibold text-sky-400 light:text-sky-600">
            (+{talent.extraLevel})
          </span>
        )}
      </div>
    </div>
  </div>
);

const CvRvPair: React.FC<{
  totalCritValue: number;
  cvTier: ReturnType<typeof getTotalCvTier>;
  totalRv: number;
  compact?: boolean;
}> = ({ totalCritValue, cvTier, totalRv, compact = false }) => (
  <div className="grid grid-cols-2 gap-2">
    <div
      className={`flex items-center justify-between rounded-xl border backdrop-blur-xl ${cvTier.badgeClass} ${
        compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
      }`}
    >
      <div>
        <div className="text-[10px] font-semibold tracking-wider uppercase opacity-80">
          Artifact CV
        </div>
        <div
          className={`font-mono font-extrabold leading-tight tabular-nums ${
            compact ? 'text-lg' : 'text-xl'
          }`}
        >
          {totalCritValue.toFixed(1)}
        </div>
      </div>
      <span className="rounded bg-black/25 px-1.5 py-0.5 text-[9px] font-bold uppercase light:bg-white/70">
        {cvTier.label}
      </span>
    </div>

    <div
      className={`flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-200 backdrop-blur-xl light:border-emerald-300 light:bg-emerald-50/85 light:text-emerald-800 ${
        compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
      }`}
    >
      <div>
        <div className="text-[10px] font-semibold tracking-wider uppercase opacity-80">
          Selected RV
        </div>
        <div
          className={`font-mono font-extrabold leading-tight tabular-nums ${
            compact ? 'text-lg' : 'text-xl'
          }`}
        >
          {totalRv}%
        </div>
      </div>
      <Sparkles className="h-4 w-4 text-emerald-300 light:text-emerald-600" />
    </div>
  </div>
);

const WeaponCard: React.FC<{
  build: ParsedCharacterBuild;
  eagerImages: boolean;
  compact?: boolean;
}> = ({ build, eagerImages, compact = false }) => {
  if (!build.weapon) return null;
  return (
    <div
      className={`rounded-xl border border-white/12 bg-[#0d1322]/78 backdrop-blur-xl light:border-slate-200/90 light:bg-white/82 ${
        compact ? 'p-2.5' : 'p-3'
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`relative shrink-0 rounded-xl border border-amber-400/30 bg-gradient-to-br from-amber-500/15 to-slate-900 p-1.5 light:border-amber-400/50 light:from-amber-100 light:to-slate-200 ${
            compact ? 'h-12 w-12' : 'h-14 w-14'
          }`}
        >
          <EnkaImage
            icon={build.weapon.icon}
            alt={build.weapon.name}
            eager={eagerImages}
            className="h-full w-full object-contain"
          />
          <span className="absolute -right-1.5 -bottom-1.5 rounded-md border border-amber-400/40 bg-[#090d16] px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300 light:border-amber-500/50 light:bg-amber-50 light:text-amber-700">
            R{build.weapon.refinement}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold text-white light:text-slate-900">
            {build.weapon.name}
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums light:text-slate-500">
            Lv. {build.weapon.level}/{build.weapon.maxLevel} · {'★'.repeat(build.weapon.rarity)}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-slate-200 tabular-nums light:border-slate-200 light:bg-slate-50 light:text-slate-700">
              Base ATK {Math.round(build.weapon.baseAtk)}
            </span>
            {build.weapon.substatLabel && build.weapon.formattedSubstatValue && (
              <span className="rounded-md border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] text-sky-200 tabular-nums light:border-sky-300 light:bg-sky-50 light:text-sky-700">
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
    className={`rounded-xl border border-white/12 bg-[#0d1322]/78 backdrop-blur-xl light:border-slate-200/90 light:bg-white/82 ${
      compact ? 'p-2.5' : 'p-3'
    }`}
  >
    <h3 className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase light:text-slate-500">
      Active Set Bonuses
    </h3>
    {build.setBonuses.length === 0 ? (
      <p className="text-xs text-slate-500">No active 2pc or 4pc set bonus</p>
    ) : (
      <div className="space-y-1">
        {build.setBonuses.map((bonus) => (
          <div
            key={bonus.name}
            className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 light:border-emerald-300 light:bg-emerald-50 light:text-emerald-800"
          >
            <span className="flex items-center gap-1.5 truncate">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400 light:text-emerald-600" />
              <span className="truncate">{bonus.name}</span>
            </span>
            <span className="ml-2 shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] text-emerald-200 light:bg-emerald-100 light:text-emerald-700">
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
  <div className="flex items-center justify-between py-1">
    <span className="text-xs font-medium text-slate-400 light:text-slate-500">{label}</span>
    <span className={`font-mono text-sm font-bold tabular-nums ${accent ?? 'text-slate-100 light:text-slate-900'}`}>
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
    { label: 'CRIT Rate', value: `${build.stats.critRate.toFixed(1)}%`, accent: 'text-sky-300 light:text-sky-700' },
    { label: 'CRIT DMG', value: `${build.stats.critDmg.toFixed(1)}%`, accent: 'text-sky-300 light:text-sky-700' },
    { label: 'ER%', value: `${build.stats.er.toFixed(1)}%` },
    {
      label: build.stats.dmgBonusLabel,
      value: `${build.stats.dmgBonusValue.toFixed(1)}%`,
      accent: elAccent,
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
      className={`grid grid-cols-2 gap-1 rounded-xl border border-white/12 bg-[#0d1322]/78 backdrop-blur-xl light:border-slate-200/90 light:bg-white/82 ${
        dense ? 'p-1.5' : 'p-2'
      }`}
    >
      {rows.map((r) => (
        <div
          key={r.label}
          className={`flex items-center justify-between rounded-lg bg-white/[0.04] light:bg-white/90 light:ring-1 light:ring-slate-200/70 ${
            dense ? 'px-2 py-1' : 'px-2.5 py-1.5'
          }`}
        >
          <span className="truncate text-[10px] font-medium text-slate-400 light:text-slate-500">
            {r.label}
          </span>
          <span
            className={`ml-1.5 shrink-0 font-mono font-bold tabular-nums ${
              dense ? 'text-[11px]' : 'text-xs'
            } ${r.accent ?? 'text-slate-100 light:text-slate-900'}`}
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
      className={`rounded-xl border backdrop-blur-xl ${
        fillHeight ? 'flex flex-1 flex-col justify-center' : ''
      } ${
        artifact.isOffPiece
          ? 'border-amber-400/40 bg-[#0d1322]/85 ring-1 ring-amber-400/20 light:border-amber-400/75 light:bg-amber-50/50 light:ring-amber-300/40'
          : 'border-white/12 bg-[#0d1322]/78 light:border-slate-200/90 light:bg-white/82'
      } ${
        isCompact ? 'px-2 py-1.5' : isMedium ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
      }`}
    >
      <div className="flex items-center gap-2">
        <div
          className={`relative shrink-0 rounded-lg border border-white/10 bg-[#090d16] p-0.5 light:border-slate-200 light:bg-slate-50 ${
            isCompact ? 'h-8 w-8' : isMedium ? 'h-9 w-9' : 'h-10 w-10'
          }`}
        >
          <EnkaImage
            icon={artifact.icon}
            alt={artifact.name}
            eager={eagerImages}
            className="h-full w-full object-contain"
          />
          <span className="absolute -right-1 -bottom-1 rounded bg-[#080b12]/95 px-1 py-0 font-mono text-[9px] font-bold text-slate-200 ring-1 ring-white/15 light:bg-slate-800 light:text-white light:ring-slate-300">
            +{artifact.level}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate text-[10px] font-medium text-slate-400 light:text-slate-500">
              {artifact.name}
              {!isCompact && ` · ${artifact.setName}`}
            </span>
            <div className="flex shrink-0 items-center gap-1">
              {artifact.isOffPiece && (
                <span className="rounded border border-amber-400/40 bg-amber-500/15 px-1 py-0 text-[8px] font-bold tracking-wide text-amber-300 uppercase light:border-amber-400 light:bg-amber-100 light:text-amber-800">
                  Off-Piece
                </span>
              )}
              <span
                className={`rounded border px-1.5 py-0 font-mono text-[9px] font-bold tabular-nums ${getPieceCvBadgeClass(artifact.critValue)}`}
              >
                {artifact.critValue.toFixed(1)} CV
              </span>
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0 font-mono text-[9px] font-semibold text-emerald-300 tabular-nums light:border-emerald-300 light:bg-emerald-50 light:text-emerald-700">
                {pieceRv}% RV
              </span>
            </div>
          </div>

          <div className="mt-0.5 flex items-baseline justify-between gap-2">
            <span
              className={`truncate font-semibold text-slate-200 light:text-slate-700 ${
                isCompact ? 'text-[11px]' : 'text-xs'
              }`}
            >
              {artifact.mainLabel}
            </span>
            <span
              className={`shrink-0 font-mono font-bold text-white tabular-nums light:text-slate-900 ${
                isCompact ? 'text-xs' : 'text-sm'
              }`}
            >
              {artifact.formattedMainValue}
            </span>
          </div>
        </div>
      </div>

      {/* Compact Substats 2x2 Grid (Stats Only) */}
      <div
        className={`grid grid-cols-2 border-t border-white/[0.06] light:border-slate-200/80 ${
          isCompact ? 'mt-1 gap-x-1.5 gap-y-0.5 pt-1' : 'mt-1.5 gap-x-2 gap-y-1 pt-1.5'
        }`}
      >
        {artifact.substats.map((sub) => {
          const isHighlighted = highlightedSet.has(sub.prop);
          return (
            <div
              key={sub.prop}
              className={`flex items-center justify-between gap-1 rounded-md ${
                isCompact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
              } ${
                isHighlighted
                  ? 'bg-amber-500/[0.09] ring-1 ring-amber-400/30 light:bg-amber-50 light:ring-amber-400/60'
                  : 'bg-white/[0.02] light:bg-slate-50 light:ring-1 light:ring-slate-200/70'
              }`}
            >
              <span
                className={`truncate font-medium ${
                  isHighlighted ? 'text-amber-200 light:text-amber-800' : 'text-slate-400 light:text-slate-500'
                }`}
              >
                {sub.shortLabel}
              </span>
              <span className="flex shrink-0 items-center gap-1 font-mono tabular-nums">
                {sub.rollCount > 1 && (
                  <span
                    className={`font-medium text-slate-500 light:text-slate-400 ${
                      isCompact ? 'text-[8px]' : 'text-[9px]'
                    }`}
                  >
                    &times;{sub.rollCount}
                  </span>
                )}
                <span
                  className={`font-semibold ${
                    isHighlighted ? 'text-white light:text-slate-900' : 'text-slate-300 light:text-slate-700'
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
  <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#0f1524]/50 p-4 text-center text-xs text-slate-500 light:border-slate-300 light:bg-slate-50">
    No artifacts equipped on this character.
  </div>
);
