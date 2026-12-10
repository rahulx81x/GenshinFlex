import React, { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  CheckCircle2,
  Crown,
  Download,
  Heart,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ParsedCharacterBuild, SubstatRoll } from '../types/enka';
import {
  ALL_SUBSTAT_HIGHLIGHT_OPTIONS,
  computeArtifactRvPercent,
  computeBuildRvPercent,
  ELEMENT_STYLES,
  getDefaultHighlightedSubstats,
  getPieceCvBadgeClass,
  getTotalCvTier,
} from '../utils/enkaParser';
import { EnkaImage } from './EnkaImage';

interface BuildCardProps {
  build: ParsedCharacterBuild;
  uid: string;
  nickname?: string;
  isLive: boolean;
  highlightedProps: string[];
  onToggleSubstatHighlight: (prop: string) => void;
  onResetHighlights: () => void;
  onRemoveArchived?: (avatarId: number) => void;
}

function getRollPipClass(tier: SubstatRoll['tier'], isHighlighted: boolean): string {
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

export const BuildCard: React.FC<BuildCardProps> = ({
  build,
  uid,
  nickname,
  isLive,
  highlightedProps,
  onToggleSubstatHighlight,
  onResetHighlights,
  onRemoveArchived,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const highlightedSet = useMemo(() => new Set(highlightedProps), [highlightedProps]);
  const elStyle = ELEMENT_STYLES[build.element];
  const cvTier = getTotalCvTier(build.totalCritValue);
  const totalRv = useMemo(
    () => computeBuildRvPercent(build.artifacts, highlightedSet),
    [build.artifacts, highlightedSet]
  );

  const handleExportPng = async () => {
    if (!cardRef.current || exporting) return;
    setExporting(true);
    setExportError(null);
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        backgroundColor: '#090d16',
        cacheBust: true,
      });
      const link = document.createElement('a');
      const safeName = build.name.replace(/[^a-zA-Z0-9_-]+/g, '_');
      link.download = `GenshinFlex_${safeName}_${uid}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('[BuildCard] PNG export failed:', err);
      setExportError(
        'PNG export blocked by a cross-origin image in this browser. Try refreshing or check console.'
      );
    } finally {
      setExporting(false);
    }
  };

  const defaultHighlights = useMemo(() => getDefaultHighlightedSubstats(build), [build]);
  const isCustomHighlights =
    defaultHighlights.length !== highlightedProps.length ||
    defaultHighlights.some((p) => !highlightedSet.has(p));

  return (
    <section className="space-y-4">
      {/* Customization & Export Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#0f1420]/85 px-4 py-3 backdrop-blur-xl xl:flex-row xl:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold tracking-wider text-slate-400 uppercase">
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
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200'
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
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 hover:text-slate-200"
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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Archived Build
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
            {exporting ? 'Rendering PNG...' : 'Export PNG Card'}
          </button>
        </div>
      </div>

      {exportError && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          {exportError}
        </div>
      )}

      {/* Main Exportable Akasha-Style Card */}
      <div
        ref={cardRef}
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0b101b] p-5 shadow-[0_24px_90px_rgba(0,0,0,0.7)] sm:p-6"
      >
        {/* Subtle Element Ambient Glow */}
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full opacity-75 blur-3xl"
          style={{ background: elStyle.glow }}
        />

        <div className="relative grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN: Character Splash Art, Core Info & Talents */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0f1524]/85 p-4 lg:col-span-4">
            {/* Top Meta */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${elStyle.badge}`}
                  >
                    {build.element}
                  </span>
                  <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                    C{build.constellation}
                  </span>
                  {!isLive && (
                    <span className="rounded-md border border-purple-400/30 bg-purple-500/15 px-2 py-0.5 text-[10px] font-semibold text-purple-200">
                      Archived
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white">
                  {build.name}
                </h2>
                <p className="text-xs font-medium text-slate-400 tabular-nums">
                  Lv. {build.level} / {build.maxLevel}
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-rose-300 tabular-nums">
                <Heart className="h-3.5 w-3.5 fill-rose-400/70 text-rose-400" />
                {build.friendship}
              </div>
            </div>

            {/* Gacha Splash Art */}
            <div className="relative my-3 flex h-72 items-center justify-center overflow-hidden rounded-xl bg-[#090d16]/70 sm:h-80">
              <div
                className="pointer-events-none absolute inset-0"
                style={{ background: elStyle.glow }}
              />
              <EnkaImage
                icon={build.splashIcon}
                alt={build.name}
                className="relative z-10 h-full w-full scale-115 object-cover object-center drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)]"
              />
              {/* Bottom gradient fade */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 bg-gradient-to-t from-[#0f1524] to-transparent" />
            </div>

            {/* Talent Levels */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <span>Combat Talents</span>
                <span className="font-mono text-slate-500">
                  {nickname ? `${nickname} · ` : ''}
                  {uid}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {build.talents.map((talent, idx) => {
                  const labels = ['Normal', 'Skill', 'Burst'];
                  return (
                    <div
                      key={talent.id}
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#090d16]/80 px-2.5 py-2"
                    >
                      <div className="relative h-8 w-8 shrink-0 rounded-full border border-white/15 bg-slate-900 p-1">
                        <EnkaImage
                          icon={talent.icon}
                          alt={labels[idx] ?? 'Talent'}
                          className="h-full w-full object-contain"
                          fallbackText={labels[idx]?.slice(0, 1)}
                        />
                        {talent.isCrowned && (
                          <Crown className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 fill-amber-400 text-amber-300 drop-shadow" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] text-slate-400">
                          {labels[idx] ?? `T${idx + 1}`}
                        </div>
                        <div className="flex items-baseline gap-1 font-mono text-sm font-bold text-white tabular-nums">
                          <span className={talent.extraLevel > 0 ? 'text-sky-300' : ''}>
                            {talent.totalLevel}
                          </span>
                          {talent.extraLevel > 0 && (
                            <span className="text-[10px] font-semibold text-sky-400">
                              (+{talent.extraLevel})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* MIDDLE COLUMN: CV/RV Score, Final Attributes, Weapon & Set Bonuses */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-4">
            {/* CV & RV Hero Badges */}
            <div className="grid grid-cols-2 gap-3">
              <div className={`rounded-2xl border p-3.5 ${cvTier.badgeClass}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-wider uppercase opacity-85">
                    Artifact CV
                  </span>
                  <span className="rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                    {cvTier.label}
                  </span>
                </div>
                <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums">
                  {build.totalCritValue.toFixed(1)}
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 text-emerald-200">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-wider uppercase opacity-85">
                    Selected RV
                  </span>
                  <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                </div>
                <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums">
                  {totalRv}%
                </div>
              </div>
            </div>

            {/* Combat Stats Table */}
            <div className="rounded-2xl border border-white/10 bg-[#0f1524]/85 p-4">
              <h3 className="mb-2.5 text-xs font-semibold tracking-wider text-slate-400 uppercase">
                Final Attributes
              </h3>
              <div className="divide-y divide-white/[0.06] text-sm">
                <StatRow label="Max HP" value={Math.round(build.stats.maxHp).toLocaleString('en-US')} />
                <StatRow label="ATK" value={Math.round(build.stats.atk).toLocaleString('en-US')} />
                <StatRow label="DEF" value={Math.round(build.stats.def).toLocaleString('en-US')} />
                <StatRow label="Elemental Mastery" value={Math.round(build.stats.em).toLocaleString('en-US')} />
                <StatRow label="CRIT Rate" value={`${build.stats.critRate.toFixed(1)}%`} accent="text-sky-300" />
                <StatRow label="CRIT DMG" value={`${build.stats.critDmg.toFixed(1)}%`} accent="text-sky-300" />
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
              <div className="rounded-2xl border border-white/10 bg-[#0f1524]/85 p-4">
                <div className="flex items-center gap-3.5">
                  <div className="relative h-16 w-16 shrink-0 rounded-xl border border-amber-400/30 bg-gradient-to-br from-amber-500/15 to-slate-900 p-1.5">
                    <EnkaImage
                      icon={build.weapon.icon}
                      alt={build.weapon.name}
                      className="h-full w-full object-contain"
                    />
                    <span className="absolute -right-1.5 -bottom-1.5 rounded-md border border-amber-400/40 bg-[#090d16] px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      R{build.weapon.refinement}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-white">
                      {build.weapon.name}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                      Lv. {build.weapon.level}/{build.weapon.maxLevel} · {'★'.repeat(build.weapon.rarity)}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-xs text-slate-200 tabular-nums">
                        Base ATK {Math.round(build.weapon.baseAtk)}
                      </span>
                      {build.weapon.substatLabel && build.weapon.formattedSubstatValue && (
                        <span className="rounded-md border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 font-mono text-xs text-sky-200 tabular-nums">
                          {build.weapon.substatLabel} {build.weapon.formattedSubstatValue}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Active Artifact Set Bonuses */}
            <div className="rounded-2xl border border-white/10 bg-[#0f1524]/85 p-4">
              <h3 className="mb-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
                Active Set Bonuses
              </h3>
              {build.setBonuses.length === 0 ? (
                <p className="text-xs text-slate-500">No active 2pc or 4pc set bonus</p>
              ) : (
                <div className="space-y-1.5">
                  {build.setBonuses.map((bonus) => (
                    <div
                      key={bonus.name}
                      className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span className="truncate">{bonus.name}</span>
                      </span>
                      <span className="ml-2 shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[11px] text-emerald-200">
                        {bonus.activePieces}pc
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: 5-Piece Artifact Breakdown */}
          <div className="flex flex-col gap-2.5 lg:col-span-4">
            {build.artifacts.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#0f1524]/50 p-6 text-center text-sm text-slate-500">
                No artifacts equipped on this character.
              </div>
            ) : (
              build.artifacts.map((art) => {
                const pieceRv = computeArtifactRvPercent(art, highlightedSet);
                return (
                  <div
                    key={`${art.slot}-${art.itemId}`}
                    className="rounded-2xl border border-white/10 bg-[#0f1524]/85 p-3 transition hover:border-white/20"
                  >
                    <div className="flex items-center gap-3">
                      {/* Artifact Icon & Main Stat */}
                      <div className="relative h-14 w-14 shrink-0 rounded-xl border border-white/10 bg-[#090d16] p-1">
                        <EnkaImage
                          icon={art.icon}
                          alt={art.slotLabel}
                          className="h-full w-full object-contain"
                        />
                        <span className="absolute -right-1 -bottom-1 rounded bg-[#080b12]/95 px-1.5 py-0.2 font-mono text-[10px] font-bold text-slate-200 ring-1 ring-white/15">
                          +{art.level}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[11px] font-medium text-slate-400">
                            {art.slotLabel} · {art.setName}
                          </span>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span
                              className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${getPieceCvBadgeClass(art.critValue)}`}
                            >
                              {art.critValue.toFixed(1)} CV
                            </span>
                            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300 tabular-nums">
                              {pieceRv}% RV
                            </span>
                          </div>
                        </div>

                        <div className="mt-0.5 flex items-baseline justify-between">
                          <span className="truncate text-xs font-semibold text-slate-200">
                            {art.mainLabel}
                          </span>
                          <span className="font-mono text-sm font-bold text-white tabular-nums">
                            {art.formattedMainValue}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Substats with Roll Quality Pips */}
                    <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-white/[0.06] pt-2">
                      {art.substats.map((sub) => {
                        const isHighlighted = highlightedSet.has(sub.prop);
                        return (
                          <button
                            key={sub.prop}
                            type="button"
                            onClick={() => onToggleSubstatHighlight(sub.prop)}
                            title={
                              sub.rolls.length > 0
                                ? `Rolls: ${sub.rolls.map((r) => `${r.percent}%`).join(' + ')} (Click to toggle RV highlight)`
                                : 'Click to toggle RV highlight'
                            }
                            className={`flex cursor-pointer flex-col rounded-lg px-2 py-1 text-left transition ${
                              isHighlighted
                                ? 'bg-amber-500/[0.09] ring-1 ring-amber-400/30'
                                : 'bg-white/[0.02] hover:bg-white/[0.05]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 text-[11px]">
                              <span
                                className={`truncate font-medium ${
                                  isHighlighted ? 'text-amber-200' : 'text-slate-400'
                                }`}
                              >
                                {sub.shortLabel}
                              </span>
                              <span
                                className={`font-mono font-semibold tabular-nums ${
                                  isHighlighted ? 'text-white' : 'text-slate-300'
                                }`}
                              >
                                +{sub.formattedValue}
                              </span>
                            </div>

                            {/* Roll Quality Pips */}
                            {sub.rolls.length > 0 && (
                              <div className="mt-1 flex items-center gap-1">
                                {sub.rolls.map((roll, rIdx) => (
                                  <span
                                    key={`${roll.id}-${rIdx}`}
                                    className={`h-1 flex-1 rounded-full ${getRollPipClass(roll.tier, isHighlighted)}`}
                                    title={`${roll.percent}% roll`}
                                  />
                                ))}
                              </div>
                            )}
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
    </section>
  );
};

const StatRow: React.FC<{ label: string; value: string; accent?: string }> = ({
  label,
  value,
  accent,
}) => (
  <div className="flex items-center justify-between py-1.5">
    <span className="text-xs font-medium text-slate-400">{label}</span>
    <span className={`font-mono text-sm font-bold tabular-nums ${accent ?? 'text-slate-100'}`}>
      {value}
    </span>
  </div>
);
