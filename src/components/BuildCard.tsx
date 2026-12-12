import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Crown,
  Download,
  Handshake,
  LayoutGrid,
  Loader2,
  Move,
  Puzzle,
  RotateCcw,
  SlidersHorizontal,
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
  getRarityFrameClass,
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
  const [showSubstatsMobile, setShowSubstatsMobile] = useState(false);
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
          backgroundColor: theme === 'light' ? '#f3eee4' : '#0b0e18',
          filename: hideUid ? `Inteyvat_${safeName}.png` : `Inteyvat_${safeName}_${uid}.png`,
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

  const highlightedLabels = useMemo(
    () =>
      ALL_SUBSTAT_HIGHLIGHT_OPTIONS.filter((opt) => highlightedSet.has(opt.prop))
        .map((opt) => opt.short)
        .join(' · '),
    [highlightedSet]
  );

  return (
    <section className="space-y-3">
      {exportError && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 light:border-amber-300 light:bg-amber-50 light:text-amber-800">
          {exportError}
        </div>
      )}

      {/* Off-screen landscape export sheet (mounted while exporting) */}
      {exporting && (
        <div
          style={{ width: `${getLandscapeCanvasSize(1).width}px` }}
          className="pointer-events-none fixed top-0 left-[-10000px] z-[-1] max-w-none"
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

      {/* Main Interactive Akasha-Style Card with Integrated Control Header */}
      <div
        className="relative overflow-hidden rounded-3xl border border-[#d3bc8e]/20 bg-[#0b0e18] shadow-[0_24px_90px_rgba(0,0,0,0.7)] light:border-[#a6844a]/30 light:bg-[#f3eee4] light:shadow-[0_18px_50px_rgba(68,52,24,0.12)]"
      >
        {/* Subtle Blurred Character Splash Background (10-20% blur) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <EnkaImage
            icon={build.splashIcon}
            fallbackIcon={deriveAvatarFallbackIcon(build.sideIcon)}
            alt=""
            draggable={false}
            className="h-full w-full scale-110 object-cover object-center opacity-45 saturate-125 blur-[6px] light:opacity-30"
          />
          <div className="absolute inset-0 bg-[#0b0e18]/60 light:bg-[#f6f1e7]/70" />
        </div>

        {/* Subtle Element Ambient Glow */}
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full opacity-60 blur-3xl light:opacity-45"
          style={{ background: elStyle.glow }}
        />

        {/* Integrated Card Action & Customization Bar */}
        <div className="relative z-20 space-y-2 border-b border-[#d3bc8e]/14 bg-[#0b0e18]/75 px-3.5 py-2.5 backdrop-blur-xl sm:px-5 sm:py-3 light:border-[#a6844a]/22 light:bg-[#fbf8f2]/82">
          <div className="flex items-center justify-between gap-2">
            {/* Mobile collapsible RV% Substats summary pill */}
            <button
              type="button"
              onClick={() => setShowSubstatsMobile((v) => !v)}
              className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#d3bc8e]/18 bg-[#d3bc8e]/8 px-2.5 py-1.5 text-xs sm:hidden light:border-[#a6844a]/25 light:bg-[#f3eee4]/90"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[#e8d5ad] light:text-[#9a7128]" />
                <span className="shrink-0 font-semibold tracking-wider text-[#a8a095] uppercase light:text-[#6b6459]">
                  RV%:
                </span>
                <span className="truncate font-semibold text-[#f3e6cc] light:text-[#6e4c14]">
                  {highlightedLabels || 'None'}
                </span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-[#a8a095] transition-transform duration-200 light:text-[#6b6459] ${
                  showSubstatsMobile ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Desktop inline RV% Substats chips */}
            <div className="hidden flex-wrap items-center gap-1.5 sm:flex">
              <span className="mr-1 text-[11px] font-semibold tracking-wider text-[#a8a095] uppercase light:text-[#6b6459]">
                RV% Substats:
              </span>
              {ALL_SUBSTAT_HIGHLIGHT_OPTIONS.map((opt) => {
                const active = highlightedSet.has(opt.prop);
                return (
                  <button
                    key={opt.prop}
                    type="button"
                    onClick={() => onToggleSubstatHighlight(opt.prop)}
                    className={`cursor-pointer rounded-lg border px-2 py-0.5 text-xs font-medium transition ${active
                      ? 'border-[#d3bc8e]/50 bg-[#d3bc8e]/20 text-[#f3e6cc] light:border-[#b69049]/55 light:bg-[#efe4cc] light:text-[#6e4c14]'
                      : 'border-[#d3bc8e]/14 bg-[#d3bc8e]/[0.04] text-[#a8a095] hover:border-[#d3bc8e]/30 hover:text-[#ece5d8] light:border-[#a6844a]/22 light:bg-[#f3eee4]/80 light:text-[#6b6459] light:hover:border-[#a6844a]/40 light:hover:text-[#2d3345]'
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
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-xs text-[#a8a095] hover:text-[#ece5d8] light:text-[#6b6459] light:hover:text-[#2d3345]"
                  title="Reset to smart defaults"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>

            {/* Right Actions */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {!isLive && onRemoveArchived && (
                <button
                  type="button"
                  onClick={() => onRemoveArchived(build.avatarId)}
                  title="Remove Archived Build"
                  aria-label="Remove Archived Build"
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 sm:px-3 sm:py-1.5 light:border-rose-300 light:bg-rose-50 light:text-rose-700 light:hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Remove Archived</span>
                </button>
              )}

              {onOpenMultiPng && (
                <button
                  type="button"
                  onClick={onOpenMultiPng}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#d3bc8e]/30 bg-[#d3bc8e]/12 px-2.5 py-1.5 text-xs font-semibold text-[#f3e6cc] transition hover:bg-[#d3bc8e]/20 sm:px-3 light:border-[#a6844a]/35 light:bg-[#efe4cc]/80 light:text-[#6e4c14] light:hover:bg-[#e7d6b3]"
                >
                  <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                  Team PNG
                </button>
              )}

              <button
                type="button"
                disabled={exporting}
                onClick={handleExportPng}
                title={exporting ? 'Rendering Landscape PNG...' : 'Export Landscape PNG'}
                aria-label={exporting ? 'Rendering Landscape PNG...' : 'Export Landscape PNG'}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-[#e6d5b2] to-[#caa96c] text-[#231d12] shadow-[0_6px_18px_rgba(211,188,142,0.25)] transition hover:brightness-105 disabled:opacity-50 light:from-[#b98c3b] light:to-[#9a7128] light:text-[#fffaf0] light:shadow-[0_6px_16px_rgba(166,124,52,0.24)]"
              >
                {exporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile Expanded RV% Substats Chips */}
          {showSubstatsMobile && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 sm:hidden">
              {ALL_SUBSTAT_HIGHLIGHT_OPTIONS.map((opt) => {
                const active = highlightedSet.has(opt.prop);
                return (
                  <button
                    key={opt.prop}
                    type="button"
                    onClick={() => onToggleSubstatHighlight(opt.prop)}
                    className={`cursor-pointer rounded-lg border px-2 py-1 text-xs font-medium transition ${active
                      ? 'border-[#d3bc8e]/50 bg-[#d3bc8e]/20 text-[#f3e6cc] light:border-[#b69049]/55 light:bg-[#efe4cc] light:text-[#6e4c14]'
                      : 'border-[#d3bc8e]/14 bg-[#d3bc8e]/[0.04] text-[#a8a095] hover:border-[#d3bc8e]/30 hover:text-[#ece5d8] light:border-[#a6844a]/22 light:bg-[#f3eee4]/80 light:text-[#6b6459] light:hover:border-[#a6844a]/40 light:hover:text-[#2d3345]'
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
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#a8a095] hover:text-[#ece5d8] light:text-[#6b6459] light:hover:text-[#2d3345]"
                  title="Reset to smart defaults"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
          )}
        </div>

        <div className="relative grid grid-cols-1 gap-4 p-3.5 sm:p-5 lg:grid-cols-12">
          {/* LEFT COLUMN: Full-Bleed Character Splash Art Fading Behind Core Info & Talents */}
          <div
            ref={leftPaneRef}
            onPointerDown={isRepositioning ? handleArtPointerDown : undefined}
            onPointerMove={isRepositioning ? handleArtPointerMove : undefined}
            onPointerUp={isRepositioning ? handleArtPointerEnd : undefined}
            onPointerCancel={isRepositioning ? handleArtPointerEnd : undefined}
            className={`relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-2xl border bg-[#0b0e18] p-3.5 sm:min-h-[430px] lg:col-span-4 light:bg-[#f3eee4] ${isRepositioning
              ? `touch-none select-none border-[#d3bc8e]/70 ring-2 ring-[#d3bc8e]/35 ${isDraggingArt ? 'cursor-grabbing' : 'cursor-grab'
              }`
              : 'border-[#d3bc8e]/16 light:border-[#a6844a]/25'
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
                className="h-full w-full object-cover object-center drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)] will-change-transform light:drop-shadow-[0_10px_20px_rgba(68,52,24,0.22)]"
              />
            </div>

            {/* Gradient Fades Behind Top Header & Bottom Talents */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-40 bg-gradient-to-b from-[#0b0e18]/90 via-[#0b0e18]/45 to-transparent light:from-[#f6f1e7]/95 light:via-[#f6f1e7]/60" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-52 bg-gradient-to-t from-[#0b0e18]/95 via-[#0b0e18]/72 to-transparent light:from-[#f6f1e7]/95 light:via-[#f6f1e7]/80" />
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-2/3 bg-gradient-to-r from-[#0b0e18]/35 via-transparent to-transparent light:from-[#f6f1e7]/40" />

            {/* Top Meta */}
            <div className="pointer-events-none relative z-20 flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${elStyle.badge}`}
                  >
                    {build.element}
                  </span>
                  <span className="rounded-md border border-[#d3bc8e]/22 bg-[#0b0e18]/70 px-2 py-0.5 text-[11px] font-bold text-[#f3ece0] backdrop-blur-sm tabular-nums light:border-[#a6844a]/30 light:bg-[#fbf8f2]/90 light:text-[#2d3345]">
                    C{build.constellation}
                  </span>
                  {!isLive && (
                    <span className="rounded-md border border-[#a27bd6]/40 bg-[#a27bd6]/20 px-2 py-0.5 text-[10px] font-semibold text-[#dfcaf9] backdrop-blur-sm light:border-[#8e63c7]/40 light:bg-[#efe6fa] light:text-[#5b3191]">
                      Archived
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#f8f3e8] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] light:text-[#2d3345] light:drop-shadow-none">
                  {build.name}
                </h2>
                <p className="text-xs font-medium text-[#ded5c4] drop-shadow tabular-nums light:text-[#5c5549] light:drop-shadow-none">
                  Lv. {build.level} / {build.maxLevel}
                </p>
              </div>

              <div className="pointer-events-auto flex flex-col items-end gap-1.5">
                <div
                  title={`Friendship Level ${build.friendship}`}
                  className="flex items-center gap-1.5 rounded-lg border border-[#d3bc8e]/22 bg-[#0b0e18]/70 px-2.5 py-1 text-xs font-semibold text-[#f3e6cc] backdrop-blur-sm tabular-nums light:border-[#a6844a]/30 light:bg-[#fbf8f2]/90 light:text-[#785414]"
                >
                  <Handshake className="h-3.5 w-3.5 text-[#e8d5ad] light:text-[#9a7128]" />
                  {build.friendship}
                </div>
                {!isRepositioning && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => setIsRepositioning(true)}
                    title="Reposition & zoom character art"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#d3bc8e]/22 bg-[#0b0e18]/70 px-2 py-1 text-[10px] font-semibold text-[#ded5c4] backdrop-blur-sm transition hover:border-[#d3bc8e]/50 hover:text-[#f8f3e8] light:border-[#a6844a]/30 light:bg-[#fbf8f2]/90 light:text-[#4c453a] light:hover:border-[#9a7128] light:hover:text-[#2d3345]"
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
                className="relative z-30 my-auto rounded-2xl border border-[#d3bc8e]/45 bg-[#121726]/92 p-3 shadow-2xl backdrop-blur-md light:border-[#a6844a]/45 light:bg-[#fbf8f2]/95"
              >
                <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#e8d5ad] light:text-[#785414]">
                  <span className="flex items-center gap-1.5">
                    <Move className="h-3.5 w-3.5 text-[#e8d5ad] light:text-[#9a7128]" />
                    Drag art to reposition
                  </span>
                  <span className="font-mono text-[#ded5c4] tabular-nums light:text-[#5c5549]">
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
                    className="cursor-pointer rounded-lg border border-[#d3bc8e]/20 bg-[#d3bc8e]/10 p-1 text-[#ded5c4] hover:bg-[#d3bc8e]/20 hover:text-[#f3ece0] light:border-[#a6844a]/28 light:bg-[#f3eee4] light:text-[#4c453a] light:hover:bg-[#e5dccb]"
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
                    className="h-1.5 flex-1 cursor-pointer accent-[#d3bc8e] light:accent-[#b98c3b]"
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
                    className="cursor-pointer rounded-lg border border-[#d3bc8e]/20 bg-[#d3bc8e]/10 p-1 text-[#ded5c4] hover:bg-[#d3bc8e]/20 hover:text-[#f3ece0] light:border-[#a6844a]/28 light:bg-[#f3eee4] light:text-[#4c453a] light:hover:bg-[#e5dccb]"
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
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#d3bc8e]/20 bg-[#d3bc8e]/10 px-2.5 py-1 text-[11px] font-medium text-[#ded5c4] hover:bg-[#d3bc8e]/20 disabled:cursor-not-allowed disabled:opacity-40 light:border-[#a6844a]/28 light:bg-[#f3eee4] light:text-[#4c453a] light:hover:bg-[#e5dccb]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRepositioning(false)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-[#e6d5b2] to-[#caa96c] px-3 py-1 text-[11px] font-bold text-[#231d12] hover:brightness-105 light:from-[#b98c3b] light:to-[#9a7128] light:text-[#fffaf0]"
                  >
                    <Check className="h-3 w-3" />
                    Done
                  </button>
                </div>
              </div>
            )}

            {/* Bottom Overlay: Artifact Values (CV/RV) & Active Set Bonuses */}
            <div className="pointer-events-auto relative z-20 space-y-2.5">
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

              {/* Active Artifact Set Bonuses */}
              <div className="rounded-2xl border border-[#d3bc8e]/16 bg-[#0b0e18]/78 p-3 backdrop-blur-2xl light:border-[#a6844a]/25 light:bg-[#fbf8f2]/88">
                <h3 className="mb-1.5 text-[11px] font-semibold tracking-wider text-[#a8a095] uppercase light:text-[#6b6459]">
                  Active Set Bonuses
                </h3>
                {build.setBonuses.length === 0 ? (
                  <p className="text-xs text-[#9c9487]">No active 2pc or 4pc set bonus</p>
                ) : (
                  <div className="space-y-1.5">
                    {build.setBonuses.map((bonus) => (
                      <button
                        key={bonus.name}
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => setInspectedTarget({ kind: 'setBonus', setBonus: bonus })}
                        title={`${bonus.name} (${bonus.activePieces}pc) — Click for set bonus details`}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-left text-xs font-semibold text-emerald-300 transition hover:border-emerald-400/60 hover:bg-emerald-500/15 light:border-emerald-400/50 light:bg-emerald-50/90 light:text-emerald-800 light:hover:border-emerald-500 light:hover:bg-emerald-100/80"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400 light:text-emerald-700" />
                          <span className="truncate">{bonus.name}</span>
                        </span>
                        <span className="ml-2 shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[11px] text-emerald-200 light:bg-emerald-100 light:text-emerald-800">
                          {bonus.activePieces}pc
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* MIDDLE COLUMN: Equipped Weapon, Final Attributes & Talent Levels */}
          <div className="flex flex-col justify-between gap-3 lg:col-span-4">
            {/* Equipped Weapon Card */}
            {build.weapon && (() => {
              const weaponRarity = getRarityFrameClass(build.weapon.rarity);
              return (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setInspectedTarget({ kind: 'weapon', weapon: build.weapon! })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setInspectedTarget({ kind: 'weapon', weapon: build.weapon! });
                    }
                  }}
                  title={`${build.weapon.name} — Click for passive & weapon details`}
                  className="cursor-pointer rounded-2xl border border-[#d3bc8e]/16 bg-[#111624]/75 p-3.5 backdrop-blur-2xl transition hover:border-[#d3bc8e]/45 light:border-[#a6844a]/25 light:bg-[#fbf8f2]/85 light:hover:border-[#b98c3b]"
                >
                  <div className="flex items-center gap-3">
                    <div className={`relative h-14 w-14 shrink-0 rounded-xl border p-1.5 ${weaponRarity.frame}`}>
                      <EnkaImage
                        icon={build.weapon.icon}
                        alt={build.weapon.name}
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
                      <div className="mt-0.5 text-xs text-[#a8a095] tabular-nums light:text-[#6b6459]">
                        Lv. {build.weapon.level}/{build.weapon.maxLevel} · {'★'.repeat(build.weapon.rarity)}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className="rounded-md border border-[#d3bc8e]/16 bg-[#d3bc8e]/8 px-2 py-0.5 font-mono text-xs text-[#ece5d8] tabular-nums light:border-[#a6844a]/22 light:bg-[#f3eee4] light:text-[#3d362c]">
                          Base ATK {Math.round(build.weapon.baseAtk)}
                        </span>
                        {build.weapon.substatLabel && build.weapon.formattedSubstatValue && (
                          <span className="rounded-md border border-[#58d5f7]/30 bg-[#58d5f7]/10 px-2 py-0.5 font-mono text-xs text-[#8ee7ff] tabular-nums light:border-[#1889ad]/35 light:bg-[#e4f5fb] light:text-[#0c5d78]">
                            {build.weapon.substatLabel} {build.weapon.formattedSubstatValue}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Combat Stats Table */}
            <div className="rounded-2xl border border-[#d3bc8e]/16 bg-[#111624]/75 p-3.5 backdrop-blur-2xl light:border-[#a6844a]/25 light:bg-[#fbf8f2]/85">
              <h3 className="mb-1.5 text-xs font-semibold tracking-wider text-[#a8a095] uppercase light:text-[#6b6459]">
                Final Attributes
              </h3>
              <div className="divide-y divide-[#d3bc8e]/10 text-sm light:divide-[#a6844a]/16">
                <StatRow label="Max HP" value={Math.round(build.stats.maxHp).toLocaleString('en-US')} />
                <StatRow label="ATK" value={Math.round(build.stats.atk).toLocaleString('en-US')} />
                <StatRow label="DEF" value={Math.round(build.stats.def).toLocaleString('en-US')} />
                <StatRow label="Elemental Mastery" value={Math.round(build.stats.em).toLocaleString('en-US')} />
                <StatRow label="CRIT Rate" value={`${build.stats.critRate.toFixed(1)}%`} accent="text-[#8ee7ff] light:text-[#0c5d78]" />
                <StatRow label="CRIT DMG" value={`${build.stats.critDmg.toFixed(1)}%`} accent="text-[#8ee7ff] light:text-[#0c5d78]" />
                <StatRow label="Energy Recharge" value={`${build.stats.er.toFixed(1)}%`} />
                <StatRow
                  label={build.stats.dmgBonusLabel}
                  value={`${build.stats.dmgBonusValue.toFixed(1)}%`}
                  accent={build.stats.dmgBonusValue > 0.05 ? elStyle.text : undefined}
                />
                {build.stats.healingBonus > 0.1 && (
                  <StatRow
                    label="Healing Bonus"
                    value={`${build.stats.healingBonus.toFixed(1)}%`}
                  />
                )}
              </div>
            </div>

            {/* Combat Talents */}
            <div className="rounded-2xl border border-[#d3bc8e]/16 bg-[#111624]/75 p-3.5 backdrop-blur-2xl light:border-[#a6844a]/25 light:bg-[#fbf8f2]/85">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold tracking-wider text-[#a8a095] uppercase light:text-[#6b6459]">
                <span>Combat Talents</span>
                <span className="font-mono text-[11px] text-[#9c9487] light:text-[#7a7264]">
                  {hideUid ? nickname ?? 'Traveler' : `${nickname ? `${nickname} · ` : ''}${uid}`}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {build.talents.map((talent, idx) => {
                  const labels = ['Normal', 'Skill', 'Burst'];
                  const genericLabel = labels[idx] ?? `T${idx + 1}`;
                  const detailTalent = charDetails?.talents[idx];
                  const shortName = cleanTalentShortName(
                    detailTalent?.name ?? talent.name,
                    genericLabel
                  );
                  const fullTitle = detailTalent?.name ?? talent.name ?? genericLabel;
                  return (
                    <button
                      key={talent.id}
                      type="button"
                      onClick={() =>
                        setInspectedTarget({ kind: 'talent', slotIndex: idx, talent })
                      }
                      title={`${fullTitle} — Click for details`}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/65 px-2.5 py-1.5 text-left transition hover:border-[#d3bc8e]/45 hover:bg-[#0b0e18]/90 light:border-[#a6844a]/22 light:bg-[#fbf8f2] light:hover:border-[#b98c3b]"
                    >
                      <div
                        className={`relative h-8 w-8 shrink-0 rounded-full border p-1 ${talent.isCrowned
                          ? 'border-[#e2ad54]/80 bg-gradient-to-br from-[#d99b43]/35 via-[#e2ad54]/15 to-[#121726] shadow-[0_0_14px_rgba(226,173,84,0.5)] ring-1 ring-[#e2ad54]/40 light:border-[#c9872b] light:from-[#f3d59b] light:via-[#e8c36e] light:to-[#2d3345] light:shadow-[0_0_12px_rgba(201,135,43,0.4)]'
                          : 'border-[#d3bc8e]/22 bg-[#1a2033] light:border-[#a6844a]/35 light:bg-[#2d3345]'
                          }`}
                      >
                        <EnkaImage
                          icon={talent.icon || detailTalent?.icon || ''}
                          alt={fullTitle}
                          className="h-full w-full rounded-full object-contain"
                          fallbackText={shortName.slice(0, 1)}
                          fallbackClassName="rounded-full bg-transparent text-[10px] font-bold text-[#f3ece0]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold leading-tight text-[#f3ece0] light:text-[#2d3345]">
                          {shortName}
                        </div>
                        <div className="mt-0.5 truncate text-[10px] font-medium leading-tight text-[#a8a095] light:text-[#6b6459]">
                          {genericLabel}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {talent.isCrowned && (
                          <Crown
                            className="h-4 w-4 shrink-0 fill-[#f3ca7a] text-[#e2ad54] drop-shadow light:fill-[#d99b43] light:text-[#b87b22]"
                            aria-label="Crowned talent"
                          />
                        )}
                        <div
                          className={`shrink-0 whitespace-nowrap rounded-lg border px-2 py-0.5 font-mono text-xs font-extrabold tabular-nums ${talent.extraLevel > 0
                            ? 'border-[#58d5f7]/65 bg-[#58d5f7]/15 text-[#8ee7ff] shadow-[0_0_12px_rgba(88,213,247,0.42)] ring-1 ring-[#58d5f7]/35 light:border-[#1889ad] light:bg-[#e0f6fc] light:text-[#0c5d78] light:shadow-[0_0_10px_rgba(24,137,173,0.28)] light:ring-[#1889ad]/30'
                            : talent.isCrowned
                              ? 'border-[#e2ad54]/45 bg-[#d99b43]/18 text-[#f3ca7a] light:border-[#c9872b]/45 light:bg-[#f3d59b]/50 light:text-[#7d4e0d]'
                              : 'border-[#d3bc8e]/16 bg-[#d3bc8e]/8 text-[#f3ece0] light:border-[#a6844a]/22 light:bg-[#f3eee4] light:text-[#2d3345]'
                            }`}
                        >
                          Lvl. {talent.totalLevel}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Compact 5-Piece Artifact Breakdown */}
          <div className="flex flex-col justify-between gap-2 lg:col-span-4">
            {build.artifacts.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-[#d3bc8e]/18 bg-[#111624]/55 p-6 text-center text-sm text-[#9c9487] light:border-[#a6844a]/30 light:bg-[#fbf8f2]">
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
                    className={`cursor-pointer rounded-xl border px-3 py-2 backdrop-blur-2xl transition ${art.isOffPiece
                      ? 'border-[#d3bc8e]/45 bg-[#141a2b]/82 ring-1 ring-[#d3bc8e]/20 hover:border-[#d3bc8e]/70 light:border-[#b69049]/65 light:bg-[#f5ebd8]/75 light:ring-[#b69049]/30'
                      : 'border-[#d3bc8e]/16 bg-[#111624]/75 hover:border-[#d3bc8e]/40 light:border-[#a6844a]/25 light:bg-[#fbf8f2]/85 light:hover:border-[#b98c3b]'
                      }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {/* Artifact Icon & Main Stat */}
                      <div className="relative h-11 w-11 shrink-0 rounded-lg border border-[#d3bc8e]/18 bg-[#0b0e18] p-0.5 light:border-[#a6844a]/25 light:bg-[#fbf8f2]">
                        <EnkaImage
                          icon={art.icon}
                          alt={art.name}
                          className="h-full w-full object-contain"
                        />
                        <span className="absolute -right-1 -bottom-1 rounded bg-[#0b0e18]/95 px-1 py-0 font-mono text-[9px] font-bold text-[#ece5d8] ring-1 ring-[#d3bc8e]/22 light:bg-[#2d3345] light:text-[#fbf8f2] light:ring-[#a6844a]/35">
                          +{art.level}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="mr-3 truncate text-[11px] font-semibold leading-tight text-[#ece5d8] light:text-[#2d3345]" title={art.slotLabel}>
                            {art.name}
                          </span>
                          <div className="flex shrink-0 items-center gap-1">
                            <span
                              className={`whitespace-nowrap rounded-md border px-1.5 py-0 font-mono text-[10px] font-bold tabular-nums ${getPieceCvBadgeClass(art.critValue)}`}
                            >
                              {art.critValue.toFixed(1)} CV
                            </span>
                            <span className="whitespace-nowrap rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0 font-mono text-[10px] font-semibold text-emerald-300 tabular-nums light:border-emerald-400/50 light:bg-emerald-50 light:text-emerald-800">
                              {pieceRv}% RV
                            </span>
                          </div>
                        </div>

                        <div className="mt-0.5 flex items-center gap-1.5 min-w-0">
                          <span className="truncate text-[10px] font-medium leading-tight text-[#a8a095] light:text-[#6b6459]">
                            {art.setName}
                          </span>
                          {art.isOffPiece && (
                            <span
                              title="Off-Piece (4pc + 1)"
                              className="inline-flex shrink-0 items-center text-[#e8d5ad] light:text-[#9a7128]"
                            >
                              <Puzzle className="h-3 w-3" />
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex items-baseline justify-between">
                          <span className="truncate text-xs font-semibold text-[#ded5c4] light:text-[#3d362c]">
                            {art.mainLabel}
                          </span>
                          <span className="font-mono text-sm font-bold text-[#f3ece0] tabular-nums light:text-[#2d3345]">
                            {art.formattedMainValue}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Single-Line 4-Substat Row */}
                    <div className="mt-1.5 grid grid-cols-2 gap-1 border-t border-[#d3bc8e]/10 pt-1.5 sm:grid-cols-4 light:border-[#a6844a]/16">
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
                            className={`flex cursor-pointer items-center justify-between gap-0.5 rounded-md px-1.5 py-0.5 text-left text-[10px] transition ${isHighlighted
                              ? 'bg-[#d3bc8e]/[0.12] ring-1 ring-[#d3bc8e]/35 light:bg-[#efe4cc]/80 light:ring-[#b69049]/50'
                              : 'bg-[#d3bc8e]/[0.03] hover:bg-[#d3bc8e]/[0.08] light:bg-[#f3eee4]/80 light:ring-1 light:ring-[#a6844a]/18 light:hover:bg-[#ebe4d5]'
                              }`}
                          >
                            <span
                              className={`min-w-[26px] shrink-0 truncate font-medium ${isHighlighted ? 'text-[#f3e6cc] light:text-[#6e4c14]' : 'text-[#cbc3b4] light:text-[#5c5549]'
                                }`}
                            >
                              {sub.shortLabel}
                            </span>
                            <span className="flex min-w-0 flex-1 items-center justify-end gap-0.5 font-mono tabular-nums">
                              {sub.rollCount > 1 ? (
                                <span className="w-[18px] shrink-0 rounded border border-[#d3bc8e]/20 bg-[#d3bc8e]/10 py-0 text-center text-[8px] font-semibold text-[#ded5c4] light:border-[#a6844a]/30 light:bg-[#e8e0cf] light:text-[#4c453a]">
                                  &times;{sub.rollCount}
                                </span>
                              ) : (
                                <span className="w-[18px] shrink-0" aria-hidden="true" />
                              )}
                              <span
                                className={`shrink-0 whitespace-nowrap text-right font-semibold ${isHighlighted ? 'text-[#f8f3e8] light:text-[#2d3345]' : 'text-[#ded5c4] light:text-[#3d362c]'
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
    <span className="text-xs font-medium text-[#a8a095] light:text-[#6b6459]">{label}</span>
    <span className={`font-mono text-sm font-bold tabular-nums ${accent ?? 'text-[#f3ece0] light:text-[#2d3345]'}`}>
      {value}
    </span>
  </div>
);
