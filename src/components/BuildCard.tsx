import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Crown,
  Download,
  Heart,
  LayoutGrid,
  Loader2,
  Move,
  RotateCcw,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { EnkaPlayerInfo, ParsedCharacterBuild, SplashPosition } from '../types/enka';
import {
  ALL_SUBSTAT_HIGHLIGHT_OPTIONS,
  cleanTalentShortName,
  computeArtifactRvPercent,
  computeBuildRvPercent,
  deriveAvatarFallbackIcon,
  ELEMENT_STYLES,
  getDefaultHighlightedSubstats,
  getPieceCvBadgeClass,
  getTotalCvTier,
} from '../utils/enkaParser';
import {
  type CharacterDetailData,
  fetchCharacterDetails,
  getCachedCharacterDetails,
} from '../services/enkaApi';
import {
  exportElementToLandscapePng,
  getLandscapeCanvasSize,
} from '../utils/pngExport';
import { type AppTheme, DEFAULT_SPLASH_POSITION } from '../utils/storage';
import { EnkaImage } from './EnkaImage';
import { ConstellationStrip } from './ConstellationStrip';
import { DetailInspectorModal, type InspectedTarget } from './DetailInspectorModal';
import { LandscapePngSheet } from './LandscapePngSheet';

interface BuildCardProps {
  build: ParsedCharacterBuild;
  uid: string;
  nickname?: string;
  playerInfo?: EnkaPlayerInfo;
  isLive: boolean;
  theme?: AppTheme;
  hideUid?: boolean;
  highlightedProps: string[];
  splashPosition: SplashPosition;
  onChangeSplashPosition: (pos: SplashPosition) => void;
  onResetSplashPosition: () => void;
  onToggleSubstatHighlight: (prop: string) => void;
  onResetHighlights: () => void;
  onRemoveArchived?: (avatarId: number) => void;
  onOpenMultiPng?: () => void;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export const BuildCard: React.FC<BuildCardProps> = ({
  build,
  uid,
  nickname,
  playerInfo,
  isLive,
  theme = 'dark',
  hideUid = false,
  highlightedProps,
  splashPosition,
  onChangeSplashPosition,
  onResetSplashPosition,
  onToggleSubstatHighlight,
  onResetHighlights,
  onRemoveArchived,
  onOpenMultiPng,
}) => {
  const landscapeExportRef = useRef<HTMLDivElement>(null);
  const leftPaneRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startPos: SplashPosition;
    width: number;
    height: number;
  } | null>(null);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [isRepositioning, setIsRepositioning] = useState(false);
  const [isDraggingArt, setIsDraggingArt] = useState(false);
  const [inspectedTarget, setInspectedTarget] = useState<InspectedTarget | null>(null);
  const [charDetails, setCharDetails] = useState<CharacterDetailData | null>(() =>
    getCachedCharacterDetails(build.avatarId, build.element)
  );

  // Lazily fetch real talent/constellation names & descriptions when viewing a character
  useEffect(() => {
    setInspectedTarget(null);
    const cached = getCachedCharacterDetails(build.avatarId, build.element);
    setCharDetails(cached);
    if (cached) return;

    let cancelled = false;
    fetchCharacterDetails(build.avatarId, build.element).then((res) => {
      if (!cancelled && res) {
        setCharDetails(res);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [build.avatarId, build.element]);

  const highlightedSet = useMemo(() => new Set(highlightedProps), [highlightedProps]);
  const elStyle = ELEMENT_STYLES[build.element];
  const cvTier = getTotalCvTier(build.totalCritValue);
  const totalRv = useMemo(
    () => computeBuildRvPercent(build.artifacts, highlightedSet),
    [build.artifacts, highlightedSet]
  );

  useEffect(() => {
    if (!exporting) return;
    let cancelled = false;
    const runExport = async () => {
      try {
        if (!landscapeExportRef.current) return;
        await fetchCharacterDetails(build.avatarId, build.element).then((res) => {
          if (!cancelled && res) setCharDetails(res);
        });
        const { width, height } = getLandscapeCanvasSize(1);
        const safeName = build.name.replace(/[^a-zA-Z0-9_-]+/g, '_');
        await exportElementToLandscapePng(landscapeExportRef.current, {
          width,
          height,
          pixelRatio: 1.5,
          backgroundColor: theme === 'light' ? '#f1f5f9' : '#090d16',
          filename: hideUid ? `GenshinFlex_${safeName}.png` : `GenshinFlex_${safeName}_${uid}.png`,
        });
      } catch (err) {
        if (!cancelled) {
          console.error('[BuildCard] PNG export failed:', err);
          setExportError(
            'PNG export blocked by a cross-origin image in this browser. Try refreshing or check console.'
          );
        }
      } finally {
        if (!cancelled) {
          setExporting(false);
        }
      }
    };
    runExport();
    return () => {
      cancelled = true;
    };
  }, [exporting, build.avatarId, build.element, build.name, uid, theme, hideUid]);

  const handleExportPng = () => {
    if (exporting) return;
    setExportError(null);
    setExporting(true);
  };

  const isCustomPosition =
    Math.abs(splashPosition.x - DEFAULT_SPLASH_POSITION.x) > 0.1 ||
    Math.abs(splashPosition.y - DEFAULT_SPLASH_POSITION.y) > 0.1 ||
    Math.abs(splashPosition.scale - DEFAULT_SPLASH_POSITION.scale) > 0.01;

  const handleArtPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isRepositioning || e.button !== 0) return;
    const rect = leftPaneRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPos: splashPosition,
      width: rect.width,
      height: rect.height,
    };
    setIsDraggingArt(true);
  };

  const handleArtPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dxPct = ((e.clientX - drag.startClientX) / drag.width) * 100;
    const dyPct = ((e.clientY - drag.startClientY) / drag.height) * 100;

    onChangeSplashPosition({
      ...drag.startPos,
      x: Number(clamp(drag.startPos.x + dxPct, -60, 60).toFixed(2)),
      y: Number(clamp(drag.startPos.y + dyPct, -60, 60).toFixed(2)),
    });
  };

  const handleArtPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStateRef.current = null;
    setIsDraggingArt(false);
  };

  const defaultHighlights = useMemo(() => getDefaultHighlightedSubstats(build), [build]);
  const isCustomHighlights =
    defaultHighlights.length !== highlightedProps.length ||
    defaultHighlights.some((p) => !highlightedSet.has(p));

  return (
    <section className="space-y-4">
      {/* Customization & Export Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#0f1420]/85 px-4 py-3 backdrop-blur-xl xl:flex-row xl:items-center light:border-slate-200 light:bg-white/95 light:shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold tracking-wider text-slate-400 uppercase light:text-slate-500">
            RV% Substats:
          </span>
          {ALL_SUBSTAT_HIGHLIGHT_OPTIONS.map((opt) => {
            const active = highlightedSet.has(opt.prop);
            return (
              <button
                key={opt.prop}
                type="button"
                onClick={() => onToggleSubstatHighlight(opt.prop)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-200 light:border-amber-500/50 light:bg-amber-100 light:text-amber-800'
                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200 light:border-slate-200 light:bg-slate-50 light:text-slate-600 light:hover:border-slate-300 light:hover:text-slate-900'
                }`}
              >
                {opt.short}
              </button>
            );
          })}
          {isCustomHighlights && (
            <button
              type="button"
              onClick={onResetHighlights}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 hover:text-slate-200 light:text-slate-500 light:hover:text-slate-800"
              title="Reset to smart defaults"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isLive && onRemoveArchived && (
            <button
              type="button"
              onClick={() => onRemoveArchived(build.avatarId)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 light:border-rose-300 light:bg-rose-50 light:text-rose-700 light:hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Archived Build
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsRepositioning((v) => !v)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              isRepositioning
                ? 'border-sky-400/50 bg-sky-500/20 text-sky-200 light:border-sky-500/50 light:bg-sky-50 light:text-sky-700'
                : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 light:border-slate-300 light:bg-slate-50 light:text-slate-700 light:hover:bg-slate-100'
            }`}
          >
            <Move className="h-3.5 w-3.5" />
            {isRepositioning ? 'Done Adjusting Art' : 'Reposition Art'}
          </button>

          {onOpenMultiPng && (
            <button
              type="button"
              onClick={onOpenMultiPng}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 light:border-indigo-300 light:bg-indigo-50 light:text-indigo-700 light:hover:bg-indigo-100"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Multi-Build PNG (1–4)
            </button>
          )}

          <button
            type="button"
            disabled={exporting}
            onClick={handleExportPng}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-[0_6px_20px_rgba(56,189,248,0.25)] transition hover:brightness-110 disabled:opacity-50"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {exporting ? 'Rendering Landscape PNG...' : 'Export Landscape PNG'}
          </button>
        </div>
      </div>

      {exportError && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          {exportError}
        </div>
      )}

      {/* Off-screen 16:9 landscape export sheet (mounted while exporting) */}
      {exporting && (
        <div
          className="pointer-events-none fixed top-0 left-[-10000px] z-[-1]"
          aria-hidden="true"
        >
          <LandscapePngSheet
            ref={landscapeExportRef}
            entries={[{ build, highlightedProps, splashPosition }]}
            uid={uid}
            playerInfo={playerInfo}
            hideUid={hideUid}
            theme={theme}
            eagerImages
          />
        </div>
      )}

      {/* Main Interactive Akasha-Style Card */}
      <div
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#090d16] p-4 shadow-[0_24px_90px_rgba(0,0,0,0.7)] sm:p-5 light:border-slate-200 light:bg-slate-100 light:shadow-[0_18px_50px_rgba(15,23,42,0.08)]"
      >
        {/* Subtle Blurred Character Splash Background (10-20% blur) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <EnkaImage
            icon={build.splashIcon}
            fallbackIcon={deriveAvatarFallbackIcon(build.sideIcon)}
            alt=""
            draggable={false}
            className="h-full w-full scale-110 object-cover object-center opacity-45 saturate-125 blur-[6px] light:opacity-35"
          />
          <div className="absolute inset-0 bg-[#090d16]/58 light:bg-white/62" />
        </div>

        {/* Subtle Element Ambient Glow */}
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full opacity-60 blur-3xl light:opacity-45"
          style={{ background: elStyle.glow }}
        />

        <div className="relative grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* LEFT COLUMN: Full-Bleed Character Splash Art Fading Behind Core Info & Talents */}
          <div
            ref={leftPaneRef}
            onPointerDown={isRepositioning ? handleArtPointerDown : undefined}
            onPointerMove={isRepositioning ? handleArtPointerMove : undefined}
            onPointerUp={isRepositioning ? handleArtPointerEnd : undefined}
            onPointerCancel={isRepositioning ? handleArtPointerEnd : undefined}
            className={`relative flex min-h-[430px] flex-col justify-between overflow-hidden rounded-2xl border bg-[#090d16] p-3.5 lg:col-span-4 light:bg-slate-100 ${
              isRepositioning
                ? `touch-none select-none border-sky-400/50 ring-2 ring-sky-400/30 ${
                    isDraggingArt ? 'cursor-grabbing' : 'cursor-grab'
                  }`
                : 'border-white/10 light:border-slate-200'
            }`}
            title={isRepositioning ? 'Drag to reposition character artwork' : undefined}
          >
            {/* Ambient Element Glow Behind Art */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{ background: elStyle.glow }}
            />

            {/* Full-Section Splash Art */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <EnkaImage
                icon={build.splashIcon}
                fallbackIcon={deriveAvatarFallbackIcon(build.sideIcon)}
                alt={build.name}
                draggable={false}
                style={{
                  transform: `translate(${splashPosition.x}%, ${splashPosition.y}%) scale(${splashPosition.scale})`,
                  transformOrigin: 'center center',
                }}
                className="h-full w-full object-cover object-center drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)] will-change-transform light:drop-shadow-[0_10px_20px_rgba(15,23,42,0.25)]"
              />
            </div>

            {/* Gradient Fades Behind Top Header & Bottom Talents */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-40 bg-gradient-to-b from-[#090d16]/90 via-[#090d16]/45 to-transparent light:from-white/95 light:via-white/60" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t from-[#090d16]/95 via-[#090d16]/65 to-transparent light:from-white/95 light:via-white/75" />
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-2/3 bg-gradient-to-r from-[#090d16]/35 via-transparent to-transparent light:from-white/40" />

            {/* Top Meta */}
            <div className="pointer-events-none relative z-20 flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${elStyle.badge}`}
                  >
                    {build.element}
                  </span>
                  <span className="rounded-md border border-white/15 bg-[#090d16]/65 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm tabular-nums light:border-slate-300/80 light:bg-white/85 light:text-slate-900">
                    C{build.constellation}
                  </span>
                  {!isLive && (
                    <span className="rounded-md border border-purple-400/30 bg-purple-500/20 px-2 py-0.5 text-[10px] font-semibold text-purple-200 backdrop-blur-sm light:border-purple-400/40 light:bg-purple-100/90 light:text-purple-700">
                      Archived
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] light:text-slate-900 light:drop-shadow-none">
                  {build.name}
                </h2>
                <p className="text-xs font-medium text-slate-300 drop-shadow tabular-nums light:text-slate-600 light:drop-shadow-none">
                  Lv. {build.level} / {build.maxLevel}
                </p>
              </div>

              <div className="pointer-events-auto flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#090d16]/65 px-2.5 py-1 text-xs font-semibold text-rose-300 backdrop-blur-sm tabular-nums light:border-slate-300/80 light:bg-white/85 light:text-rose-600">
                  <Heart className="h-3.5 w-3.5 fill-rose-400/70 text-rose-400 light:fill-rose-500 light:text-rose-500" />
                  {build.friendship}
                </div>
                {!isRepositioning && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => setIsRepositioning(true)}
                    title="Reposition & zoom character art"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-[#090d16]/65 px-2 py-1 text-[10px] font-semibold text-slate-300 backdrop-blur-sm transition hover:border-sky-400/40 hover:text-white light:border-slate-300/80 light:bg-white/85 light:text-slate-700 light:hover:border-sky-500 light:hover:text-slate-900"
                  >
                    <Move className="h-3 w-3" />
                    Adjust
                  </button>
                )}
                {!isRepositioning && build.constellations && build.constellations.length > 0 && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="pointer-events-auto mt-1"
                  >
                    <ConstellationStrip
                      constellations={build.constellations}
                      names={charDetails?.constellations.map((c) => c.name)}
                      onSelect={(c, idx) =>
                        setInspectedTarget({ kind: 'constellation', idx, constellation: c })
                      }
                      size="lg"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Interactive Reposition & Zoom Controls */}
            {isRepositioning && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="relative z-30 my-auto rounded-2xl border border-sky-400/35 bg-[#090d16]/90 p-3 shadow-2xl backdrop-blur-md light:border-sky-400/50 light:bg-white/95"
              >
                <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-sky-200 light:text-sky-700">
                  <span className="flex items-center gap-1.5">
                    <Move className="h-3.5 w-3.5 text-sky-400 light:text-sky-600" />
                    Drag art to reposition
                  </span>
                  <span className="font-mono text-slate-300 tabular-nums light:text-slate-600">
                    {Math.round(splashPosition.scale * 100)}%
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSplashPosition({
                        ...splashPosition,
                        scale: Number(clamp(splashPosition.scale - 0.1, 0.75, 2.5).toFixed(2)),
                      })
                    }
                    className="cursor-pointer rounded-lg border border-white/10 bg-white/5 p-1 text-slate-300 hover:bg-white/10 hover:text-white light:border-slate-300 light:bg-slate-100 light:text-slate-700 light:hover:bg-slate-200"
                    title="Zoom out"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="range"
                    min="0.75"
                    max="2.5"
                    step="0.02"
                    value={splashPosition.scale}
                    onChange={(e) =>
                      onChangeSplashPosition({
                        ...splashPosition,
                        scale: Number(e.target.value),
                      })
                    }
                    className="h-1.5 flex-1 cursor-pointer accent-sky-500"
                    aria-label="Zoom character artwork"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSplashPosition({
                        ...splashPosition,
                        scale: Number(clamp(splashPosition.scale + 0.1, 0.75, 2.5).toFixed(2)),
                      })
                    }
                    className="cursor-pointer rounded-lg border border-white/10 bg-white/5 p-1 text-slate-300 hover:bg-white/10 hover:text-white light:border-slate-300 light:bg-slate-100 light:text-slate-700 light:hover:bg-slate-200"
                    title="Zoom in"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={!isCustomPosition}
                    onClick={onResetSplashPosition}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 light:border-slate-300 light:bg-slate-100 light:text-slate-700 light:hover:bg-slate-200"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRepositioning(false)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-sky-500 px-3 py-1 text-[11px] font-semibold text-white hover:bg-sky-400"
                  >
                    <Check className="h-3 w-3" />
                    Done
                  </button>
                </div>
              </div>
            )}

            {/* Talent Levels */}
            <div className="pointer-events-none relative z-20 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-slate-300 uppercase drop-shadow light:text-slate-600 light:drop-shadow-none">
                <span>Combat Talents</span>
                <span className="font-mono text-slate-400 light:text-slate-500">
                  {hideUid ? nickname ?? 'Traveler' : `${nickname ? `${nickname} · ` : ''}${uid}`}
                </span>
              </div>
              <div className="pointer-events-auto grid grid-cols-3 gap-2">
                {build.talents.map((talent, idx) => {
                  const labels = ['Normal', 'Skill', 'Burst'];
                  const detailTalent = charDetails?.talents[idx];
                  const shortName = cleanTalentShortName(
                    detailTalent?.name ?? talent.name,
                    labels[idx] ?? `T${idx + 1}`
                  );
                  const fullTitle = detailTalent?.name ?? talent.name ?? labels[idx] ?? 'Talent';
                  return (
                    <button
                      key={talent.id}
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() =>
                        setInspectedTarget({ kind: 'talent', slotIndex: idx, talent })
                      }
                      title={`${fullTitle} — Click for details`}
                      className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#090d16]/75 px-2.5 py-2 text-left backdrop-blur-2xl transition hover:border-sky-400/50 hover:bg-[#090d16]/90 light:border-slate-200/90 light:bg-white/80 light:shadow-xs light:hover:border-sky-400 light:hover:bg-white"
                    >
                      <div className="relative h-8 w-8 shrink-0 rounded-full border border-white/15 bg-slate-900 p-1 light:border-slate-300 light:bg-slate-800">
                        <EnkaImage
                          icon={talent.icon || detailTalent?.icon || ''}
                          alt={fullTitle}
                          className="h-full w-full rounded-full object-contain"
                          fallbackText={shortName.slice(0, 1)}
                          fallbackClassName="rounded-full bg-transparent text-[10px] font-bold text-slate-200"
                        />
                        {talent.isCrowned && (
                          <Crown className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 fill-amber-400 text-amber-300 drop-shadow" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[10px] font-medium text-slate-300 light:text-slate-600">
                          {shortName}
                        </div>
                        <div className="flex items-baseline gap-1 font-mono text-sm font-bold text-white tabular-nums light:text-slate-900">
                          <span className={talent.extraLevel > 0 ? 'text-sky-300 light:text-sky-700' : ''}>
                            {talent.totalLevel}
                          </span>
                          {talent.extraLevel > 0 && (
                            <span className="text-[10px] font-semibold text-sky-400 light:text-sky-600">
                              (+{talent.extraLevel})
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* MIDDLE COLUMN: CV/RV Score, Final Attributes, Weapon & Set Bonuses */}
          <div className="flex flex-col justify-between gap-3 lg:col-span-4">
            {/* CV & RV Hero Badges */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className={`rounded-2xl border p-3 backdrop-blur-2xl ${cvTier.badgeClass}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-wider uppercase opacity-85">
                    Artifact CV
                  </span>
                  <span className="rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-bold uppercase light:bg-white/70">
                    {cvTier.label}
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-2xl font-extrabold tabular-nums">
                  {build.totalCritValue.toFixed(1)}
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/15 p-3 text-emerald-200 backdrop-blur-2xl light:border-emerald-500/35 light:bg-emerald-50/80 light:text-emerald-800">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-wider uppercase opacity-85">
                    Selected RV
                  </span>
                  <Sparkles className="h-3.5 w-3.5 text-emerald-300 light:text-emerald-600" />
                </div>
                <div className="mt-0.5 font-mono text-2xl font-extrabold tabular-nums">
                  {totalRv}%
                </div>
              </div>
            </div>

            {/* Combat Stats Table */}
            <div className="rounded-2xl border border-white/10 bg-[#0f1524]/70 p-3.5 backdrop-blur-2xl light:border-slate-200/90 light:bg-white/75">
              <h3 className="mb-1.5 text-xs font-semibold tracking-wider text-slate-400 uppercase light:text-slate-500">
                Final Attributes
              </h3>
              <div className="divide-y divide-white/[0.06] text-sm light:divide-slate-200/80">
                <StatRow label="Max HP" value={Math.round(build.stats.maxHp).toLocaleString('en-US')} />
                <StatRow label="ATK" value={Math.round(build.stats.atk).toLocaleString('en-US')} />
                <StatRow label="DEF" value={Math.round(build.stats.def).toLocaleString('en-US')} />
                <StatRow label="Elemental Mastery" value={Math.round(build.stats.em).toLocaleString('en-US')} />
                <StatRow label="CRIT Rate" value={`${build.stats.critRate.toFixed(1)}%`} accent="text-sky-300 light:text-sky-700" />
                <StatRow label="CRIT DMG" value={`${build.stats.critDmg.toFixed(1)}%`} accent="text-sky-300 light:text-sky-700" />
                <StatRow label="Energy Recharge" value={`${build.stats.er.toFixed(1)}%`} />
                <StatRow
                  label={build.stats.dmgBonusLabel}
                  value={`${build.stats.dmgBonusValue.toFixed(1)}%`}
                  accent={elStyle.text}
                />
                {build.stats.healingBonus > 0.1 && (
                  <StatRow
                    label="Healing Bonus"
                    value={`${build.stats.healingBonus.toFixed(1)}%`}
                  />
                )}
              </div>
            </div>

            {/* Equipped Weapon Card */}
            {build.weapon && (
              <div className="rounded-2xl border border-white/10 bg-[#0f1524]/70 p-3.5 backdrop-blur-2xl light:border-slate-200/90 light:bg-white/75">
                <div className="flex items-center gap-3">
                  <div className="relative h-14 w-14 shrink-0 rounded-xl border border-amber-400/30 bg-gradient-to-br from-amber-500/15 to-slate-900 p-1.5 light:border-amber-400/50 light:from-amber-100 light:to-slate-200">
                    <EnkaImage
                      icon={build.weapon.icon}
                      alt={build.weapon.name}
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
                    <div className="mt-0.5 text-xs text-slate-400 tabular-nums light:text-slate-500">
                      Lv. {build.weapon.level}/{build.weapon.maxLevel} · {'★'.repeat(build.weapon.rarity)}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-xs text-slate-200 tabular-nums light:border-slate-200 light:bg-white light:text-slate-700">
                        Base ATK {Math.round(build.weapon.baseAtk)}
                      </span>
                      {build.weapon.substatLabel && build.weapon.formattedSubstatValue && (
                        <span className="rounded-md border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 font-mono text-xs text-sky-200 tabular-nums light:border-sky-300 light:bg-sky-50 light:text-sky-700">
                          {build.weapon.substatLabel} {build.weapon.formattedSubstatValue}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Active Artifact Set Bonuses */}
            <div className="rounded-2xl border border-white/10 bg-[#0f1524]/70 p-3.5 backdrop-blur-2xl light:border-slate-200/90 light:bg-white/75">
              <h3 className="mb-1.5 text-xs font-semibold tracking-wider text-slate-400 uppercase light:text-slate-500">
                Active Set Bonuses
              </h3>
              {build.setBonuses.length === 0 ? (
                <p className="text-xs text-slate-500">No active 2pc or 4pc set bonus</p>
              ) : (
                <div className="space-y-1.5">
                  {build.setBonuses.map((bonus) => (
                    <div
                      key={bonus.name}
                      className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 light:border-emerald-300 light:bg-emerald-50 light:text-emerald-800"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400 light:text-emerald-600" />
                        <span className="truncate">{bonus.name}</span>
                      </span>
                      <span className="ml-2 shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[11px] text-emerald-200 light:bg-emerald-100 light:text-emerald-700">
                        {bonus.activePieces}pc
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Compact 5-Piece Artifact Breakdown */}
          <div className="flex flex-col justify-between gap-2 lg:col-span-4">
            {build.artifacts.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#0f1524]/50 p-6 text-center text-sm text-slate-500 light:border-slate-300 light:bg-slate-50">
                No artifacts equipped on this character.
              </div>
            ) : (
              build.artifacts.map((art) => {
                const pieceRv = computeArtifactRvPercent(art, highlightedSet);
                return (
                  <div
                    key={`${art.slot}-${art.itemId}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => setInspectedTarget({ kind: 'artifact', artifact: art })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setInspectedTarget({ kind: 'artifact', artifact: art });
                      }
                    }}
                    title={`${art.name} · ${art.setName} — Click for roll & set details`}
                    className={`cursor-pointer rounded-xl border px-3 py-2 backdrop-blur-2xl transition ${
                      art.isOffPiece
                        ? 'border-amber-400/35 bg-[#0f1524]/75 ring-1 ring-amber-400/15 hover:border-amber-400/60 light:border-amber-400/75 light:bg-amber-50/45 light:ring-amber-300/40'
                        : 'border-white/10 bg-[#0f1524]/70 hover:border-sky-400/40 light:border-slate-200/90 light:bg-white/75 light:hover:border-sky-400'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {/* Artifact Icon & Main Stat */}
                      <div className="relative h-11 w-11 shrink-0 rounded-lg border border-white/10 bg-[#090d16] p-0.5 light:border-slate-200 light:bg-white">
                        <EnkaImage
                          icon={art.icon}
                          alt={art.name}
                          className="h-full w-full object-contain"
                        />
                        <span className="absolute -right-1 -bottom-1 rounded bg-[#080b12]/95 px-1 py-0 font-mono text-[9px] font-bold text-slate-200 ring-1 ring-white/15 light:bg-slate-800 light:text-white light:ring-slate-300">
                          +{art.level}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[11px] font-medium text-slate-400 light:text-slate-500" title={art.slotLabel}>
                            {art.name} · {art.setName}
                          </span>
                          <div className="flex shrink-0 items-center gap-1">
                            {art.isOffPiece && (
                              <span className="rounded-md border border-amber-400/40 bg-amber-500/15 px-1.5 py-0 text-[9px] font-bold tracking-wide text-amber-300 uppercase light:border-amber-400 light:bg-amber-100 light:text-amber-800">
                                Off-Piece
                              </span>
                            )}
                            <span
                              className={`rounded-md border px-1.5 py-0 font-mono text-[10px] font-bold tabular-nums ${getPieceCvBadgeClass(art.critValue)}`}
                            >
                              {art.critValue.toFixed(1)} CV
                            </span>
                            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0 font-mono text-[10px] font-semibold text-emerald-300 tabular-nums light:border-emerald-300 light:bg-emerald-50 light:text-emerald-700">
                              {pieceRv}% RV
                            </span>
                          </div>
                        </div>

                        <div className="mt-0.5 flex items-baseline justify-between">
                          <span className="truncate text-xs font-semibold text-slate-200 light:text-slate-700">
                            {art.mainLabel}
                          </span>
                          <span className="font-mono text-sm font-bold text-white tabular-nums light:text-slate-900">
                            {art.formattedMainValue}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Compact Substats (Stats Only) */}
                    <div className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-1 border-t border-white/[0.06] pt-1.5 light:border-slate-200/80">
                      {art.substats.map((sub) => {
                        const isHighlighted = highlightedSet.has(sub.prop);
                        return (
                          <button
                            key={sub.prop}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleSubstatHighlight(sub.prop);
                            }}
                            title={
                              sub.rolls.length > 0
                                ? `Rolls: ${sub.rolls.map((r) => `${r.percent}%`).join(' + ')} (Click to toggle RV highlight)`
                                : 'Click to toggle RV highlight'
                            }
                            className={`flex cursor-pointer items-center justify-between gap-1 rounded-md px-2 py-0.5 text-left text-[11px] transition ${
                              isHighlighted
                                ? 'bg-amber-500/[0.09] ring-1 ring-amber-400/30 light:bg-amber-50 light:ring-amber-400/60'
                                : 'bg-white/[0.02] hover:bg-white/[0.05] light:bg-white light:ring-1 light:ring-slate-200/80 light:hover:bg-slate-100'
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
                                <span className="text-[9px] font-medium text-slate-500 light:text-slate-400">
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
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
      <DetailInspectorModal
        target={inspectedTarget}
        build={build}
        highlightedSet={highlightedSet}
        charDetails={charDetails}
        onCharDetailsLoaded={setCharDetails}
        onClose={() => setInspectedTarget(null)}
      />
    </section>
  );
};

const StatRow: React.FC<{ label: string; value: string; accent?: string }> = ({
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
