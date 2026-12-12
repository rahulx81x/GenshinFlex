import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { BuildCard } from './components/BuildCard';
import { CharacterStrip } from './components/CharacterStrip';
import { LandingHero } from './components/LandingHero';
import { MultiBuildPngModal } from './components/MultiBuildPngModal';
import { ProfileBanner, AppNavbar, type ShowcaseViewMode } from './components/ProfileBanner';
import { SiteFooter } from './components/SiteFooter';
import {
  mergeWithSampleFallback,
  SAMPLE_ENKA_RESPONSE,
} from './data/sampleShowcase';
import {
  EnkaApiError,
  fetchUidShowcase,
  findMissingStoreKeys,
  hydrateMissingStoreData,
  loadGameStore,
  SAMPLE_UID,
} from './services/enkaApi';
import type {
  ArchivedAvatarEntry,
  CachedGameStore,
  CachedLivePayload,
  ParsedCharacterBuild,
  SplashPosition,
} from './types/enka';
import {
  getDefaultHighlightedSubstats,
  parseAvatarBuild,
} from './utils/enkaParser';
import {
  type AppTheme,
  clearActiveUid,
  clearAllCache,
  clearSplashPosition,
  DEFAULT_SPLASH_POSITION,
  getArchivedAvatars,
  getCachedGameStore,
  getCacheStats,
  getLivePayload,
  getSavedHighlightedSubstats,
  getSavedHideUid,
  getSavedSplashPosition,
  getSavedTheme,
  getSavedUid,
  isGameStoreFresh,
  mergeAvatarsIntoArchive,
  removeArchivedAvatar,
  saveActiveUid,
  saveHideUid,
  saveHighlightedSubstats,
  saveLivePayload,
  saveSplashPosition,
  saveTheme,
} from './utils/storage';

export function App() {
  const [theme, setTheme] = useState<AppTheme>(() => getSavedTheme());
  const [hideUid, setHideUid] = useState<boolean>(() => getSavedHideUid());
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
  const [splashPosMap, setSplashPosMap] = useState<Record<number, SplashPosition>>({});
  const [isMultiPngOpen, setIsMultiPngOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storeSyncError, setStoreSyncError] = useState<string | null>(null);
  const [isStoreSyncing, setIsStoreSyncing] = useState(false);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [cacheVersion, setCacheVersion] = useState(0);
  const attemptedStoreFixRef = useRef<Set<string>>(new Set());
  const forcedRefreshDoneRef = useRef(false);

  // Sync theme class on <html> and persist preference
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
    saveTheme(theme);
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleToggleHideUid = useCallback(() => {
    setHideUid((prev) => {
      const next = !prev;
      saveHideUid(next);
      return next;
    });
  }, []);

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

  // Background refresh static metadata if missing, >24h old, or missing any showcased character/artifact set/weapon
  useEffect(() => {
    if (!activeUid || livePayload?.isSample) return;

    const showCostumeMap = new Map<number, number>();
    for (const s of livePayload?.data.playerInfo?.showAvatarInfoList ?? []) {
      if (s.costumeId) showCostumeMap.set(s.avatarId, s.costumeId);
    }

    const allAvatars = [
      ...(livePayload?.data.avatarInfoList ?? []),
      ...Object.values(archivedMap).map((e) => e.avatar),
    ].map((av) =>
      av.costumeId
        ? av
        : showCostumeMap.has(av.avatarId)
          ? { ...av, costumeId: showCostumeMap.get(av.avatarId) }
          : av
    );

    if (!isGameStoreFresh(store)) {
      setIsStoreSyncing(true);
      loadGameStore()
        .then((fresh) => hydrateMissingStoreData(fresh, allAvatars))
        .then((updated) => {
          setStoreSyncError(null);
          if (updated) {
            setStore(updated);
            setCacheVersion((v) => v + 1);
          }
        })
        .catch((err) => {
          console.warn('[App] Background store refresh failed:', err);
          setStoreSyncError(
            'Unable to download Enka static character/localization store (characters.json / loc.json).'
          );
        })
        .finally(() => {
          setIsStoreSyncing(false);
        });
      return;
    }

    const detected = findMissingStoreKeys(store, allAvatars);
    const avatarFixKey = (a: { avatarId: number; skillDepotId?: number; costumeId?: number }) =>
      `char:${a.avatarId}:${a.skillDepotId ?? ''}:${a.costumeId ?? ''}`;
    const unattemptedAvatars = detected.missingAvatars.filter(
      (a) => !attemptedStoreFixRef.current.has(avatarFixKey(a))
    );
    const unattemptedSets = detected.missingRelicSetIds.filter(
      (id) => !attemptedStoreFixRef.current.has(`relic:${id}`)
    );
    const unattemptedWeapons = detected.missingWeapons.filter(
      (w) => !attemptedStoreFixRef.current.has(`weapon:${w.itemId}`)
    );

    if (
      unattemptedAvatars.length > 0 ||
      unattemptedSets.length > 0 ||
      unattemptedWeapons.length > 0
    ) {
      unattemptedAvatars.forEach((a) => attemptedStoreFixRef.current.add(avatarFixKey(a)));
      unattemptedSets.forEach((id) => attemptedStoreFixRef.current.add(`relic:${id}`));
      unattemptedWeapons.forEach((w) => attemptedStoreFixRef.current.add(`weapon:${w.itemId}`));

      const ensureFresh = forcedRefreshDoneRef.current
        ? Promise.resolve(store)
        : (() => {
            forcedRefreshDoneRef.current = true;
            return loadGameStore(true).catch(() => store);
          })();

      ensureFresh
        .then((fresh) =>
          hydrateMissingStoreData(fresh, allAvatars, {
            avatarIds: new Set(unattemptedAvatars.map((a) => a.avatarId)),
            relicSetIds: new Set(unattemptedSets),
            weaponIds: new Set(unattemptedWeapons.map((w) => w.itemId)),
          })
        )
        .then((updated) => {
          if (updated) {
            setStore(updated);
            setCacheVersion((v) => v + 1);
          }
        })
        .catch((err) => {
          console.warn('[App] Missing store data hydration failed:', err);
        });
    }
  }, [activeUid, store, livePayload, archivedMap]);

  const effectiveStore = useMemo(
    () => (livePayload?.isSample ? mergeWithSampleFallback(store) : store),
    [livePayload?.isSample, store]
  );

  const showCostumeByAvatarId = useMemo(() => {
    const map = new Map<number, number>();
    for (const entry of livePayload?.data.playerInfo?.showAvatarInfoList ?? []) {
      if (entry.costumeId) map.set(entry.avatarId, entry.costumeId);
    }
    return map;
  }, [livePayload?.data.playerInfo?.showAvatarInfoList]);

  const liveBuilds = useMemo<ParsedCharacterBuild[]>(() => {
    const list = livePayload?.data.avatarInfoList ?? [];
    return list.map((av) =>
      parseAvatarBuild(
        av,
        effectiveStore,
        'live',
        undefined,
        showCostumeByAvatarId.get(av.avatarId)
      )
    );
  }, [livePayload, effectiveStore, showCostumeByAvatarId]);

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
        entry.archivedAt,
        showCostumeByAvatarId.get(entry.avatar.avatarId)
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

  const allAvailableBuilds = useMemo<ParsedCharacterBuild[]>(() => {
    const merged = new Map<number, ParsedCharacterBuild>();
    for (const build of liveBuilds) {
      merged.set(build.avatarId, build);
    }
    for (const build of archiveBuilds) {
      if (!merged.has(build.avatarId)) {
        merged.set(build.avatarId, build);
      }
    }
    return Array.from(merged.values());
  }, [liveBuilds, archiveBuilds]);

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

  const getHighlightedPropsForBuild = useCallback(
    (build: ParsedCharacterBuild): string[] => {
      const inState = highlightedMap[build.avatarId];
      if (inState) return inState;
      const saved = getSavedHighlightedSubstats(build.avatarId);
      if (saved) return saved;
      return getDefaultHighlightedSubstats(build);
    },
    [highlightedMap]
  );

  const currentHighlights = useMemo(() => {
    if (!selectedBuild) return [];
    return getHighlightedPropsForBuild(selectedBuild);
  }, [selectedBuild, getHighlightedPropsForBuild]);

  const getSplashPositionForAvatar = useCallback(
    (avatarId: number): SplashPosition => {
      const inState = splashPosMap[avatarId];
      if (inState) return inState;
      const saved = getSavedSplashPosition(avatarId);
      if (saved) return saved;
      return DEFAULT_SPLASH_POSITION;
    },
    [splashPosMap]
  );

  const currentSplashPosition = useMemo(
    () =>
      selectedBuild
        ? getSplashPositionForAvatar(selectedBuild.avatarId)
        : DEFAULT_SPLASH_POSITION,
    [selectedBuild, getSplashPositionForAvatar]
  );

  const handleChangeSplashPosition = useCallback(
    (pos: SplashPosition) => {
      if (!selectedBuild) return;
      const avatarId = selectedBuild.avatarId;
      setSplashPosMap((prev) => ({ ...prev, [avatarId]: pos }));
      saveSplashPosition(avatarId, pos);
    },
    [selectedBuild]
  );

  const handleResetSplashPosition = useCallback(() => {
    if (!selectedBuild) return;
    const avatarId = selectedBuild.avatarId;
    setSplashPosMap((prev) => ({ ...prev, [avatarId]: DEFAULT_SPLASH_POSITION }));
    clearSplashPosition(avatarId);
  }, [selectedBuild]);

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

        let resolvedStore = loadedStore;
        const avatars = data.avatarInfoList ?? [];
        const missing = findMissingStoreKeys(resolvedStore, avatars);
        const hasMissingData =
          missing.missingAvatars.length > 0 ||
          missing.missingRelicSetIds.length > 0 ||
          missing.missingWeapons.length > 0;

        if (hasMissingData) {
          if (!forcedRefreshDoneRef.current) {
            forcedRefreshDoneRef.current = true;
            resolvedStore = await loadGameStore(true).catch(() => resolvedStore);
          }
          resolvedStore = await hydrateMissingStoreData(resolvedStore, avatars).catch(
            () => resolvedStore
          );
        }

        if (resolvedStore) {
          setStore(resolvedStore);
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
    setSplashPosMap({});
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
        theme={theme}
        onToggleTheme={handleToggleTheme}
        cacheSummary={cacheSummary}
        onSubmitUid={(uid) => handleLookupUid(uid, false)}
        onTrySample={handleTrySample}
        onClearAllCache={handleClearAllCache}
      />
    );
  }

  const isShowcaseEmpty = liveBuilds.length === 0;

  return (
    <>
      <AppNavbar
        uid={activeUid}
        fetchedAt={livePayload.fetchedAt}
        cooldownRemaining={cooldownRemaining}
        isRefreshing={isRefreshing}
        isSample={livePayload.isSample}
        archiveCount={archiveBuilds.length}
        theme={theme}
        hideUid={hideUid}
        onToggleTheme={handleToggleTheme}
        onToggleHideUid={handleToggleHideUid}
        onRefresh={() => handleLookupUid(activeUid, true)}
        onSwitchUid={handleSwitchUid}
        onClearAllCache={handleClearAllCache}
      />
      <main className="mx-auto max-w-[1440px] px-2.5 pt-3 pb-8 sm:px-6 sm:pt-5">
        <ProfileBanner
          uid={activeUid}
          playerInfo={livePayload.data.playerInfo}
          viewMode={viewMode}
          liveCount={liveBuilds.length}
          archiveCount={archiveBuilds.length}
          hideUid={hideUid}
          onChangeViewMode={setViewMode}
        />

      {/* Metadata sync warning if static store could not be loaded */}
      {storeSyncError && !livePayload.isSample && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 light:border-amber-300 light:bg-amber-50 light:text-amber-800">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 light:text-amber-600" />
            <span>{storeSyncError}</span>
          </div>
          <button
            type="button"
            disabled={isStoreSyncing}
            onClick={() => {
              setIsStoreSyncing(true);
              setStoreSyncError(null);
              loadGameStore(true)
                .then((fresh) => {
                  const allAvatars = [
                    ...(livePayload?.data.avatarInfoList ?? []),
                    ...Object.values(archivedMap).map((e) => e.avatar),
                  ];
                  return hydrateMissingStoreData(fresh, allAvatars);
                })
                .then((updated) => {
                  if (updated) {
                    setStore(updated);
                    setCacheVersion((v) => v + 1);
                  }
                })
                .catch(() => {
                  setStoreSyncError(
                    'Still unable to download Enka static character/localization store.'
                  );
                })
                .finally(() => setIsStoreSyncing(false));
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-50 light:border-amber-400 light:bg-amber-100 light:text-amber-900 light:hover:bg-amber-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isStoreSyncing ? 'animate-spin' : ''}`} />
            {isStoreSyncing ? 'Syncing...' : 'Retry Metadata Sync'}
          </button>
        </div>
      )}

      {/* Non-blocking error toast/banner during refresh */}
      {error && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 light:border-rose-300 light:bg-rose-50 light:text-rose-800">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 light:text-rose-600" />
            <span>
              {error}
              {rateLimitSeconds > 0 && ` (Retry in ${rateLimitSeconds}s)`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="cursor-pointer text-xs font-semibold text-rose-300 hover:text-white light:text-rose-600 light:hover:text-rose-900"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Private or Empty Live Showcase Warning */}
      {viewMode === 'live' && isShowcaseEmpty ? (
        <div className="rounded-3xl border border-amber-500/25 bg-[#0f1420]/90 p-8 text-center light:border-amber-300 light:bg-white light:shadow-sm">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-400 light:text-amber-600" />
          <h3 className="mt-3 text-lg font-bold text-white light:text-slate-900">
            Character Showcase is Empty or Hidden
          </h3>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-400 light:text-slate-600">
            Enka.Network returned player info for{' '}
            <span className="font-mono text-slate-200 light:text-slate-800">
              {hideUid ? 'this account' : `UID ${activeUid}`}
            </span>, but{' '}
            <code className="text-slate-300 light:text-slate-800">avatarInfoList</code> is empty. Enable{' '}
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
                className="cursor-pointer rounded-xl border border-purple-400/30 bg-purple-500/15 px-4 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-500/25 light:border-purple-300 light:bg-purple-50 light:text-purple-700 light:hover:bg-purple-100"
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
              playerInfo={livePayload.data.playerInfo}
              isLive={liveAvatarIds.has(selectedBuild.avatarId)}
              theme={theme}
              hideUid={hideUid}
              highlightedProps={currentHighlights}
              splashPosition={currentSplashPosition}
              onChangeSplashPosition={handleChangeSplashPosition}
              onResetSplashPosition={handleResetSplashPosition}
              onToggleSubstatHighlight={handleToggleSubstatHighlight}
              onResetHighlights={handleResetHighlights}
              onRemoveArchived={handleRemoveArchived}
              onOpenMultiPng={() => setIsMultiPngOpen(true)}
            />
          ) : (
            <div className="rounded-2xl border border-white/10 bg-[#0f1420]/70 p-10 text-center text-sm text-slate-400 light:border-slate-200 light:bg-white light:text-slate-500">
              No character builds in this view yet.
            </div>
          )}
        </>
      )}

      <MultiBuildPngModal
        isOpen={isMultiPngOpen}
        onClose={() => setIsMultiPngOpen(false)}
        allBuilds={allAvailableBuilds}
        initialSelectedAvatarId={selectedAvatarId}
        liveAvatarIds={liveAvatarIds}
        uid={activeUid}
        playerInfo={livePayload.data.playerInfo}
        theme={theme}
        hideUid={hideUid}
        onToggleHideUid={handleToggleHideUid}
        getHighlightedProps={getHighlightedPropsForBuild}
        getSplashPosition={getSplashPositionForAvatar}
      />

      <SiteFooter />
      </main>
    </>
  );
}

export default App;
