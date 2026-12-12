import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Database,
  Loader2,
  Moon,
  Search,
  Sparkles,
  Sun,
  Trash2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { detectServerFromUid, SAMPLE_UID } from '../services/enkaApi';
import type { AppTheme } from '../utils/storage';
import { SiteFooter } from './SiteFooter';

interface LandingHeroProps {
  initialUid?: string;
  isLoading: boolean;
  error: string | null;
  rateLimitSeconds: number;
  theme: AppTheme;
  onToggleTheme: () => void;
  cacheSummary: {
    hasStore: boolean;
    liveUids: number;
    archivedBuilds: number;
  };
  onSubmitUid: (uid: string) => void;
  onTrySample: () => void;
  onClearAllCache: () => void;
}

export const LandingHero: React.FC<LandingHeroProps> = ({
  initialUid = '',
  isLoading,
  error,
  rateLimitSeconds,
  theme,
  onToggleTheme,
  cacheSummary,
  onSubmitUid,
  onTrySample,
  onClearAllCache,
}) => {
  const [uidInput, setUidInput] = useState(initialUid);
  const [tipOpen, setTipOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const cleanUid = uidInput.trim();
  const isValidUid = /^\d{9,10}$/.test(cleanUid);
  const server = detectServerFromUid(cleanUid);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidUid || isLoading || rateLimitSeconds > 0) return;
    onSubmitUid(cleanUid);
  };

  return (
    <div className="relative flex min-h-[calc(100vh-3rem)] flex-col items-center justify-center px-4 py-12">
      {/* Top-right Theme Toggle */}
      <button
        type="button"
        onClick={onToggleTheme}
        className="fixed top-4 right-4 z-30 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d3bc8e]/22 bg-[#121726]/88 px-3 py-1.5 text-xs font-medium text-[#ece5d8] shadow-lg backdrop-blur-md transition hover:bg-[#d3bc8e]/12 light:border-[#a6844a]/30 light:bg-[#fbf8f2]/92 light:text-[#2d3345] light:shadow-sm light:hover:bg-[#f3eee4]"
        title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      >
        {theme === 'dark' ? (
          <>
            <Sun className="h-3.5 w-3.5 text-[#e8c36e]" />
            <span>Light</span>
          </>
        ) : (
          <>
            <Moon className="h-3.5 w-3.5 text-[#5c488f]" />
            <span>Dark</span>
          </>
        )}
      </button>

      <div className="w-full max-w-xl">
        {/* Brand Header */}
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#d3bc8e]/30 bg-[#d3bc8e]/10 px-3.5 py-1 text-xs font-medium tracking-wide text-[#e8d5ad] light:border-[#a6844a]/35 light:bg-[#b98c3b]/12 light:text-[#785414]">
            <Sparkles className="h-3.5 w-3.5" />
            Akasha-Grade CV &amp; RV Showcase Analyzer
          </div>
          <h1 className="bg-gradient-to-br from-[#f8f3e8] via-[#ece5d8] to-[#cbbba0] bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl light:from-[#2d3345] light:via-[#433d33] light:to-[#8c6b32]">
            Inteyvat
          </h1>
          <p className="mt-3 text-sm text-[#a8a095] sm:text-base light:text-[#6b6459]">
            Inspect your public Character Showcase with exact Crit Value tiers, 5-star substat roll quality pips, local build archiving, and instant PNG card exports.
          </p>
        </div>

        {/* Hero Input Card */}
        <div className="rounded-2xl border border-[#d3bc8e]/20 bg-[#111624]/92 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-8 light:border-[#a6844a]/28 light:bg-[#fbf8f2]/95 light:shadow-[0_20px_60px_rgba(68,52,24,0.08)]">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="uid-input"
                  className="text-xs font-semibold uppercase tracking-wider text-[#a8a095] light:text-[#6b6459]"
                >
                  Genshin Impact UID
                </label>
                {server && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${server.colorClass}`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {server.label}
                  </span>
                )}
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#9c9487] light:text-[#7a7264]" />
                <input
                  id="uid-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={uidInput}
                  onChange={(e) => setUidInput(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Enter 9 or 10 digit UID (e.g. 600001919)"
                  className="w-full rounded-xl border border-[#d3bc8e]/20 bg-[#0b0e18] py-3.5 pr-20 pl-12 font-mono text-base tracking-wider text-[#f3ece0] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#7a7368] focus:border-[#d3bc8e]/65 focus:ring-2 focus:ring-[#d3bc8e]/20 focus:outline-none light:border-[#a6844a]/30 light:bg-[#f3eee4] light:text-[#2d3345] light:placeholder:text-[#8c8374] light:focus:border-[#b98c3b]"
                />
                <span className="absolute top-1/2 right-4 -translate-y-1/2 font-mono text-xs text-[#8e8679] tabular-nums light:text-[#7a7264]">
                  {cleanUid.length}/10
                </span>
              </div>

              {cleanUid.length > 0 && !isValidUid && (
                <p className="mt-1.5 text-xs text-amber-400/90 light:text-amber-600">
                  UID must be 9 or 10 digits.
                </p>
              )}
            </div>

            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 light:bg-rose-50 light:text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400 light:text-rose-600" />
                <div className="flex-1">
                  <p>{error}</p>
                  {rateLimitSeconds > 0 && (
                    <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-xs text-rose-300 light:text-rose-600">
                      <Clock className="h-3.5 w-3.5" />
                      Retry available in {rateLimitSeconds}s
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                disabled={!isValidUid || isLoading || rateLimitSeconds > 0}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e6d5b2] to-[#caa96c] px-5 py-3.5 text-sm font-bold text-[#231d12] shadow-[0_8px_24px_rgba(211,188,142,0.22)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45 light:from-[#b98c3b] light:to-[#9a7128] light:text-[#fffaf0] light:shadow-[0_8px_22px_rgba(166,124,52,0.24)]"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Fetching Showcase...
                  </>
                ) : rateLimitSeconds > 0 ? (
                  <>
                    <Clock className="h-4 w-4" />
                    Cooldown ({rateLimitSeconds}s)
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Flex My Builds
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={onTrySample}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#d3bc8e]/22 bg-[#d3bc8e]/8 px-4 py-3.5 text-sm font-medium text-[#ece5d8] transition hover:bg-[#d3bc8e]/14 disabled:opacity-50 light:border-[#a6844a]/28 light:bg-[#efe9dc] light:text-[#3d362c] light:hover:bg-[#e5dccb]"
              >
                Try Sample UID
                <span className="hidden font-mono text-xs text-[#a8a095] sm:inline light:text-[#6b6459]">
                  ({SAMPLE_UID})
                </span>
              </button>
            </div>
          </form>

          {/* Collapsible In-Game Sync Tip */}
          <div className="mt-6 border-t border-[#d3bc8e]/14 pt-4 light:border-[#a6844a]/22">
            <button
              type="button"
              onClick={() => setTipOpen((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-between text-left text-xs font-medium text-[#a8a095] transition hover:text-[#ece5d8] light:text-[#6b6459] light:hover:text-[#2d3345]"
            >
              <span>Builds not showing or outdated?</span>
              {tipOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {tipOpen && (
              <p className="mt-2.5 rounded-xl border border-[#d3bc8e]/14 bg-[#0b0e18]/65 p-3 text-xs leading-relaxed text-[#cbc3b4] light:border-[#a6844a]/22 light:bg-[#f3eee4] light:text-[#4c453a]">
                Enable <strong>&lsquo;Show Character Details&rsquo;</strong> in your in-game profile showcase, and log out or enter/exit your Serenitea Pot to sync updates to Hoyoverse&apos;s servers.
              </p>
            )}
          </div>
        </div>

        {/* Local Cache Status Footer */}
        {(cacheSummary.hasStore || cacheSummary.liveUids > 0 || cacheSummary.archivedBuilds > 0) && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d3bc8e]/14 bg-[#111624]/65 px-4 py-2.5 text-xs text-[#a8a095] light:border-[#a6844a]/22 light:bg-[#fbf8f2]/85 light:text-[#6b6459]">
            <div className="flex items-center gap-2">
              <Database className="h-3.5 w-3.5 text-[#d3bc8e] light:text-[#9a7128]" />
              <span>
                Local Cache:{' '}
                <strong className="text-[#ece5d8] light:text-[#2d3345]">{cacheSummary.archivedBuilds}</strong> archived builds across{' '}
                <strong className="text-[#ece5d8] light:text-[#2d3345]">{cacheSummary.liveUids}</strong> UID(s)
              </span>
            </div>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex cursor-pointer items-center gap-1 text-rose-400/90 transition hover:text-rose-300 light:text-rose-600 light:hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All Cache
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-rose-300 light:text-rose-600">Wipe all local data?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAllCache();
                    setConfirmClear(false);
                  }}
                  className="cursor-pointer rounded bg-rose-500/20 px-2 py-0.5 font-semibold text-rose-200 hover:bg-rose-500/30 light:bg-rose-100 light:text-rose-700 light:hover:bg-rose-200"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="cursor-pointer rounded bg-white/10 px-2 py-0.5 text-slate-300 hover:bg-white/15 light:bg-slate-200 light:text-slate-700 light:hover:bg-slate-300"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}

        <SiteFooter className="mt-8" />
      </div>
    </div>
  );
};
