import React, { useEffect, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Layers,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Sword,
  Trash2,
  Trophy,
} from 'lucide-react';
import type { EnkaPlayerInfo } from '../types/enka';
import { detectServerFromUid } from '../services/enkaApi';

export type ShowcaseViewMode = 'live' | 'archive';

interface ProfileBannerProps {
  uid: string;
  playerInfo?: EnkaPlayerInfo;
  fetchedAt: number;
  cooldownRemaining: number;
  isRefreshing: boolean;
  isSample?: boolean;
  viewMode: ShowcaseViewMode;
  liveCount: number;
  archiveCount: number;
  onChangeViewMode: (mode: ShowcaseViewMode) => void;
  onRefresh: () => void;
  onSwitchUid: (wipeArchive: boolean) => void;
  onClearAllCache: () => void;
}

function formatRelativeTime(timestamp: number, now: number): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export const ProfileBanner: React.FC<ProfileBannerProps> = ({
  uid,
  playerInfo,
  fetchedAt,
  cooldownRemaining,
  isRefreshing,
  isSample,
  viewMode,
  liveCount,
  archiveCount,
  onChangeViewMode,
  onRefresh,
  onSwitchUid,
  onClearAllCache,
}) => {
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const [wipeArchiveOnSwitch, setWipeArchiveOnSwitch] = useState(false);
  const [clearAllConfirmOpen, setClearAllConfirmOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 10000);
    return () => window.clearInterval(id);
  }, []);

  const server = detectServerFromUid(uid);

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const abyssText =
    playerInfo?.towerFloorIndex && playerInfo?.towerLevelIndex
      ? `${playerInfo.towerFloorIndex}-${playerInfo.towerLevelIndex}`
      : '—';

  const theaterText = playerInfo?.theaterActIndex
    ? `Act ${playerInfo.theaterActIndex}`
    : '—';

  return (
    <header className="mb-5 space-y-3">
      {/* Top Navbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0f1420]/90 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500/25 to-purple-500/25 ring-1 ring-white/15">
            <Sparkles className="h-4 w-4 text-sky-300" />
          </div>
          <span className="text-sm font-bold tracking-tight text-white sm:text-base">
            Genshin Flex
          </span>
          {isSample && (
            <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
              Sample Showcase
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Last Updated + Refresh */}
          <span className="hidden text-xs text-slate-400 sm:inline">
            Updated {formatRelativeTime(fetchedAt, now)}
          </span>
          <button
            type="button"
            disabled={isRefreshing || cooldownRemaining > 0}
            onClick={onRefresh}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
            title={
              cooldownRemaining > 0
                ? `Enka cache cooldown: ${cooldownRemaining}s`
                : 'Fetch fresh showcase data from Enka.Network'
            }
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing
              ? 'Refreshing...'
              : cooldownRemaining > 0
                ? `Refresh (${cooldownRemaining}s)`
                : 'Refresh'}
          </button>

          {/* Switch / Clear UID */}
          <button
            type="button"
            onClick={() => {
              setWipeArchiveOnSwitch(false);
              setSwitchModalOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5 text-slate-400" />
            Switch / Clear UID
          </button>

          {/* Clear All Cache */}
          <button
            type="button"
            onClick={() => setClearAllConfirmOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear All Cache</span>
          </button>
        </div>
      </div>

      {/* Player Profile Info Card */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#0f1420]/85 p-4 backdrop-blur-xl sm:p-5 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {playerInfo?.nickname ?? `Traveler ${uid}`}
            </h2>

            <button
              type="button"
              onClick={handleCopyUid}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs text-slate-300 transition hover:border-sky-400/40 hover:text-white"
              title="Copy UID"
            >
              UID {uid}
              {copied ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3 text-slate-400" />
              )}
            </button>

            {server && (
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${server.colorClass}`}
              >
                {server.label}
              </span>
            )}
          </div>

          {playerInfo?.signature && (
            <p className="max-w-2xl text-xs text-slate-400 sm:text-sm">
              &ldquo;{playerInfo.signature}&rdquo;
            </p>
          )}
        </div>

        {/* Stats Pills & Live/Archive Toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 font-medium text-slate-300 tabular-nums">
              AR <strong className="text-white">{playerInfo?.level ?? '—'}</strong>
            </span>
            <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 font-medium text-slate-300 tabular-nums">
              WL <strong className="text-white">{playerInfo?.worldLevel ?? '—'}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 font-medium text-slate-300 tabular-nums">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              <strong className="text-white">
                {playerInfo?.finishAchievementNum?.toLocaleString('en-US') ?? '—'}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 font-medium text-slate-300 tabular-nums">
              <Sword className="h-3.5 w-3.5 text-purple-400" />
              Abyss <strong className="text-white">{abyssText}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 font-medium text-slate-300 tabular-nums">
              <Sparkles className="h-3.5 w-3.5 text-rose-400" />
              Theater <strong className="text-white">{theaterText}</strong>
            </span>
          </div>

          {/* Live vs Archive View Toggle */}
          <div className="inline-flex rounded-xl border border-white/10 bg-[#080b12] p-1">
            <button
              type="button"
              onClick={() => onChangeViewMode('live')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'live'
                  ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Live Showcase ({liveCount})
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('archive')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'archive'
                  ? 'bg-purple-500/20 text-purple-200 ring-1 ring-purple-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Archive className="h-3.5 w-3.5" />
              Saved Archive ({archiveCount})
            </button>
          </div>
        </div>
      </div>

      {/* Switch / Clear UID Modal */}
      {switchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#101624] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Switch or Clear Active UID</h3>
            <p className="mt-1.5 text-sm text-slate-400">
              Clears the active UID (<span className="font-mono text-slate-200">{uid}</span>) and returns to the UID entry screen.
            </p>

            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
              <input
                type="checkbox"
                checked={wipeArchiveOnSwitch}
                onChange={(e) => setWipeArchiveOnSwitch(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 text-rose-500 focus:ring-rose-500"
              />
              <span className="text-xs leading-relaxed text-slate-300">
                Also wipe the <strong className="text-white">{archiveCount}</strong> locally archived character build(s) and live cache for UID <span className="font-mono">{uid}</span>
              </span>
            </label>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSwitchModalOpen(false)}
                className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setSwitchModalOpen(false);
                  onSwitchUid(wipeArchiveOnSwitch);
                }}
                className="cursor-pointer rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400"
              >
                Switch UID
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Cache Modal */}
      {clearAllConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-[#101624] p-6 shadow-2xl">
            <div className="flex items-center gap-2.5 text-rose-300">
              <ShieldAlert className="h-5 w-5" />
              <h3 className="text-lg font-bold text-white">Clear All Local Cache?</h3>
            </div>
            <p className="mt-2 text-sm text-slate-400">
              This permanently removes your saved UID, cached live showcase responses, all locally archived character builds, and the cached static game metadata store from browser <code className="text-slate-200">localStorage</code>.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setClearAllConfirmOpen(false)}
                className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setClearAllConfirmOpen(false);
                  onClearAllCache();
                }}
                className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Wipe Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
