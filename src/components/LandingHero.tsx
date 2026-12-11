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
        className="fixed top-4 right-4 z-30 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#0f1420]/85 px-3 py-1.5 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-md transition hover:bg-white/10 light:border-slate-300 light:bg-white/90 light:text-slate-700 light:shadow-sm light:hover:bg-slate-50"
        title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      >
        {theme === 'dark' ? (
          <>
            <Sun className="h-3.5 w-3.5 text-amber-300" />
            <span>Light</span>
          </>
        ) : (
          <>
            <Moon className="h-3.5 w-3.5 text-indigo-600" />
            <span>Dark</span>
          </>
        )}
      </button>

      <div className="w-full max-w-xl">
        {/* Brand Header */}
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/10 px-3.5 py-1 text-xs font-medium tracking-wide text-sky-300 light:border-sky-500/30 light:bg-sky-500/10 light:text-sky-700">
            <Sparkles className="h-3.5 w-3.5" />
            Akasha-Grade CV &amp; RV Showcase Analyzer
          </div>
          <h1 className="bg-gradient-to-br from-white via-slate-100 to-slate-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl light:from-slate-900 light:via-slate-800 light:to-slate-500">
            Genshin Flex
          </h1>
          <p className="mt-3 text-sm text-slate-400 sm:text-base light:text-slate-600">
            Inspect your public Character Showcase with exact Crit Value tiers, 5-star substat roll quality pips, local build archiving, and instant PNG card exports.
          </p>
        </div>

        {/* Hero Input Card */}
        <div className="rounded-2xl border border-white/10 bg-[#0f1420]/90 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-8 light:border-slate-200 light:bg-white/95 light:shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="uid-input"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-400 light:text-slate-500"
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
                <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-500 light:text-slate-400" />
                <input
                  id="uid-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={uidInput}
                  onChange={(e) => setUidInput(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Enter 9 or 10 digit UID (e.g. 600001919)"
                  className="w-full rounded-xl border border-white/10 bg-[#080b12] py-3.5 pr-20 pl-12 font-mono text-base tracking-wider text-white placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-600 focus:border-sky-400/60 focus:ring-2 focus:ring-sky-500/20 focus:outline-none light:border-slate-300 light:bg-slate-50 light:text-slate-900 light:placeholder:text-slate-400"
                />
                <span className="absolute top-1/2 right-4 -translate-y-1/2 font-mono text-xs text-slate-500 tabular-nums light:text-slate-400">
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
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(56,189,248,0.28)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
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
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 disabled:opacity-50 light:border-slate-300 light:bg-slate-100 light:text-slate-700 light:hover:bg-slate-200"
              >
                Try Sample UID
                <span className="hidden font-mono text-xs text-slate-400 sm:inline light:text-slate-500">
                  ({SAMPLE_UID})
                </span>
              </button>
            </div>
          </form>

          {/* Collapsible In-Game Sync Tip */}
          <div className="mt-6 border-t border-white/10 pt-4 light:border-slate-200">
            <button
              type="button"
              onClick={() => setTipOpen((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-between text-left text-xs font-medium text-slate-400 transition hover:text-slate-200 light:text-slate-500 light:hover:text-slate-800"
            >
              <span>Builds not showing or outdated?</span>
              {tipOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {tipOpen && (
              <p className="mt-2.5 rounded-xl border border-white/5 bg-white/[0.03] p-3 text-xs leading-relaxed text-slate-300 light:border-slate-200 light:bg-slate-50 light:text-slate-600">
                Enable <strong>&lsquo;Show Character Details&rsquo;</strong> in your in-game profile showcase, and log out or enter/exit your Serenitea Pot to sync updates to Hoyoverse&apos;s servers.
              </p>
            )}
          </div>
        </div>

        {/* Local Cache Status Footer */}
        {(cacheSummary.hasStore || cacheSummary.liveUids > 0 || cacheSummary.archivedBuilds > 0) && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-2.5 text-xs text-slate-400 light:border-slate-200 light:bg-white/80 light:text-slate-600">
            <div className="flex items-center gap-2">
              <Database className="h-3.5 w-3.5 text-sky-400 light:text-sky-600" />
              <span>
                Local Cache:{' '}
                <strong className="text-slate-200 light:text-slate-900">{cacheSummary.archivedBuilds}</strong> archived builds across{' '}
                <strong className="text-slate-200 light:text-slate-900">{cacheSummary.liveUids}</strong> UID(s)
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
      </div>
    </div>
  );
};
