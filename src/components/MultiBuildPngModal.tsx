import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import type {
  EnkaPlayerInfo,
  ParsedCharacterBuild,
  SplashPosition,
} from '../types/enka';
import { deriveAvatarFallbackIcon, ELEMENT_STYLES } from '../utils/enkaParser';
import { prefetchCharacterDetailsList } from '../services/enkaApi';
import {
  exportElementToLandscapePng,
  getLandscapeCanvasSize,
} from '../utils/pngExport';
import type { AppTheme } from '../utils/storage';
import { EnkaImage } from './EnkaImage';
import {
  type LandscapeBuildEntry,
  LandscapePngSheet,
} from './LandscapePngSheet';

interface MultiBuildPngModalProps {
  isOpen: boolean;
  onClose: () => void;
  allBuilds: ParsedCharacterBuild[];
  initialSelectedAvatarId: number | null;
  liveAvatarIds: Set<number>;
  uid: string;
  playerInfo?: EnkaPlayerInfo;
  theme?: AppTheme;
  hideUid?: boolean;
  onToggleHideUid?: () => void;
  getHighlightedProps: (build: ParsedCharacterBuild) => string[];
  getSplashPosition: (avatarId: number) => SplashPosition;
}

const MAX_BUILDS = 4;

export const MultiBuildPngModal: React.FC<MultiBuildPngModalProps> = ({
  isOpen,
  onClose,
  allBuilds,
  initialSelectedAvatarId,
  liveAvatarIds,
  uid,
  playerInfo,
  theme = 'dark',
  hideUid = false,
  onToggleHideUid,
  getHighlightedProps,
  getSplashPosition,
}) => {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [showPlayerInfo, setShowPlayerInfo] = useState(true);
  const [pngTheme, setPngTheme] = useState<AppTheme>(theme);
  const [detailsReadyTick, setDetailsReadyTick] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const previewWrapperRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const [previewWidth, setPreviewWidth] = useState(720);

  // Initialize selection and PNG theme whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setExportError(null);
    setPngTheme(theme);
    if (
      initialSelectedAvatarId !== null &&
      allBuilds.some((b) => b.avatarId === initialSelectedAvatarId)
    ) {
      setSelectedIds([initialSelectedAvatarId]);
    } else if (allBuilds.length > 0) {
      setSelectedIds([allBuilds[0].avatarId]);
    } else {
      setSelectedIds([]);
    }
  }, [isOpen, initialSelectedAvatarId, allBuilds, theme]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !exporting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, exporting, onClose]);

  // Prefetch character talent names for PNG Studio preview whenever modal opens
  useEffect(() => {
    if (!isOpen || allBuilds.length === 0) return;
    let cancelled = false;
    prefetchCharacterDetailsList(allBuilds).then(() => {
      if (!cancelled) setDetailsReadyTick((v) => v + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, allBuilds]);

  // Track preview container width for exact 16:9 CSS scaling
  useEffect(() => {
    if (!isOpen || !previewWrapperRef.current) return;
    const el = previewWrapperRef.current;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        setPreviewWidth(rect.width);
      }
    };
    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isOpen]);

  const buildById = useMemo(
    () => new Map(allBuilds.map((b) => [b.avatarId, b])),
    [allBuilds]
  );

  const selectedEntries = useMemo<LandscapeBuildEntry[]>(() => {
    return selectedIds
      .map((id) => buildById.get(id))
      .filter((b): b is ParsedCharacterBuild => Boolean(b))
      .slice(0, MAX_BUILDS)
      .map((build) => ({
        build,
        highlightedProps: getHighlightedProps(build),
        splashPosition: getSplashPosition(build.avatarId),
      }));
  }, [selectedIds, buildById, getHighlightedProps, getSplashPosition]);

  const canvasSize = getLandscapeCanvasSize(Math.max(1, selectedEntries.length));
  const scale = previewWidth / canvasSize.width;
  const scaledHeight = Math.round(canvasSize.height * scale);

  useEffect(() => {
    if (!exporting || !isOpen) return;
    let cancelled = false;
    const runExport = async () => {
      try {
        if (!exportRef.current || selectedEntries.length === 0) return;
        await prefetchCharacterDetailsList(selectedEntries.map((e) => e.build));
        const names = selectedEntries
          .map((e) => e.build.name.replace(/[^a-zA-Z0-9_-]+/g, '_'))
          .join('_');
        await exportElementToLandscapePng(exportRef.current, {
          width: canvasSize.width,
          height: canvasSize.height,
          pixelRatio: 1.5,
          backgroundColor: pngTheme === 'light' ? '#f1f5f9' : '#090d16',
          filename: hideUid ? `GenshinFlex_${names}.png` : `GenshinFlex_${names}_${uid}.png`,
        });
      } catch (err) {
        if (!cancelled) {
          console.error('[MultiBuildPngModal] PNG export failed:', err);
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
  }, [exporting, isOpen, selectedEntries, canvasSize.width, canvasSize.height, uid, pngTheme, hideUid]);

  if (!isOpen) return null;

  const handleToggleBuild = (avatarId: number) => {
    setSelectedIds((prev) => {
      if (prev.includes(avatarId)) {
        return prev.filter((id) => id !== avatarId);
      }
      if (prev.length >= MAX_BUILDS) {
        return prev;
      }
      return [...prev, avatarId];
    });
  };

  const handleMoveSlot = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= selectedIds.length) return;
    setSelectedIds((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleSelectFirstFour = () => {
    setSelectedIds(allBuilds.slice(0, MAX_BUILDS).map((b) => b.avatarId));
  };

  const handleResetToCurrent = () => {
    if (
      initialSelectedAvatarId !== null &&
      buildById.has(initialSelectedAvatarId)
    ) {
      setSelectedIds([initialSelectedAvatarId]);
    } else if (allBuilds[0]) {
      setSelectedIds([allBuilds[0].avatarId]);
    }
  };

  const handleDownloadPng = () => {
    if (selectedEntries.length === 0 || exporting) return;
    setExportError(null);
    setExporting(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5 light:bg-slate-900/45"
      onClick={() => {
        if (!exporting) onClose();
      }}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0e1422] shadow-[0_30px_100px_rgba(0,0,0,0.85)] light:border-slate-200 light:bg-white light:shadow-[0_25px_70px_rgba(15,23,42,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4 light:border-slate-200">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/25 to-indigo-500/25 ring-1 ring-white/15 light:from-sky-500/15 light:to-indigo-500/15 light:ring-sky-500/25">
              <ImageIcon className="h-4.5 w-4.5 text-sky-300 light:text-sky-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white sm:text-lg light:text-slate-900">
                Landscape PNG Studio
              </h3>
              <p className="text-xs text-slate-400 light:text-slate-500">
                Select 1 to 4 character builds to combine into a compact landscape PNG.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={exporting}
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50 light:border-slate-200 light:bg-slate-100 light:text-slate-500 light:hover:bg-slate-200 light:hover:text-slate-900"
            aria-label="Close PNG Studio"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="sleek-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
          {/* Selected Slots (1 - 4) & Quick Actions */}
          <div className="rounded-2xl border border-white/10 bg-[#090d16]/70 p-3.5 light:border-slate-200 light:bg-slate-50">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-sky-400 light:text-sky-600" />
                <span className="text-xs font-semibold tracking-wider text-slate-300 uppercase light:text-slate-700">
                  PNG Slots ({selectedEntries.length} / {MAX_BUILDS})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPngTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs text-slate-300 hover:bg-white/[0.06] light:border-slate-300 light:bg-white light:text-slate-700 light:hover:bg-slate-100"
                  title="Toggle PNG card theme"
                >
                  {pngTheme === 'dark' ? (
                    <>
                      <Moon className="h-3 w-3 text-sky-300" />
                      PNG: Dark
                    </>
                  ) : (
                    <>
                      <Sun className="h-3 w-3 text-amber-500" />
                      PNG: Light
                    </>
                  )}
                </button>

                {onToggleHideUid && (
                  <button
                    type="button"
                    onClick={onToggleHideUid}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition ${
                      hideUid
                        ? 'border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25 light:border-sky-400 light:bg-sky-50 light:text-sky-700 light:hover:bg-sky-100'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06] light:border-slate-300 light:bg-white light:text-slate-700 light:hover:bg-slate-100'
                    }`}
                    title={hideUid ? 'Show UID' : 'Hide UID'}
                  >
                    {hideUid ? (
                      <>
                        <EyeOff className="h-3 w-3 text-sky-300 light:text-sky-600" />
                        UID Hidden
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3 text-slate-400 light:text-slate-500" />
                        Hide UID
                      </>
                    )}
                  </button>
                )}

                <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs text-slate-300 hover:bg-white/[0.06] light:border-slate-300 light:bg-white light:text-slate-700 light:hover:bg-slate-100">
                  <input
                    type="checkbox"
                    checked={showPlayerInfo}
                    onChange={(e) => setShowPlayerInfo(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 text-sky-500 light:border-slate-300 light:bg-white"
                  />
                  {hideUid ? 'Show Profile' : 'Show UID & Profile'}
                </label>

                {allBuilds.length > 1 && (
                  <button
                    type="button"
                    onClick={handleSelectFirstFour}
                    className="cursor-pointer rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-200 transition hover:bg-sky-500/20 light:border-sky-300 light:bg-sky-50 light:text-sky-700 light:hover:bg-sky-100"
                  >
                    Fill Up to {Math.min(MAX_BUILDS, allBuilds.length)}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResetToCurrent}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10 light:border-slate-300 light:bg-white light:text-slate-700 light:hover:bg-slate-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  Current Only
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {Array.from({ length: MAX_BUILDS }).map((_, slotIdx) => {
                const entry = selectedEntries[slotIdx];
                if (!entry) {
                  return (
                    <div
                      key={`empty-slot-${slotIdx}`}
                      className="flex h-[56px] items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.015] text-xs text-slate-500 light:border-slate-300 light:bg-white"
                    >
                      Slot {slotIdx + 1} · Pick below
                    </div>
                  );
                }

                const elStyle = ELEMENT_STYLES[entry.build.element];
                return (
                  <div
                    key={entry.build.avatarId}
                    className={`flex h-[56px] items-center justify-between gap-2 rounded-xl border ${elStyle.border} ${elStyle.bgSoft} px-2.5`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/20 bg-[#090d16] light:border-slate-300 light:bg-white">
                        <EnkaImage
                          icon={entry.build.sideIcon}
                          fallbackIcon={deriveAvatarFallbackIcon(entry.build.sideIcon)}
                          alt={entry.build.name}
                          className="h-full w-full scale-110 object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-white light:text-slate-900">
                          {entry.build.name}
                        </div>
                        <div className="text-[10px] text-slate-300 tabular-nums light:text-slate-600">
                          C{entry.build.constellation} · {entry.build.totalCritValue.toFixed(0)} CV
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        disabled={slotIdx === 0}
                        onClick={() => handleMoveSlot(slotIdx, -1)}
                        className="cursor-pointer rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 light:text-slate-600 light:hover:bg-slate-200 light:hover:text-slate-900"
                        title="Move left"
                      >
                        <ArrowLeft className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={slotIdx === selectedEntries.length - 1}
                        onClick={() => handleMoveSlot(slotIdx, 1)}
                        className="cursor-pointer rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 light:text-slate-600 light:hover:bg-slate-200 light:hover:text-slate-900"
                        title="Move right"
                      >
                        <ArrowRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBuild(entry.build.avatarId)}
                        className="cursor-pointer rounded p-1 text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 light:text-rose-600 light:hover:bg-rose-100"
                        title="Remove from PNG"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Character Picker Strip */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-slate-400 light:text-slate-500">
              <span className="font-semibold tracking-wider uppercase">
                Available Characters ({allBuilds.length})
              </span>
              {selectedIds.length >= MAX_BUILDS && (
                <span className="text-amber-300 light:text-amber-700">
                  Maximum 4 characters selected — remove one to swap
                </span>
              )}
            </div>

            <div className="sleek-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              {allBuilds.map((char) => {
                const slotIndex = selectedIds.indexOf(char.avatarId);
                const isSelected = slotIndex !== -1;
                const isDisabled = !isSelected && selectedIds.length >= MAX_BUILDS;
                const elStyle = ELEMENT_STYLES[char.element];
                const isLive = liveAvatarIds.has(char.avatarId);

                return (
                  <button
                    key={char.avatarId}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleToggleBuild(char.avatarId)}
                    className={`relative flex w-24 shrink-0 cursor-pointer flex-col items-center rounded-xl border p-2 transition ${
                      isSelected
                        ? `${elStyle.border} ${elStyle.bgSoft} ring-2 ${elStyle.ring}`
                        : isDisabled
                          ? 'cursor-not-allowed border-white/5 bg-white/[0.015] opacity-40 light:border-slate-200 light:bg-slate-50'
                          : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06] light:border-slate-200 light:bg-slate-50 light:hover:border-slate-300 light:hover:bg-slate-100'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute top-1.5 left-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-sky-500 text-[10px] font-bold text-white">
                        {slotIndex + 1}
                      </span>
                    )}
                    <span className="absolute top-1.5 right-1.5 rounded border border-white/10 bg-[#080b12]/90 px-1 text-[9px] font-bold text-slate-300 light:border-slate-300 light:bg-white light:text-slate-700">
                      C{char.constellation}
                    </span>
                    <div
                      className={`h-10 w-10 overflow-hidden rounded-full border ${elStyle.border} bg-[#090d16] light:bg-white`}
                    >
                      <EnkaImage
                        icon={char.sideIcon}
                        fallbackIcon={deriveAvatarFallbackIcon(char.sideIcon)}
                        alt={char.name}
                        className="h-full w-full scale-110 object-cover object-top"
                      />
                    </div>
                    <span className="mt-1 w-full truncate text-center text-[11px] font-semibold text-slate-200 light:text-slate-800">
                      {char.name}
                    </span>
                    <span
                      className={`mt-0.5 rounded px-1 text-[9px] font-bold uppercase ${
                        isLive
                          ? 'bg-emerald-500/20 text-emerald-300 light:bg-emerald-500/15 light:text-emerald-700'
                          : 'bg-purple-500/20 text-purple-300 light:bg-purple-500/15 light:text-purple-700'
                      }`}
                    >
                      {isLive ? 'Live' : 'Arch'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Scaled Landscape Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400 light:text-slate-500">
              <span className="flex items-center gap-1.5 font-semibold tracking-wider uppercase">
                <Sparkles className="h-3.5 w-3.5 text-sky-400 light:text-sky-600" />
                Live Landscape Preview
              </span>
              <span className="font-mono text-[11px] text-slate-400 light:text-slate-500">
                Output: {Math.round(canvasSize.width * 1.5)} × {Math.round(canvasSize.height * 1.5)} px
              </span>
            </div>

            <div
              ref={previewWrapperRef}
              style={{ height: selectedEntries.length > 0 ? `${scaledHeight}px` : '220px' }}
              className="relative w-full overflow-hidden rounded-2xl border border-white/15 bg-[#060911] light:border-slate-200 light:bg-slate-100"
            >
              {selectedEntries.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-slate-400 light:text-slate-500">
                  Select at least 1 character build above to preview the landscape PNG.
                </div>
              ) : (
                <div
                  style={{
                    width: `${canvasSize.width}px`,
                    height: `${canvasSize.height}px`,
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                  }}
                >
                  <LandscapePngSheet
                    key={`${selectedEntries.map((e) => e.build.avatarId).join('-')}-${detailsReadyTick}`}
                    entries={selectedEntries}
                    uid={uid}
                    playerInfo={playerInfo}
                    showPlayerInfo={showPlayerInfo}
                    hideUid={hideUid}
                    theme={pngTheme}
                    eagerImages
                  />
                </div>
              )}
            </div>
          </div>

          {exportError && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 light:border-amber-300 light:bg-amber-50 light:text-amber-800">
              {exportError}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0b101b] px-5 py-3.5 light:border-slate-200 light:bg-slate-50">
          <div className="flex items-center gap-2 text-xs text-slate-400 light:text-slate-600">
            <Check className="h-3.5 w-3.5 text-emerald-400 light:text-emerald-600" />
            Uses each character&apos;s customized RV% substat highlights.
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={exporting}
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 disabled:opacity-50 light:border-slate-300 light:bg-white light:text-slate-700 light:hover:bg-slate-100"
            >
              Close
            </button>
            <button
              type="button"
              disabled={exporting || selectedEntries.length === 0}
              onClick={handleDownloadPng}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-5 py-2 text-xs font-semibold text-white shadow-[0_6px_20px_rgba(56,189,248,0.28)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {exporting
                ? 'Rendering Landscape PNG...'
                : `Download Landscape PNG (${selectedEntries.length})`}
            </button>
          </div>
        </div>
      </div>

      {/* Off-screen unscaled full-resolution DOM target (mounted only while rendering) */}
      {exporting && selectedEntries.length > 0 && (
        <div
          className="pointer-events-none fixed top-0 left-[-10000px] z-[-1]"
          aria-hidden="true"
        >
          <LandscapePngSheet
            ref={exportRef}
            entries={selectedEntries}
            uid={uid}
            playerInfo={playerInfo}
            showPlayerInfo={showPlayerInfo}
            hideUid={hideUid}
            theme={pngTheme}
            eagerImages
          />
        </div>
      )}
    </div>
  );
};
