import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  ExternalLink,
  Info,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { RefObject } from 'react';
import {
  formatDate,
  formatDateShort,
  formatNumber,
  formatRelative,
  formatTime,
  isExpired,
  splitShortUrl,
  splitUrl,
} from '../lib/format';
import type {
  ApiConnectionState,
  HealthStatus,
  SortDir,
  SortField,
  StatusFilter,
  UrlItem,
} from '../types/url';

interface LinksWorkspaceProps {
  allUrls: UrlItem[];
  filteredUrls: UrlItem[];
  hasLoadedOnce: boolean;
  isDemoMode: boolean;
  apiState: ApiConnectionState;
  health: HealthStatus | null;
  lastSyncAt: Date | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  statusFilter: StatusFilter;
  onStatusFilterChange: (next: StatusFilter) => void;
  sortKey: SortField;
  sortDir: SortDir;
  onSortChange: (key: SortField) => void;
  onMobileSortChange: (key: SortField, dir: SortDir) => void;
  selectedCode: string | null;
  newlyCreatedCode: string | null;
  copiedKey: string | null;
  onCopy: (text: string, key: string) => void;
  onOpenQr: (item: UrlItem) => void;
  onInspect: (shortCode: string) => void;
  onDelete: (shortCode: string) => void;
  onPurgeExpired: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  onLoadDemo: () => void;
  onExportCsv: () => void;
}

export function LinksWorkspace({
  allUrls,
  filteredUrls,
  hasLoadedOnce,
  isDemoMode,
  apiState,
  health,
  lastSyncAt,
  searchQuery,
  onSearchChange,
  searchInputRef,
  statusFilter,
  onStatusFilterChange,
  sortKey,
  sortDir,
  onSortChange,
  onMobileSortChange,
  selectedCode,
  newlyCreatedCode,
  copiedKey,
  onCopy,
  onOpenQr,
  onInspect,
  onDelete,
  onPurgeExpired,
  onRefresh,
  refreshing,
  onLoadDemo,
  onExportCsv,
}: LinksWorkspaceProps) {
  const activeCount = allUrls.filter((u) => !isExpired(u)).length;
  const expiredCount = allUrls.length - activeCount;
  const maxClicks = Math.max(...filteredUrls.map((u) => u.clickCount || 0), 1);

  const sortArrow = (field: SortField) => {
    if (sortKey !== field) return null;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
    );
  };

  return (
    <section aria-labelledby="links-heading" className="space-y-3.5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 id="links-heading" className="text-base font-bold tracking-tight text-[var(--text)]">
            Managed Links
          </h2>
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono text-xs text-[var(--text-2)] tabular-nums">
            {filteredUrls.length} / {allUrls.length}
          </span>
          {lastSyncAt && !isDemoMode && (
            <span className="text-xs text-[var(--text-3)]">
              Synced {formatTime(lastSyncAt)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative min-w-[200px] flex-1 sm:flex-none">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-3)]"
              aria-hidden="true"
            />
            <label htmlFor="table-search" className="sr-only">
              Search links
            </label>
            <input
              ref={searchInputRef}
              id="table-search"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search code or destination…"
              aria-keyshortcuts="/"
              autoComplete="off"
              spellCheck={false}
              className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pr-8 pl-8 text-xs text-[var(--text)] placeholder:text-[var(--text-3)] focus:border-[var(--accent)] focus:outline-none sm:w-56"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[var(--text-3)] hover:text-[var(--text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 font-mono text-[10px] text-[var(--text-3)] sm:inline-block">
                /
              </kbd>
            )}
          </div>

          {/* Status segmented filter */}
          <div
            role="group"
            aria-label="Filter by status"
            className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5"
          >
            {(
              [
                { id: 'all', label: `All (${allUrls.length})` },
                { id: 'active', label: `Active (${activeCount})` },
                { id: 'expired', label: `Expired (${expiredCount})` },
              ] as const
            ).map((tab) => {
              const selected = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onStatusFilterChange(tab.id)}
                  aria-pressed={selected}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    selected
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--text-2)] hover:text-[var(--text)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Mobile sort */}
          <div className="lg:hidden">
            <label htmlFor="mobile-sort" className="sr-only">
              Sort links
            </label>
            <select
              id="mobile-sort"
              value={`${sortKey}:${sortDir}`}
              onChange={(e) => {
                const [k, d] = e.target.value.split(':') as [SortField, SortDir];
                onMobileSortChange(k, d);
              }}
              className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="createdAt:desc">Newest first</option>
              <option value="createdAt:asc">Oldest first</option>
              <option value="clickCount:desc">Most clicks</option>
              <option value="clickCount:asc">Fewest clicks</option>
              <option value="expiresAt:asc">Expiring soonest</option>
              <option value="expiresAt:desc">Expiring latest</option>
              <option value="shortCode:asc">Code A–Z</option>
              <option value="shortCode:desc">Code Z–A</option>
            </select>
          </div>

          {expiredCount > 0 && (
            <button
              type="button"
              onClick={onPurgeExpired}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 text-xs font-semibold text-[var(--danger)] transition-opacity hover:opacity-85"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Purge expired ({expiredCount})</span>
            </button>
          )}

          {filteredUrls.length > 0 && (
            <button
              type="button"
              onClick={onExportCsv}
              title="Export visible links as CSV"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text-2)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">CSV</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text-2)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text)] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Warning banners */}
      {!isDemoMode && apiState === 'degraded' && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--warning-border)] bg-[var(--warning-soft)] px-4 py-2.5 text-xs text-[var(--warning)]"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Backend reported degraded status on <code className="font-mono">/api/health</code> (HTTP{' '}
              {health?.httpStatus ?? 500}
              {health?.detail ? `: ${health.detail}` : ''}). Some endpoints (summary/QR) may be unavailable if the running backend container is outdated.
            </span>
          </div>
          <button type="button" onClick={onRefresh} className="font-semibold underline">
            Re-check
          </button>
        </div>
      )}

      {!isDemoMode && apiState === 'offline' && hasLoadedOnce && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-2.5 text-xs text-[var(--danger)]"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Can&apos;t reach the server. Showing last known data — retrying every 3 seconds.
            </span>
          </div>
          <button type="button" onClick={onRefresh} className="font-semibold underline">
            Retry now
          </button>
        </div>
      )}

      {/* Main Card */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)]">
        {/* Initial loading skeleton */}
        {!hasLoadedOnce && apiState === 'connecting' && (
          <div role="status" className="divide-y divide-[var(--border)] p-4">
            <span className="sr-only">Loading links…</span>
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex items-center justify-between gap-4 py-3.5">
                <div className="h-4 w-28 animate-pulse rounded bg-[var(--surface-subtle)]" />
                <div className="h-4 flex-1 animate-pulse rounded bg-[var(--surface-subtle)]" />
                <div className="h-4 w-16 animate-pulse rounded bg-[var(--surface-subtle)]" />
                <div className="h-6 w-20 animate-pulse rounded-full bg-[var(--surface-subtle)]" />
              </div>
            ))}
          </div>
        )}

        {/* Initial offline failure */}
        {!hasLoadedOnce && apiState === 'offline' && (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--danger-soft)] text-[var(--danger)]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="text-sm font-semibold text-[var(--text)]">Backend unreachable</h3>
            <p className="mt-1 max-w-md text-xs text-[var(--text-3)]">
              Links will load automatically once the Spring Boot API responds. You can also explore the interface in Demo Mode.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={onRefresh}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3.5 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry now
              </button>
              <button
                type="button"
                onClick={onLoadDemo}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Try Demo Links
              </button>
            </div>
          </div>
        )}

        {/* Empty / No search matches */}
        {hasLoadedOnce && filteredUrls.length === 0 && (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <h3 className="text-sm font-semibold text-[var(--text)]">
              {allUrls.length === 0
                ? 'No short links yet'
                : searchQuery
                  ? 'No matching links'
                  : `No ${statusFilter} links`}
            </h3>
            <p className="mt-1 max-w-md text-xs text-[var(--text-3)]">
              {allUrls.length === 0
                ? 'Paste any long URL above to generate your first short link, or load sample links to explore.'
                : searchQuery
                  ? `Nothing matched "${searchQuery}". Try another keyword or clear your filters.`
                  : statusFilter === 'expired'
                    ? 'None of your links have passed their expiration threshold.'
                    : 'All existing links are currently expired.'}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {(searchQuery || statusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    onStatusFilterChange('all');
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3.5 text-xs font-semibold text-[var(--text)]"
                >
                  Clear filters
                </button>
              )}
              {allUrls.length === 0 && (
                <button
                  type="button"
                  onClick={onLoadDemo}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-white"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Load Demo Links
                </button>
              )}
            </div>
          </div>
        )}

        {/* Desktop Table */}
        {hasLoadedOnce && filteredUrls.length > 0 && (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/60 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-3)]">
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onSortChange('shortCode')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text)]"
                      >
                        Short Link {sortArrow('shortCode')}
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onSortChange('originalUrl')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text)]"
                      >
                        Destination {sortArrow('originalUrl')}
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onSortChange('clickCount')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text)]"
                      >
                        Clicks {sortArrow('clickCount')}
                      </button>
                    </th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onSortChange('createdAt')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text)]"
                      >
                        Created {sortArrow('createdAt')}
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onSortChange('expiresAt')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text)]"
                      >
                        Expires {sortArrow('expiresAt')}
                      </button>
                    </th>
                    <th className="px-4 py-3 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] text-sm">
                  {filteredUrls.map((item) => {
                    const expired = isExpired(item);
                    const clicks = item.clickCount || 0;
                    const barPct = clicks > 0 ? Math.max(6, Math.round((clicks / maxClicks) * 100)) : 0;
                    const { prefix } = splitShortUrl(item.shortUrl, item.shortCode);
                    const { host, path } = splitUrl(item.originalUrl);
                    const isSelected = selectedCode === item.shortCode;
                    const isNew = newlyCreatedCode === item.shortCode;

                    return (
                      <tr
                        key={item.shortCode}
                        className={`transition-colors hover:bg-[var(--surface-hover)] ${
                          isSelected
                            ? 'bg-[var(--accent-soft)]/50'
                            : isNew
                              ? 'bg-[var(--success-soft)]/40'
                              : ''
                        } ${expired ? 'opacity-75' : ''}`}
                      >
                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          <a
                            href={item.shortUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-xs font-medium hover:underline"
                          >
                            <span className="text-[var(--text-3)]">{prefix}</span>
                            <span className="font-semibold text-[var(--accent)]">{item.shortCode}</span>
                            <ExternalLink className="h-3 w-3 text-[var(--text-3)]" aria-hidden="true" />
                          </a>
                        </td>
                        <td className="max-w-xs px-4 py-3 align-middle">
                          <div className="truncate" title={item.originalUrl}>
                            <span className="text-xs font-medium text-[var(--text)]">{host}</span>
                            {path && (
                              <span className="font-mono text-xs text-[var(--text-3)]">{path}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            <span className="font-mono text-xs font-semibold text-[var(--text)] tabular-nums">
                              {formatNumber(clicks)}{' '}
                              <span className="font-sans font-normal text-[var(--text-3)]">
                                {clicks === 1 ? 'click' : 'clicks'}
                              </span>
                            </span>
                            <span className="h-1 w-20 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                              <span
                                className="block h-full rounded-full bg-[var(--accent)]"
                                style={{ width: `${barPct}%` }}
                              />
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                              expired
                                ? 'border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]'
                                : 'border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success)]'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                expired ? 'bg-[var(--danger)]' : 'bg-[var(--success)]'
                              }`}
                            />
                            {expired ? 'Expired' : 'Active'}
                          </span>
                        </td>
                        <td
                          className="px-4 py-3 align-middle whitespace-nowrap text-xs"
                          title={formatDate(item.createdAt)}
                        >
                          <div className="font-medium text-[var(--text-2)]">
                            {formatDateShort(item.createdAt)}
                          </div>
                          <div className="text-[11px] text-[var(--text-3)]">
                            {formatRelative(item.createdAt)}
                          </div>
                        </td>
                        <td
                          className="px-4 py-3 align-middle whitespace-nowrap text-xs"
                          title={item.expiresAt ? formatDate(item.expiresAt) : 'Never expires'}
                        >
                          {item.expiresAt ? (
                            <>
                              <div className="font-medium text-[var(--text-2)]">
                                {formatDateShort(item.expiresAt)}
                              </div>
                              <div className="text-[11px] text-[var(--text-3)]">
                                {formatRelative(item.expiresAt)}
                              </div>
                            </>
                          ) : (
                            <span className="text-[var(--text-3)]">Never</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right align-middle whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onCopy(item.shortUrl, `row-${item.shortCode}`)}
                              aria-label={`Copy short link ${item.shortCode}`}
                              title="Copy short link"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-2)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                            >
                              {copiedKey === `row-${item.shortCode}` ? (
                                <Check className="h-4 w-4 text-[var(--success)]" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenQr(item)}
                              aria-label={`Show QR code for ${item.shortCode}`}
                              title="QR code"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-2)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                            >
                              <QrCode className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onInspect(item.shortCode)}
                              aria-label={`View details for ${item.shortCode}`}
                              title="Inspect details"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-2)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--accent)]"
                            >
                              <Info className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(item.shortCode)}
                              aria-label={`Delete ${item.shortCode}`}
                              title="Delete link"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-2)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="divide-y divide-[var(--border)] lg:hidden">
              {filteredUrls.map((item) => {
                const expired = isExpired(item);
                const { host, path } = splitUrl(item.originalUrl);
                return (
                  <div key={item.shortCode} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <a
                        href={item.shortUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-[var(--accent)] hover:underline"
                      >
                        /{item.shortCode}
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          expired
                            ? 'border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]'
                            : 'border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success)]'
                        }`}
                      >
                        {expired ? 'Expired' : 'Active'}
                      </span>
                    </div>

                    <p className="truncate text-xs text-[var(--text-2)]" title={item.originalUrl}>
                      <span className="font-medium text-[var(--text)]">{host}</span>
                      {path && <span className="font-mono text-[var(--text-3)]">{path}</span>}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[var(--text-3)]">
                      <div className="flex items-center gap-3 font-mono tabular-nums">
                        <strong className="text-[var(--text)]">{formatNumber(item.clickCount)} clicks</strong>
                        <span>Created {formatRelative(item.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onCopy(item.shortUrl, `m-${item.shortCode}`)}
                          aria-label={`Copy ${item.shortCode}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-2)]"
                        >
                          {copiedKey === `m-${item.shortCode}` ? (
                            <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenQr(item)}
                          aria-label={`QR for ${item.shortCode}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-2)]"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspect(item.shortCode)}
                          aria-label={`Details for ${item.shortCode}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-2)]"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item.shortCode)}
                          aria-label={`Delete ${item.shortCode}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
