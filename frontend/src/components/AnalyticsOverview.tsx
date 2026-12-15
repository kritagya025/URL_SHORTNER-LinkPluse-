import { formatNumber, splitUrl } from '../lib/format';
import type { AnalyticsSummary, UrlItem } from '../types/url';
import { TrashIcon } from './Icons';

interface AnalyticsOverviewProps {
  summary: AnalyticsSummary;
  urls: UrlItem[];
  loading: boolean;
  onInspect: (shortCode: string) => void;
  onRequestPurge: () => void;
}

export function AnalyticsOverview({
  summary,
  urls,
  loading,
  onInspect,
  onRequestPurge,
}: AnalyticsOverviewProps) {
  const activeRatio =
    summary.totalUrls > 0 ? Math.round((summary.activeUrls / summary.totalUrls) * 100) : 100;
  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const activeStroke = (activeRatio / 100) * ringCircumference;

  const topLinks = [...urls]
    .sort((a, b) => (b.clickCount || 0) - (a.clickCount || 0))
    .slice(0, 5);
  const maxClicks = Math.max(...topLinks.map((u) => u.clickCount || 0), 1);

  return (
    <section id="analytics" aria-label="Analytics overview" className="space-y-4">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[var(--text)] sm:text-2xl">
          Live Link Intelligence
        </h2>
        <p className="text-xs text-[var(--text-3)] sm:text-sm">
          Real-time click distribution, expiration lifecycle, and top-performing short URLs.
        </p>
      </div>

      {/* Unified hairline-divided metrics strip (replaces trendy bento grid) */}
      <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)]">
        {loading ? (
          <div className="grid grid-cols-2 divide-x divide-y divide-[var(--border)] lg:grid-cols-4 lg:divide-y-0">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="space-y-2 p-4">
                <div className="h-3 w-20 animate-pulse rounded bg-[var(--surface-subtle)]" />
                <div className="h-7 w-16 animate-pulse rounded bg-[var(--surface-subtle)]" />
                <div className="h-3 w-28 animate-pulse rounded bg-[var(--surface-subtle)]" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 divide-y divide-[var(--border)] sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
            <div className="p-4">
              <div className="text-xs font-semibold text-[var(--text-3)]">Total Links</div>
              <div className="mt-1 font-mono text-2xl font-bold text-[var(--text)] tabular-nums">
                {formatNumber(summary.totalUrls)}
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-[var(--text-3)]">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]"
                    style={{ width: `${activeRatio}%` }}
                  />
                </div>
                <span className="tabular-nums">{activeRatio}% active</span>
              </div>
            </div>

            <div className="p-4">
              <div className="text-xs font-semibold text-[var(--text-3)]">Total Redirect Clicks</div>
              <div className="mt-1 font-mono text-2xl font-bold text-[var(--text)] tabular-nums">
                {formatNumber(summary.totalClicks)}
              </div>
              <p className="mt-2 text-xs text-[var(--text-3)] tabular-nums">
                Avg <strong className="font-semibold text-[var(--text-2)]">{summary.averageClicksPerUrl}</strong> clicks per link
              </p>
            </div>

            <div className="p-4">
              <div className="text-xs font-semibold text-[var(--text-3)]">Lifecycle Status</div>
              <div className="mt-1 flex items-baseline gap-2.5">
                <span className="font-mono text-2xl font-bold text-[var(--success)] tabular-nums">
                  {formatNumber(summary.activeUrls)}
                </span>
                <span className="text-xs text-[var(--text-3)]">active</span>
                <span className="text-[var(--border-strong)]">/</span>
                <span className="font-mono text-lg font-semibold text-[var(--danger)] tabular-nums">
                  {formatNumber(summary.expiredUrls)}
                </span>
                <span className="text-xs text-[var(--text-3)]">expired</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--text-3)]">
                  {summary.expiredUrls === 0 ? 'All links active' : 'Expired return HTTP 410'}
                </span>
                {summary.expiredUrls > 0 && (
                  <button
                    type="button"
                    onClick={onRequestPurge}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--danger-border)] bg-[var(--danger-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--danger)] hover:opacity-85"
                  >
                    <TrashIcon className="h-3 w-3" />
                    Purge
                  </button>
                )}
              </div>
            </div>

            <div className="p-4">
              <div className="text-xs font-semibold text-[var(--text-3)]">Top Performer</div>
              {summary.mostVisitedUrl ? (
                <>
                  <button
                    type="button"
                    onClick={() => onInspect(summary.mostVisitedUrl!.shortCode)}
                    className="mt-1 flex w-full items-baseline justify-between gap-2 text-left hover:underline"
                  >
                    <span className="truncate font-mono text-lg font-bold text-[var(--accent)]">
                      /{summary.mostVisitedUrl.shortCode}
                    </span>
                    <span className="shrink-0 font-mono text-sm font-semibold text-[var(--text)] tabular-nums">
                      {formatNumber(summary.mostVisitedUrl.clickCount)} clicks
                    </span>
                  </button>
                  <p className="mt-2 truncate text-xs text-[var(--text-3)]">
                    {splitUrl(summary.mostVisitedUrl.originalUrl).host}
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-1 font-mono text-lg font-semibold text-[var(--text-2)]">
                    No clicks yet
                  </p>
                  <p className="mt-2 text-xs text-[var(--text-3)]">
                    Open a short link to record clicks.
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Traffic Distribution & Lifecycle Panel */}
      {!loading && urls.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)] lg:col-span-8">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-2)]">
                Top Link Traffic Distribution
              </h3>
              <span className="text-[11px] text-[var(--text-3)]">Click a row to inspect</span>
            </div>

            {summary.totalClicks > 0 ? (
              <div className="space-y-2">
                {topLinks.map((item) => {
                  const clicks = item.clickCount || 0;
                  const widthPct = clicks > 0 ? Math.max(4, Math.round((clicks / maxClicks) * 100)) : 0;
                  const sharePct =
                    summary.totalClicks > 0 ? Math.round((clicks / summary.totalClicks) * 100) : 0;
                  return (
                    <button
                      key={item.shortCode}
                      type="button"
                      onClick={() => onInspect(item.shortCode)}
                      className="grid w-full grid-cols-[96px_1fr_88px] items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-[var(--surface-hover)] sm:grid-cols-[120px_1fr_110px]"
                    >
                      <span className="truncate font-mono text-xs font-semibold text-[var(--text)] hover:text-[var(--accent)]">
                        /{item.shortCode}
                      </span>
                      <span className="h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <span
                          className="block h-full rounded-full bg-[var(--accent)]"
                          style={{ width: `${widthPct}%` }}
                        />
                      </span>
                      <span className="text-right font-mono text-xs text-[var(--text-2)] tabular-nums">
                        {formatNumber(clicks)}{' '}
                        <span className="text-[var(--text-3)]">({sharePct}%)</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="py-6 text-center text-xs text-[var(--text-3)]">
                No clicks recorded yet. Open any short URL to watch real-time click distribution.
              </p>
            )}
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)] lg:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-2)]">
              Active vs Expired Ratio
            </h3>

            <div className="my-4 flex items-center justify-center gap-5">
              <div className="relative flex h-24 w-24 items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--surface-subtle)"
                    strokeWidth="9"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--cta-emerald)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${activeStroke} ${ringCircumference}`}
                  />
                </svg>
                <span className="absolute font-mono text-base font-bold text-[var(--text)] tabular-nums">
                  {activeRatio}%
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--cta-emerald)]" />
                  <span className="text-[var(--text-2)]">Active:</span>
                  <strong className="font-mono text-[var(--text)] tabular-nums">
                    {formatNumber(summary.activeUrls)}
                  </strong>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--danger)]" />
                  <span className="text-[var(--text-2)]">Expired:</span>
                  <strong className="font-mono text-[var(--text)] tabular-nums">
                    {formatNumber(summary.expiredUrls)}
                  </strong>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[var(--text-3)]">
              Redirects use atomic database increments and <code className="font-mono">no-store</code> cache headers for live accuracy.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
