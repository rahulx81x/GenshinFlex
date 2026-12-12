import React, { useEffect, useState } from 'react';
import {
  Archive,
  BookOpen,
  Check,
  Copy,
  Eye,
  EyeOff,
  Layers,
  LogOut,
  Moon,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Sun,
  Sword,
  Trash2,
  Trophy,
} from 'lucide-react';
import type { EnkaPlayerInfo } from '../types/enka';
import { detectServerFromUid } from '../services/enkaApi';
import type { AppTheme } from '../utils/storage';

export type ShowcaseViewMode = 'live' | 'archive';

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

interface AppNavbarProps {
  uid: string;
  fetchedAt: number;
  cooldownRemaining: number;
  isRefreshing: boolean;
  isSample?: boolean;
  archiveCount: number;
  theme: AppTheme;
  hideUid: boolean;
  onToggleTheme: () => void;
  onToggleHideUid: () => void;
  onRefresh: () => void;
  onSwitchUid: (wipeArchive: boolean) => void;
  onClearAllCache: () => void;
}

export const AppNavbar: React.FC<AppNavbarProps> = ({
  uid,
  fetchedAt,
  cooldownRemaining,
  isRefreshing,
  isSample,
  archiveCount,
  theme,
  hideUid,
  onToggleTheme,
  onToggleHideUid,
  onRefresh,
  onSwitchUid,
  onClearAllCache,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const [wipeArchiveOnSwitch, setWipeArchiveOnSwitch] = useState(false);
  const [clearAllConfirmOpen, setClearAllConfirmOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 10000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <>
      <nav className="sticky top-0 z-30 border-b border-[#d3bc8e]/15 bg-[#0b0e18]/85 backdrop-blur-xl light:border-[#a6844a]/22 light:bg-[#fbf8f2]/88">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-3 py-2 sm:px-6 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#e6d5b2]/25 to-[#caa96c]/20 ring-1 ring-[#d3bc8e]/30 sm:h-8 sm:w-8 light:from-[#b98c3b]/18 light:to-[#9a7128]/15 light:ring-[#a6844a]/35">
              <Sparkles className="h-3.5 w-3.5 text-[#e8d5ad] sm:h-4 sm:w-4 light:text-[#9a7128]" />
            </div>
            <span className="truncate text-sm font-bold tracking-tight text-[#f3ece0] sm:text-base light:text-[#2d3345]">
              Inteyvat
            </span>
            {isSample && (
              <span className="hidden rounded-full border border-[#d99b43]/40 bg-[#d99b43]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#f3ca7a] sm:inline-flex light:border-[#c9872b]/40 light:bg-[#d99b43]/12 light:text-[#8c540b]">
                Sample Showcase
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <span className="mr-1.5 hidden text-xs text-[#9c9487] md:inline light:text-[#7a7264]">
              Updated {formatRelativeTime(fetchedAt, now)}
            </span>

            <button
              type="button"
              disabled={isRefreshing || cooldownRemaining > 0}
              onClick={onRefresh}
              aria-label="Refresh showcase"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#cbc3b4] transition hover:bg-[#d3bc8e]/10 hover:text-[#f3ece0] disabled:cursor-not-allowed disabled:opacity-45 sm:px-2.5 light:text-[#5c5549] light:hover:bg-[#a6844a]/12 light:hover:text-[#2d3345]"
              title={
                cooldownRemaining > 0
                  ? `Enka cache cooldown: ${cooldownRemaining}s`
                  : 'Fetch fresh showcase data from Enka.Network'
              }
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? (
                <span className="hidden sm:inline">Refreshing...</span>
              ) : cooldownRemaining > 0 ? (
                <span className="tabular-nums">
                  <span className="hidden sm:inline">Refresh </span>({cooldownRemaining}s)
                </span>
              ) : (
                <span className="hidden sm:inline">Refresh</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setWipeArchiveOnSwitch(false);
                setSwitchModalOpen(true);
              }}
              title="Switch / Clear UID"
              aria-label="Switch or clear UID"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#cbc3b4] transition hover:bg-[#d3bc8e]/10 hover:text-[#f3ece0] sm:px-2.5 light:text-[#5c5549] light:hover:bg-[#a6844a]/12 light:hover:text-[#2d3345]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Switch UID</span>
            </button>

            <button
              type="button"
              onClick={onToggleHideUid}
              aria-label={hideUid ? 'Show UID' : 'Hide UID'}
              title={hideUid ? 'Show UID in UI & PNG exports' : 'Hide UID in UI & PNG exports'}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition sm:px-2.5 ${
                hideUid
                  ? 'bg-[#d3bc8e]/18 text-[#f3e6cc] hover:bg-[#d3bc8e]/25 light:bg-[#b98c3b]/15 light:text-[#785414] light:hover:bg-[#b98c3b]/22'
                  : 'text-[#cbc3b4] hover:bg-[#d3bc8e]/10 hover:text-[#f3ece0] light:text-[#5c5549] light:hover:bg-[#a6844a]/12 light:hover:text-[#2d3345]'
              }`}
            >
              {hideUid ? (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-[#e8d5ad] light:text-[#9a7128]" />
                  <span className="hidden sm:inline">UID Hidden</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Hide UID</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#cbc3b4] transition hover:bg-[#d3bc8e]/10 hover:text-[#f3ece0] sm:px-2.5 light:text-[#5c5549] light:hover:bg-[#a6844a]/12 light:hover:text-[#2d3345]"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#e8c36e]" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#5c488f]" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            <span className="mx-0.5 h-4 w-px bg-[#d3bc8e]/18 light:bg-[#a6844a]/22" />

            <button
              type="button"
              onClick={() => setClearAllConfirmOpen(true)}
              title="Clear All Cache"
              aria-label="Clear all cache"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-rose-300/90 transition hover:bg-rose-500/15 hover:text-rose-200 sm:px-2.5 light:text-rose-700 light:hover:bg-rose-100/70"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Clear Cache</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Switch / Clear UID Modal */}
      {switchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm light:bg-[#1f1c16]/45">
          <div className="w-full max-w-md rounded-2xl border border-[#d3bc8e]/25 bg-[#121726] p-6 shadow-2xl light:border-[#a6844a]/30 light:bg-[#fbf8f2]">
            <h3 className="text-lg font-bold text-[#f3ece0] light:text-[#2d3345]">Switch or Clear Active UID</h3>
            <p className="mt-1.5 text-sm text-[#a8a095] light:text-[#6b6459]">
              Clears the active UID{hideUid ? '' : <> (<span className="font-mono text-[#ece5d8] light:text-[#2d3345]">{uid}</span>)</>} and returns to the UID entry screen.
            </p>

            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-[#d3bc8e]/16 bg-[#0b0e18]/60 p-3.5 light:border-[#a6844a]/22 light:bg-[#f3eee4]">
              <input
                type="checkbox"
                checked={wipeArchiveOnSwitch}
                onChange={(e) => setWipeArchiveOnSwitch(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#d3bc8e]/30 bg-[#0b0e18] text-rose-500 focus:ring-rose-500 light:border-[#a6844a]/40 light:bg-white"
              />
              <span className="text-xs leading-relaxed text-[#cbc3b4] light:text-[#5c5549]">
                Also wipe the <strong className="text-[#f3ece0] light:text-[#2d3345]">{archiveCount}</strong> locally archived character build(s) and live cache{hideUid ? ' for this account' : <> for UID <span className="font-mono">{uid}</span></>}
              </span>
            </label>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSwitchModalOpen(false)}
                className="cursor-pointer rounded-xl border border-[#d3bc8e]/20 bg-[#d3bc8e]/8 px-4 py-2 text-xs font-medium text-[#cbc3b4] hover:bg-[#d3bc8e]/15 light:border-[#a6844a]/28 light:bg-[#efe9dc] light:text-[#4c453a] light:hover:bg-[#e5dccb]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setSwitchModalOpen(false);
                  onSwitchUid(wipeArchiveOnSwitch);
                }}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-[#e6d5b2] to-[#caa96c] px-4 py-2 text-xs font-bold text-[#231d12] transition hover:brightness-105 light:from-[#b98c3b] light:to-[#9a7128] light:text-[#fffaf0]"
              >
                Switch UID
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Cache Modal */}
      {clearAllConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm light:bg-[#1f1c16]/45">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/35 bg-[#121726] p-6 shadow-2xl light:border-rose-300 light:bg-[#fbf8f2]">
            <div className="flex items-center gap-2.5 text-rose-300 light:text-rose-700">
              <ShieldAlert className="h-5 w-5" />
              <h3 className="text-lg font-bold text-[#f3ece0] light:text-[#2d3345]">Clear All Local Cache?</h3>
            </div>
            <p className="mt-2 text-sm text-[#a8a095] light:text-[#6b6459]">
              This permanently removes your saved UID, cached live showcase responses, all locally archived character builds, and the cached static game metadata store from browser <code className="text-[#ece5d8] light:text-[#2d3345]">localStorage</code>.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setClearAllConfirmOpen(false)}
                className="cursor-pointer rounded-xl border border-[#d3bc8e]/20 bg-[#d3bc8e]/8 px-4 py-2 text-xs font-medium text-[#cbc3b4] hover:bg-[#d3bc8e]/15 light:border-[#a6844a]/28 light:bg-[#efe9dc] light:text-[#4c453a] light:hover:bg-[#e5dccb]"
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
    </>
  );
};

interface ProfileBannerProps {
  uid: string;
  playerInfo?: EnkaPlayerInfo;
  viewMode: ShowcaseViewMode;
  liveCount: number;
  archiveCount: number;
  hideUid: boolean;
  onChangeViewMode: (mode: ShowcaseViewMode) => void;
}

export const ProfileBanner: React.FC<ProfileBannerProps> = ({
  uid,
  playerInfo,
  viewMode,
  liveCount,
  archiveCount,
  hideUid,
  onChangeViewMode,
}) => {
  const [copied, setCopied] = useState(false);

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
    <header className="mb-3 flex flex-col justify-between gap-2.5 border-b border-[#d3bc8e]/14 pb-3 sm:mb-4 sm:gap-3 sm:pb-4 lg:flex-row lg:items-end light:border-[#a6844a]/22">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-extrabold tracking-tight text-[#f3ece0] sm:text-2xl light:text-[#2d3345]">
            {playerInfo?.nickname ?? (hideUid ? 'Traveler' : `Traveler ${uid}`)}
          </h2>

          {server && (
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${server.colorClass}`}
            >
              {server.label}
            </span>
          )}

          {!hideUid && (
            <button
              type="button"
              onClick={handleCopyUid}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#d3bc8e]/15 bg-[#d3bc8e]/8 px-2 py-0.5 font-mono text-[11px] text-[#ded5c4] transition hover:border-[#d3bc8e]/35 hover:text-[#f5efe4] light:border-[#a6844a]/25 light:bg-[#ebe4d5] light:text-[#5c5549] light:hover:border-[#a6844a]/45 light:hover:text-[#2d3345]"
              title="Copy UID"
            >
              UID {uid}
              {copied ? (
                <Check className="h-3 w-3 text-emerald-400 light:text-emerald-700" />
              ) : (
                <Copy className="h-3 w-3 text-[#a8a095] light:text-[#7a7264]" />
              )}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#a8a095] sm:text-xs light:text-[#6b6459]">
          <span className="tabular-nums">
            AR <strong className="text-[#ece5d8] light:text-[#2d3345]">{playerInfo?.level ?? '—'}</strong>
          </span>
          <span className="text-[#d3bc8e]/30 light:text-[#a6844a]/40">·</span>
          <span className="tabular-nums">
            WL <strong className="text-[#ece5d8] light:text-[#2d3345]">{playerInfo?.worldLevel ?? '—'}</strong>
          </span>
          <span className="text-[#d3bc8e]/30 light:text-[#a6844a]/40">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Trophy className="h-3 w-3 text-[#e2ad54] light:text-[#b87b22]" />
            <strong className="text-[#ece5d8] light:text-[#2d3345]">
              {playerInfo?.finishAchievementNum?.toLocaleString('en-US') ?? '—'}
            </strong>
          </span>
          <span className="text-[#d3bc8e]/30 light:text-[#a6844a]/40">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums" title="Spiral Abyss">
            <Sword className="h-3.5 w-3.5 shrink-0 text-[#b57edc] light:text-[#753aa3]" />
            <span className="hidden sm:inline">Abyss</span>{' '}
            <strong className="text-[#ece5d8] light:text-[#2d3345]">{abyssText}</strong>
          </span>
          <span className="text-[#d3bc8e]/30 light:text-[#a6844a]/40">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums" title="Imaginarium Theater">
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#ef7938] light:text-[#b5470d]" />
            {playerInfo?.theaterActIndex ? (
              <>
                IT - <strong className="text-[#ece5d8] light:text-[#2d3345]">{theaterText}</strong>
              </>
            ) : (
              <>
                IT <strong className="text-[#ece5d8] light:text-[#2d3345]">—</strong>
              </>
            )}
          </span>
          {playerInfo?.signature && (
            <>
              <span className="hidden text-[#d3bc8e]/30 sm:inline light:text-[#a6844a]/40">·</span>
              <span className="hidden max-w-md truncate italic text-[#9c9487] sm:inline light:text-[#7a7264]">
                &ldquo;{playerInfo.signature}&rdquo;
              </span>
            </>
          )}
        </div>
      </div>

      {/* Live vs Archive View Switcher */}
      <div className="grid w-full shrink-0 grid-cols-2 rounded-xl bg-[#131929]/85 p-1 ring-1 ring-[#d3bc8e]/16 sm:inline-flex sm:w-auto light:bg-[#e8e0cf]/85 light:ring-[#a6844a]/25">
        <button
          type="button"
          onClick={() => onChangeViewMode('live')}
          className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 ${
            viewMode === 'live'
              ? 'bg-[#d3bc8e]/20 text-[#f3e6cc] ring-1 ring-[#d3bc8e]/45 light:bg-[#fbf8f2] light:text-[#7a5414] light:ring-[#b98c3b]/40 light:shadow-xs'
              : 'text-[#9c9487] hover:text-[#ece5d8] light:text-[#6b6459] light:hover:text-[#2d3345]'
          }`}
        >
          <Layers className="h-3.5 w-3.5 shrink-0" />
          <span className="sm:hidden">Live ({liveCount})</span>
          <span className="hidden sm:inline">Live Showcase ({liveCount})</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeViewMode('archive')}
          className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 ${
            viewMode === 'archive'
              ? 'bg-[#a27bd6]/22 text-[#dfcaf9] ring-1 ring-[#a27bd6]/45 light:bg-[#fbf8f2] light:text-[#5b3191] light:ring-[#8e63c7]/40 light:shadow-xs'
              : 'text-[#9c9487] hover:text-[#ece5d8] light:text-[#6b6459] light:hover:text-[#2d3345]'
          }`}
        >
          <Archive className="h-3.5 w-3.5 shrink-0" />
          <span className="sm:hidden">Archive ({archiveCount})</span>
          <span className="hidden sm:inline">Saved Archive ({archiveCount})</span>
        </button>
      </div>
    </header>
  );
};
