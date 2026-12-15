import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnalyticsOverview } from './components/AnalyticsOverview';
import { ConfirmModal } from './components/ConfirmModal';
import { FaqSection } from './components/FaqSection';
import { Header } from './components/Header';
import { HeroShortener } from './components/HeroShortener';
import { BrandPulseIcon, SortArrowIcon } from './components/Icons';
import { LegalModal } from './components/LegalModal';
import { LinkInspectorDrawer } from './components/LinkInspectorDrawer';
import { LinksWorkspace } from './components/LinksWorkspace';
import { QrModal } from './components/QrModal';
import { ToastContainer } from './components/ToastContainer';
import { useClipboard } from './hooks/useClipboard';
import { useTheme } from './hooks/useTheme';
import { useToast } from './hooks/useToast';
import {
  createShortUrl,
  deleteShortUrl,
  fetchAllUrls,
  fetchAnalyticsSummary,
  fetchHealth,
  fetchUrlStats,
  humanizeError,
  purgeExpiredUrls,
} from './lib/api';
import { buildDemoUrls } from './lib/demoData';
import {
  buildExportCsv,
  computeSummaryFromUrls,
  isExpired,
  sortAndFilterUrls,
} from './lib/format';
import type {
  AnalyticsSummary,
  ApiConnectionState,
  HealthStatus,
  RateLimitInfo,
  SortDir,
  SortField,
  StatusFilter,
  UrlItem,
  UrlStats,
} from './types/url';

const POLL_INTERVAL_MS = 3000;

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { toasts, showToast, dismissToast } = useToast();
  const { copiedKey, copy } = useClipboard((msg) => showToast(msg, 'error'));

  const [urls, setUrls] = useState<UrlItem[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [apiState, setApiState] = useState<ApiConnectionState>('connecting');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<Date | null>(null);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [rateLimit, setRateLimit] = useState<RateLimitInfo | null>(null);
  const [lastCreated, setLastCreated] = useState<UrlItem | null>(null);
  const [newlyCreatedCode, setNewlyCreatedCode] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortKey, setSortKey] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const [inspectorCode, setInspectorCode] = useState<string | null>(null);
  const [inspectorStats, setInspectorStats] = useState<UrlStats | null>(null);
  const [inspectorLoading, setInspectorLoading] = useState(false);
  const [inspectorError, setInspectorError] = useState<string | null>(null);
  const [inspectorStale, setInspectorStale] = useState(false);

  const [qrTarget, setQrTarget] = useState<{ shortCode: string; shortUrl: string } | null>(null);
  const [confirmState, setConfirmState] = useState<
    | { kind: 'delete'; shortCode: string }
    | { kind: 'purge'; expiredCount: number }
    | null
  >(null);
  const [confirmPending, setConfirmPending] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [legalKind, setLegalKind] = useState<'terms' | 'privacy' | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const mutationVersionRef = useRef(0);
  const inFlightRef = useRef<Promise<boolean> | null>(null);
  const prevApiStateRef = useRef<ApiConnectionState>('connecting');

  const handleCopy = useCallback(
    async (text: string, key: string) => {
      const ok = await copy(text, key);
      if (ok) showToast('Copied to clipboard', 'success');
    },
    [copy, showToast],
  );

  const loadInspectorStats = useCallback(
    async (shortCode: string, silent: boolean) => {
      if (isDemoMode) {
        const match = urls.find((u) => u.shortCode === shortCode);
        if (match) {
          setInspectorStats({
            originalUrl: match.originalUrl,
            shortCode: match.shortCode,
            shortUrl: match.shortUrl,
            clickCount: match.clickCount,
            createdAt: match.createdAt,
            expiresAt: match.expiresAt,
            status: isExpired(match) ? 'EXPIRED' : 'ACTIVE',
          });
          setInspectorError(null);
          setInspectorLoading(false);
          return;
        }
      }

      if (!silent) {
        setInspectorLoading(true);
        setInspectorError(null);
      }

      try {
        const stats = await fetchUrlStats(shortCode);
        setInspectorStats(stats);
        setInspectorError(null);
        setInspectorStale(false);
      } catch (err) {
        if (silent) {
          setInspectorStale(true);
        } else {
          setInspectorError(humanizeError(err));
        }
      } finally {
        if (!silent) setInspectorLoading(false);
      }
    },
    [isDemoMode, urls],
  );

  const loadData = useCallback(
    async (manual = false): Promise<boolean> => {
      if (isDemoMode) return true;
      if (inFlightRef.current) return inFlightRef.current;

      if (manual) setRefreshing(true);
      const versionAtStart = mutationVersionRef.current;

      const task = (async () => {
        try {
          const [urlsResult, summaryResult, healthResult] = await Promise.all([
            fetchAllUrls(),
            fetchAnalyticsSummary().catch(() => null),
            fetchHealth().catch(() => null),
          ]);

          if (versionAtStart !== mutationVersionRef.current) {
            return true;
          }

          setUrls(urlsResult.urls);
          setLatencyMs(urlsResult.latencyMs);
          setLastSyncAt(new Date());
          setHasLoadedOnce(true);
          setSummary(summaryResult ?? computeSummaryFromUrls(urlsResult.urls));
          setHealth(healthResult);

          const nextState: ApiConnectionState =
            healthResult && healthResult.status !== 'UP' ? 'degraded' : 'online';

          if (prevApiStateRef.current === 'offline' && nextState === 'online') {
            showToast('Backend connection restored', 'success');
          }
          prevApiStateRef.current = nextState;
          setApiState(nextState);

          return true;
        } catch {
          setLatencyMs(null);
          setHealth(null);
          prevApiStateRef.current = 'offline';
          setApiState('offline');
          return false;
        } finally {
          inFlightRef.current = null;
          if (manual) setRefreshing(false);
        }
      })();

      inFlightRef.current = task;
      return task;
    },
    [isDemoMode, showToast],
  );

  useEffect(() => {
    if (isDemoMode) return;
    void loadData();

    const interval = setInterval(() => {
      if (!document.hidden) {
        void loadData();
      }
    }, POLL_INTERVAL_MS);

    const onFocus = () => {
      void loadData();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [isDemoMode, loadData]);

  useEffect(() => {
    if (inspectorCode && !isDemoMode && hasLoadedOnce) {
      void loadInspectorStats(inspectorCode, true);
    }
  }, [lastSyncAt, inspectorCode, isDemoMode, hasLoadedOnce, loadInspectorStats]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping = target ? /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) : false;

      if (
        e.key === '/' &&
        !isTyping &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !qrTarget &&
        !confirmState &&
        !legalKind &&
        !inspectorCode
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (e.key === 'Escape') {
        if (qrTarget) {
          setQrTarget(null);
        } else if (confirmState) {
          if (!confirmPending) setConfirmState(null);
        } else if (legalKind) {
          setLegalKind(null);
        } else if (inspectorCode) {
          setInspectorCode(null);
        } else if (document.activeElement === searchInputRef.current && searchQuery) {
          setSearchQuery('');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [qrTarget, confirmState, confirmPending, legalKind, inspectorCode, searchQuery]);

  const enterDemoMode = useCallback(() => {
    const demo = buildDemoUrls();
    setIsDemoMode(true);
    setHasLoadedOnce(true);
    setUrls(demo);
    setSummary(computeSummaryFromUrls(demo));
    setLastCreated(null);
    setInspectorCode(null);
    showToast('Demo mode active: exploring sample links', 'info');
  }, [showToast]);

  const toggleDemoMode = useCallback(() => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setHasLoadedOnce(false);
      setApiState('connecting');
      setLastCreated(null);
      setInspectorCode(null);
      showToast('Reconnecting to live backend…', 'info');
    } else {
      enterDemoMode();
    }
  }, [isDemoMode, enterDemoMode, showToast]);

  const handleCreate = useCallback(
    async (payload: { originalUrl: string; expiresAt: string | null; customAlias?: string }) => {
      if (isDemoMode) {
        const code = payload.customAlias || Math.random().toString(36).slice(2, 8);
        if (urls.some((u) => u.shortCode.toLowerCase() === code.toLowerCase())) {
          throw new Error('This custom alias is already in use in demo data.');
        }
        const created: UrlItem = {
          id: Date.now(),
          originalUrl: payload.originalUrl,
          shortCode: code,
          shortUrl: `${window.location.origin}/${code}`,
          clickCount: 0,
          createdAt: new Date().toISOString(),
          expiresAt: payload.expiresAt,
        };
        const next = [created, ...urls];
        setUrls(next);
        setSummary(computeSummaryFromUrls(next));
        setLastCreated(created);
        setNewlyCreatedCode(created.shortCode);
        setTimeout(() => setNewlyCreatedCode(null), 2500);
        showToast(`Created demo link /${created.shortCode}`, 'success');
        return created;
      }

      try {
        const { data, rateLimit: nextRateLimit } = await createShortUrl(payload);
        if (nextRateLimit) setRateLimit(nextRateLimit);
        mutationVersionRef.current += 1;
        setLastCreated(data);
        setNewlyCreatedCode(data.shortCode);
        setTimeout(() => setNewlyCreatedCode(null), 2500);
        showToast(`Short link /${data.shortCode} created`, 'success');
        void loadData();
        return data;
      } catch (err) {
        throw new Error(humanizeError(err));
      }
    },
    [isDemoMode, urls, loadData, showToast],
  );

  const handleInspect = useCallback(
    (shortCode: string) => {
      setInspectorCode(shortCode);
      setInspectorStale(false);
      const localMatch = urls.find((u) => u.shortCode === shortCode);
      if (localMatch) {
        setInspectorStats({
          originalUrl: localMatch.originalUrl,
          shortCode: localMatch.shortCode,
          shortUrl: localMatch.shortUrl,
          clickCount: localMatch.clickCount,
          createdAt: localMatch.createdAt,
          expiresAt: localMatch.expiresAt,
          status: isExpired(localMatch) ? 'EXPIRED' : 'ACTIVE',
        });
      } else {
        setInspectorStats(null);
      }
      void loadInspectorStats(shortCode, Boolean(localMatch));
    },
    [urls, loadInspectorStats],
  );

  const handleConfirmAction = useCallback(async () => {
    if (!confirmState || confirmPending) return;
    setConfirmPending(true);
    setConfirmError(null);

    try {
      if (confirmState.kind === 'delete') {
        const code = confirmState.shortCode;
        if (!isDemoMode) {
          await deleteShortUrl(code);
        }
        mutationVersionRef.current += 1;
        const next = urls.filter((u) => u.shortCode !== code);
        setUrls(next);
        setSummary(computeSummaryFromUrls(next));
        if (inspectorCode === code) setInspectorCode(null);
        if (lastCreated?.shortCode === code) setLastCreated(null);
        setConfirmState(null);
        showToast(`Deleted /${code}`, 'success');
        if (!isDemoMode) void loadData();
      } else {
        let count = confirmState.expiredCount;
        if (!isDemoMode) {
          const res = await purgeExpiredUrls();
          count = res.deletedCount;
        }
        mutationVersionRef.current += 1;
        const next = urls.filter((u) => !isExpired(u));
        setUrls(next);
        setSummary(computeSummaryFromUrls(next));
        if (inspectorCode && urls.some((u) => u.shortCode === inspectorCode && isExpired(u))) {
          setInspectorCode(null);
        }
        setConfirmState(null);
        showToast(`Purged ${count} expired link${count === 1 ? '' : 's'}`, 'success');
        if (!isDemoMode) void loadData();
      }
    } catch (err) {
      setConfirmError(humanizeError(err));
    } finally {
      setConfirmPending(false);
    }
  }, [confirmState, confirmPending, isDemoMode, urls, inspectorCode, lastCreated, showToast, loadData]);

  const handleSortChange = useCallback(
    (key: SortField) => {
      if (sortKey === key) {
        setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortKey(key);
        setSortDir(key === 'clickCount' || key === 'createdAt' ? 'desc' : 'asc');
      }
    },
    [sortKey],
  );

  const filteredUrls = useMemo(
    () => sortAndFilterUrls(urls, searchQuery, statusFilter, sortKey, sortDir),
    [urls, searchQuery, statusFilter, sortKey, sortDir],
  );

  const effectiveSummary = useMemo(
    () => summary ?? computeSummaryFromUrls(urls),
    [summary, urls],
  );

  const handleExportCsv = useCallback(() => {
    const csv = buildExportCsv(filteredUrls);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linkpulse-links-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      `Exported ${filteredUrls.length} link${filteredUrls.length === 1 ? '' : 's'} to CSV`,
      'success',
    );
  }, [filteredUrls, showToast]);

  return (
    <div id="top" className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-[var(--surface)] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-[var(--accent)] focus:shadow-[var(--card-shadow)]"
      >
        Skip to main content
      </a>

      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        apiState={apiState}
        health={health}
        latencyMs={latencyMs}
        isDemoMode={isDemoMode}
        onToggleDemo={toggleDemoMode}
        onLookupCode={handleInspect}
      />

      <main id="main-content" className="flex-1">
        <HeroShortener
          urls={urls}
          summary={effectiveSummary}
          hasLoadedOnce={hasLoadedOnce}
          isDemoMode={isDemoMode}
          rateLimit={rateLimit}
          lastCreated={lastCreated}
          copiedKey={copiedKey}
          onCreate={handleCreate}
          onDismissResult={() => setLastCreated(null)}
          onCopy={handleCopy}
          onOpenQr={(item) => setQrTarget({ shortCode: item.shortCode, shortUrl: item.shortUrl })}
          onInspect={handleInspect}
          onOpenLegal={setLegalKind}
          onEnterDemo={toggleDemoMode}
        />

        <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
          {(hasLoadedOnce || isDemoMode || apiState === 'connecting') && (
            <AnalyticsOverview
              summary={effectiveSummary}
              urls={urls}
              loading={!hasLoadedOnce && !isDemoMode && apiState === 'connecting'}
              onInspect={handleInspect}
              onRequestPurge={() => {
                const expiredCount = urls.filter(isExpired).length;
                if (expiredCount > 0) {
                  setConfirmError(null);
                  setConfirmState({ kind: 'purge', expiredCount });
                }
              }}
            />
          )}

          <div id="links-section">
            <LinksWorkspace
              allUrls={urls}
              filteredUrls={filteredUrls}
              hasLoadedOnce={hasLoadedOnce}
              isDemoMode={isDemoMode}
              apiState={apiState}
              health={health}
              lastSyncAt={lastSyncAt}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              searchInputRef={searchInputRef}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              sortKey={sortKey}
              sortDir={sortDir}
              onSortChange={handleSortChange}
              onMobileSortChange={(k, d) => {
                setSortKey(k);
                setSortDir(d);
              }}
              selectedCode={inspectorCode}
              newlyCreatedCode={newlyCreatedCode}
              copiedKey={copiedKey}
              onCopy={handleCopy}
              onOpenQr={(item) => setQrTarget({ shortCode: item.shortCode, shortUrl: item.shortUrl })}
              onInspect={handleInspect}
              onDelete={(shortCode) => {
                setConfirmError(null);
                setConfirmState({ kind: 'delete', shortCode });
              }}
              onPurgeExpired={() => {
                const expiredCount = urls.filter(isExpired).length;
                if (expiredCount > 0) {
                  setConfirmError(null);
                  setConfirmState({ kind: 'purge', expiredCount });
                }
              }}
              onRefresh={() => void loadData(true)}
              refreshing={refreshing}
              onLoadDemo={enterDemoMode}
              onExportCsv={handleExportCsv}
            />
          </div>

          <FaqSection />
        </div>
      </main>

      <footer
        className="border-t border-[#143c57] py-7 text-xs text-[#cbd5e1]"
        style={{ backgroundColor: 'var(--nav-bg)' }}
      >
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold tracking-tight text-[#f8fafc] uppercase">
              <BrandPulseIcon className="h-4 w-4 text-[#45b37c]" />
              <span>LinkPulse</span>
            </div>
            <p className="text-[11px] text-[#9fb6c9]">
              React 19 + TypeScript + Tailwind CSS v4 · Powered by Spring Boot 3 &amp; PostgreSQL 16
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#dce6ef]">
            <button type="button" onClick={() => setLegalKind('terms')} className="hover:text-[#f8fafc]">
              Terms of Service
            </button>
            <button type="button" onClick={() => setLegalKind('privacy')} className="hover:text-[#f8fafc]">
              Privacy Policy
            </button>
            <a
              href="https://github.com/kritagya025/URL_SHORTNER-LinkPluse-"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#f8fafc]"
            >
              GitHub Source
            </a>
            <span className="rounded-md border border-[#1e4967] bg-[#0b334f] px-2.5 py-0.5 font-mono text-[11px] text-[#b9d6e5]">
              {isDemoMode
                ? 'Demo dataset'
                : latencyMs !== null
                  ? `API ${latencyMs} ms`
                  : 'API --'}
            </span>
          </div>
        </div>
      </footer>

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          className="fixed right-5 bottom-16 z-30 flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] shadow-[var(--card-shadow)] hover:bg-[var(--surface-subtle)]"
        >
          <SortArrowIcon className="h-4 w-4" />
        </button>
      )}

      <LinkInspectorDrawer
        open={Boolean(inspectorCode)}
        shortCode={inspectorCode}
        stats={inspectorStats}
        totalSystemClicks={effectiveSummary.totalClicks}
        loading={inspectorLoading}
        error={inspectorError}
        staleNotice={inspectorStale}
        copiedKey={copiedKey}
        onCopy={handleCopy}
        onRetry={() => inspectorCode && void loadInspectorStats(inspectorCode, false)}
        onClose={() => setInspectorCode(null)}
        onOpenQr={(item) => setQrTarget(item)}
        onDelete={(shortCode) => {
          setConfirmError(null);
          setConfirmState({ kind: 'delete', shortCode });
        }}
      />

      <QrModal
        target={qrTarget}
        isDemoMode={isDemoMode}
        copiedKey={copiedKey}
        onCopy={handleCopy}
        onClose={() => setQrTarget(null)}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.kind === 'purge' ? 'Purge all expired links?' : 'Delete short link?'}
        description={
          confirmState?.kind === 'purge'
            ? `This will permanently delete ${confirmState.expiredCount} expired short ${confirmState.expiredCount === 1 ? 'link' : 'links'} and their click records.`
            : confirmState?.kind === 'delete'
              ? `This will permanently remove /${confirmState.shortCode} and its click history. Future visits will return 404 Not Found.`
              : ''
        }
        confirmLabel={confirmState?.kind === 'purge' ? 'Purge expired' : 'Delete link'}
        error={confirmError}
        pending={confirmPending}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => void handleConfirmAction()}
      />

      <LegalModal kind={legalKind} onClose={() => setLegalKind(null)} />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
