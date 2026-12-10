import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { BuildCard } from './components/BuildCard';
import { CharacterStrip } from './components/CharacterStrip';
import { LandingHero } from './components/LandingHero';
import { ProfileBanner, type ShowcaseViewMode } from './components/ProfileBanner';
import {
  mergeWithSampleFallback,
  SAMPLE_ENKA_RESPONSE,
} from './data/sampleShowcase';
import {
  EnkaApiError,
  fetchUidShowcase,
  loadGameStore,
  SAMPLE_UID,
} from './services/enkaApi';
import type {
  ArchivedAvatarEntry,
  CachedGameStore,
  CachedLivePayload,
  ParsedCharacterBuild,
} from './types/enka';
import {
  getDefaultHighlightedSubstats,
  parseAvatarBuild,
} from './utils/enkaParser';
import {
  clearActiveUid,
  clearAllCache,
  getArchivedAvatars,
  getCachedGameStore,
  getCacheStats,
  getLivePayload,
  getSavedHighlightedSubstats,
  getSavedUid,
  isGameStoreFresh,
  mergeAvatarsIntoArchive,
  removeArchivedAvatar,
  saveActiveUid,
  saveHighlightedSubstats,
  saveLivePayload,
} from './utils/storage';

export function App() {
  const [activeUid, setActiveUid] = useState<string | null>(() => getSavedUid());
  const [store, setStore] = useState<CachedGameStore | null>(() => getCachedGameStore());
  const [livePayload, setLivePayload] = useState<CachedLivePayload | null>(() => {
    const uid = getSavedUid();
    return uid ? getLivePayload(uid) : null;
  });
  const [archivedMap, setArchivedMap] = useState<Record<string, ArchivedAvatarEntry>>(() => {
    const uid = getSavedUid();
    return uid ? getArchivedAvatars(uid) : {};
  });

  const [viewMode, setViewMode] = useState<ShowcaseViewMode>('live');
  const [selectedAvatarId, setSelectedAvatarId] = useState<number | null>(null);
  const [highlightedMap, setHighlightedMap] = useState<Record<number, string[]>>({});

  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [cacheVersion, setCacheVersion] = useState(0);

  // Tick down both Enka TTL refresh cooldown & 429 rate-limit timer
  useEffect(() => {
    const updateTimers = () => {
      if (livePayload) {
        const expiresAt = livePayload.fetchedAt + livePayload.ttl * 1000;
        const left = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
        setCooldownRemaining(left);
      } else {
        setCooldownRemaining(0);
      }
      setRateLimitSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    };

    updateTimers();
    const id = window.setInterval(updateTimers, 1000);
    return () => window.clearInterval(id);
  }, [livePayload]);

  // Background refresh static metadata ONLY if missing or >24h old
  useEffect(() => {
    if (activeUid && !isGameStoreFresh(store)) {
      loadGameStore()
        .then((fresh) => {
          setStore(fresh);
          setCacheVersion((v) => v + 1);
        })
        .catch((err) => {
          console.warn('[App] Background store refresh failed:', err);
        });
    }
  }, [activeUid, store]);

  const effectiveStore = useMemo(
    () => (livePayload?.isSample ? mergeWithSampleFallback(store) : store),
    [livePayload?.isSample, store]
  );

  const liveBuilds = useMemo<ParsedCharacterBuild[]>(() => {
    const list = livePayload?.data.avatarInfoList ?? [];
    return list.map((av) => parseAvatarBuild(av, effectiveStore, 'live'));
  }, [livePayload, effectiveStore]);

  const liveAvatarIds = useMemo(
    () => new Set(liveBuilds.map((b) => b.avatarId)),
    [liveBuilds]
  );

  const archiveBuilds = useMemo<ParsedCharacterBuild[]>(() => {
    const entries = Object.values(archivedMap);
    const parsed = entries.map((entry) =>
      parseAvatarBuild(
        entry.avatar,
        effectiveStore,
        liveAvatarIds.has(entry.avatar.avatarId) ? 'live' : 'archive',
        entry.archivedAt
      )
    );
    // Keep live characters first in live order, then archived-only sorted newest first
    const liveOrder = new Map(liveBuilds.map((b, i) => [b.avatarId, i]));
    parsed.sort((a, b) => {
      const aLive = liveOrder.get(a.avatarId);
      const bLive = liveOrder.get(b.avatarId);
      if (aLive !== undefined && bLive !== undefined) return aLive - bLive;
      if (aLive !== undefined) return -1;
      if (bLive !== undefined) return 1;
      return (b.archivedAt ?? 0) - (a.archivedAt ?? 0);
    });
    return parsed;
  }, [archivedMap, effectiveStore, liveAvatarIds, liveBuilds]);

  const displayedBuilds = viewMode === 'live' ? liveBuilds : archiveBuilds;

  // Auto-select first character when list changes or selection disappears
  useEffect(() => {
    if (displayedBuilds.length === 0) {
      setSelectedAvatarId(null);
      return;
    }
    if (!displayedBuilds.some((b) => b.avatarId === selectedAvatarId)) {
      setSelectedAvatarId(displayedBuilds[0].avatarId);
    }
  }, [displayedBuilds, selectedAvatarId]);

  const selectedBuild = useMemo(
    () => displayedBuilds.find((b) => b.avatarId === selectedAvatarId) ?? null,
    [displayedBuilds, selectedAvatarId]
  );

  const currentHighlights = useMemo(() => {
    if (!selectedBuild) return [];
    const inState = highlightedMap[selectedBuild.avatarId];
    if (inState) return inState;
    const saved = getSavedHighlightedSubstats(selectedBuild.avatarId);
    if (saved) return saved;
    return getDefaultHighlightedSubstats(selectedBuild);
  }, [highlightedMap, selectedBuild]);

  const handleToggleSubstatHighlight = useCallback(
    (prop: string) => {
      if (!selectedBuild) return;
      const avatarId = selectedBuild.avatarId;
      const next = currentHighlights.includes(prop)
        ? currentHighlights.filter((p) => p !== prop)
        : [...currentHighlights, prop];
      setHighlightedMap((prev) => ({ ...prev, [avatarId]: next }));
      saveHighlightedSubstats(avatarId, next);
    },
    [selectedBuild, currentHighlights]
  );

  const handleResetHighlights = useCallback(() => {
    if (!selectedBuild) return;
    const defaults = getDefaultHighlightedSubstats(selectedBuild);
    setHighlightedMap((prev) => ({ ...prev, [selectedBuild.avatarId]: defaults }));
    saveHighlightedSubstats(selectedBuild.avatarId, defaults);
  }, [selectedBuild]);

  const handleLookupUid = useCallback(
    async (uid: string, isRefreshAction = false) => {
      setError(null);
      if (isRefreshAction) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const [loadedStore, { data }] = await Promise.all([
          loadGameStore().catch(() => getCachedGameStore()),
          fetchUidShowcase(uid),
        ]);

        if (loadedStore) {
          setStore(loadedStore);
        }

        saveActiveUid(uid);
        const savedLive = saveLivePayload(uid, data, data.ttl ?? 60, false);
        const updatedArchive = mergeAvatarsIntoArchive(uid, data.avatarInfoList ?? []);

        setActiveUid(uid);
        setLivePayload(savedLive);
        setArchivedMap(updatedArchive);
        if ((data.avatarInfoList?.length ?? 0) === 0 && Object.keys(updatedArchive).length > 0) {
          setViewMode('archive');
        } else {
          setViewMode('live');
        }
        setCacheVersion((v) => v + 1);
      } catch (err) {
        if (err instanceof EnkaApiError) {
          setError(err.message);
          if (err.status === 429 && err.retryAfterSeconds) {
            setRateLimitSeconds(err.retryAfterSeconds);
          }
        } else {
          setError('Unexpected error while fetching player showcase.');
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  const handleTrySample = useCallback(async () => {
    setError(null);
    setIsLoading(true);
    try {
      const loadedStore = await loadGameStore().catch(() => null);
      const mergedStore = mergeWithSampleFallback(loadedStore ?? getCachedGameStore());
      setStore(mergedStore);

      saveActiveUid(SAMPLE_UID);
      const savedLive = saveLivePayload(
        SAMPLE_UID,
        SAMPLE_ENKA_RESPONSE,
        SAMPLE_ENKA_RESPONSE.ttl ?? 60,
        true
      );
      const updatedArchive = mergeAvatarsIntoArchive(
        SAMPLE_UID,
        SAMPLE_ENKA_RESPONSE.avatarInfoList ?? []
      );

      setActiveUid(SAMPLE_UID);
      setLivePayload(savedLive);
      setArchivedMap(updatedArchive);
      setViewMode('live');
      setCacheVersion((v) => v + 1);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleSwitchUid = useCallback(
    (wipeArchive: boolean) => {
      clearActiveUid(activeUid, wipeArchive);
      setActiveUid(null);
      setLivePayload(null);
      setArchivedMap({});
      setSelectedAvatarId(null);
      setError(null);
      setCacheVersion((v) => v + 1);
    },
    [activeUid]
  );

  const handleClearAllCache = useCallback(() => {
    clearAllCache();
    setActiveUid(null);
    setStore(null);
    setLivePayload(null);
    setArchivedMap({});
    setHighlightedMap({});
    setSelectedAvatarId(null);
    setError(null);
    setRateLimitSeconds(0);
    setCooldownRemaining(0);
    setCacheVersion((v) => v + 1);
  }, []);

  const handleRemoveArchived = useCallback(
    (avatarId: number) => {
      if (!activeUid) return;
      const updated = removeArchivedAvatar(activeUid, avatarId);
      setArchivedMap(updated);
      setCacheVersion((v) => v + 1);
    },
    [activeUid]
  );

  const cacheSummary = useMemo(() => {
    void cacheVersion;
    return getCacheStats();
  }, [cacheVersion]);

  // Landing screen when no active UID or live payload exists
  if (!activeUid || !livePayload) {
    return (
      <LandingHero
        initialUid={activeUid ?? ''}
        isLoading={isLoading}
        error={error}
        rateLimitSeconds={rateLimitSeconds}
        cacheSummary={cacheSummary}
        onSubmitUid={(uid) => handleLookupUid(uid, false)}
        onTrySample={handleTrySample}
        onClearAllCache={handleClearAllCache}
      />
    );
  }

  const isShowcaseEmpty = liveBuilds.length === 0;

  return (
    <main className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 sm:py-6">
      <ProfileBanner
        uid={activeUid}
        playerInfo={livePayload.data.playerInfo}
        fetchedAt={livePayload.fetchedAt}
        cooldownRemaining={cooldownRemaining}
        isRefreshing={isRefreshing}
        isSample={livePayload.isSample}
        viewMode={viewMode}
        liveCount={liveBuilds.length}
        archiveCount={archiveBuilds.length}
        onChangeViewMode={setViewMode}
        onRefresh={() => handleLookupUid(activeUid, true)}
        onSwitchUid={handleSwitchUid}
        onClearAllCache={handleClearAllCache}
      />

      {/* Non-blocking error toast/banner during refresh */}
      {error && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>
              {error}
              {rateLimitSeconds > 0 && ` (Retry in ${rateLimitSeconds}s)`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="cursor-pointer text-xs font-semibold text-rose-300 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Private or Empty Live Showcase Warning */}
      {viewMode === 'live' && isShowcaseEmpty ? (
        <div className="rounded-3xl border border-amber-500/25 bg-[#0f1420]/90 p-8 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-400" />
          <h3 className="mt-3 text-lg font-bold text-white">
            Character Showcase is Empty or Hidden
          </h3>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-400">
            Enka.Network returned player info for UID{' '}
            <span className="font-mono text-slate-200">{activeUid}</span>, but{' '}
            <code className="text-slate-300">avatarInfoList</code> is empty. Enable{' '}
            <strong>&lsquo;Show Character Details&rsquo;</strong> in your in-game profile showcase, add characters to your showcase, and log out or enter/exit your Serenitea Pot to sync.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={isRefreshing || cooldownRemaining > 0}
              onClick={() => handleLookupUid(activeUid, true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              {cooldownRemaining > 0 ? `Retry (${cooldownRemaining}s)` : 'Check Again'}
            </button>
            {archiveBuilds.length > 0 && (
              <button
                type="button"
                onClick={() => setViewMode('archive')}
                className="cursor-pointer rounded-xl border border-purple-400/30 bg-purple-500/15 px-4 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-500/25"
              >
                View {archiveBuilds.length} Saved Archive Build(s)
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <CharacterStrip
            builds={displayedBuilds}
            selectedAvatarId={selectedAvatarId}
            liveAvatarIds={liveAvatarIds}
            onSelect={setSelectedAvatarId}
            onRemoveArchived={handleRemoveArchived}
          />

          {selectedBuild ? (
            <BuildCard
              build={selectedBuild}
              uid={activeUid}
              nickname={livePayload.data.playerInfo?.nickname}
              isLive={liveAvatarIds.has(selectedBuild.avatarId)}
              highlightedProps={currentHighlights}
              onToggleSubstatHighlight={handleToggleSubstatHighlight}
              onResetHighlights={handleResetHighlights}
              onRemoveArchived={handleRemoveArchived}
            />
          ) : (
            <div className="rounded-2xl border border-white/10 bg-[#0f1420]/70 p-10 text-center text-sm text-slate-400">
              No character builds in this view yet.
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default App;
