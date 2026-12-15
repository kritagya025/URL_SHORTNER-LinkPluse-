import { BarChart3, Flame, Link as LinkIcon, MousePointerClick, PieChart, ShieldCheck, Trash2 } from 'lucide-react';
import { formatNumber, splitUrl } from '../lib/format';
import type { AnalyticsSummary, UrlItem } from '../types/url';

interface AnalyticsBentoProps {
  summary: AnalyticsSummary;
  urls: UrlItem[];
  onInspect: (shortCode: string) => void;
  onRequestPurge: () => void;
}

export function AnalyticsBento({
  summary,
  urls,
  onInspect,
  onRequestPurge,
}: AnalyticsBentoProps) {
  const activeRatio =
    summary.totalUrls > 0 ? Math.round((summary.activeUrls / summary.totalUrls) * 100) : 100;
  const ringRadius = 36;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const activeStroke = (activeRatio / 100) * ringCircumference;

  const topLinks = [...urls]
    .sort((a, b) => (b.clickCount || 0) - (a.clickCount || 0))
    .slice(0, 5);
  const maxClicks = Math.max(...topLinks.map((u) => u.clickCount || 0), 1);

  return (
    <section id="analytics" aria-label="Analytics overview" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[var(--text)] sm:text-2xl">
            Live Link Intelligence
          </h2>
          <p className="text-xs text-[var(--text-3)] sm:text-sm">
            Real-time click distribution, expiration lifecycle, and top-performing short URLs.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--card-shadow)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-3)]">Total Links</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <LinkIcon className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[var(--text)] tabular-nums">
            {formatNumber(summary.totalUrls)}
          </p>
          <div className="mt-3 flex items-center gap-2 text-xs text-[var(--text-3)]">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${activeRatio}%` }}
              />
            </div>
            <span className="tabular-nums">{activeRatio}% active</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--card-shadow)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-3)]">Total Redirect Clicks</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--success-soft)] text-[var(--success)]">
              <MousePointerClick className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[var(--text)] tabular-nums">
            {formatNumber(summary.totalClicks)}
          </p>
          <p className="mt-3 text-xs text-[var(--text-3)] tabular-nums">
            Avg <strong className="font-semibold text-[var(--text-2)]">{summary.averageClicksPerUrl}</strong> clicks / link
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--card-shadow)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-3)]">Lifecycle Status</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-3">
            <span className="font-mono text-2xl font-bold tracking-tight text-[var(--success)] tabular-nums">
              {formatNumber(summary.activeUrls)}
            </span>
            <span className="text-xs text-[var(--text-3)]">active</span>
            <span className="text-[var(--border-strong)]">/</span>
            <span className="font-mono text-lg font-semibold text-[var(--danger)] tabular-nums">
              {formatNumber(summary.expiredUrls)}
            </span>
            <span className="text-xs text-[var(--text-3)]">expired</span>
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <span className="text-xs text-[var(--text-3)]">
              {summary.expiredUrls === 0 ? 'All links healthy' : 'Expired return HTTP 410'}
            </span>
            {summary.expiredUrls > 0 && (
              <button
                type="button"
                onClick={onRequestPurge}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--danger-border)] bg-[var(--danger-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--danger)] hover:opacity-85"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                Purge
              </button>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--card-shadow)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-3)]">Top Performer</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--amber-soft)] text-[var(--amber)]">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {summary.mostVisitedUrl ? (
            <>
              <button
                type="button"
                onClick={() => onInspect(summary.mostVisitedUrl!.shortCode)}
                className="group mt-2 flex w-full items-baseline justify-between gap-2 text-left"
              >
                <span className="truncate font-mono text-lg font-bold text-[var(--accent)] group-hover:underline">
                  /{summary.mostVisitedUrl.shortCode}
                </span>
                <span className="shrink-0 font-mono text-sm font-semibold text-[var(--text)] tabular-nums">
                  {formatNumber(summary.mostVisitedUrl.clickCount)} clicks
                </span>
              </button>
              <p className="mt-2.5 truncate text-xs text-[var(--text-3)]">
                {splitUrl(summary.mostVisitedUrl.originalUrl).host}
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 font-mono text-lg font-semibold text-[var(--text-2)]">No clicks yet</p>
              <p className="mt-2.5 text-xs text-[var(--text-3)]">
                Share a short URL to track redirect traffic.
              </p>
            </>
          )}
        </div>
      </div>

      {/* 2-Panel Traffic + Lifecycle Donut */}
      {urls.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)] lg:col-span-8">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-2)]">
                  Top Link Traffic Distribution
                </h3>
              </div>
              <span className="text-[11px] text-[var(--text-3)]">Click a bar to inspect</span>
            </div>

            {summary.totalClicks > 0 ? (
              <div className="space-y-2">
                {topLinks.map((item, idx) => {
                  const clicks = item.clickCount || 0;
                  const widthPct = clicks > 0 ? Math.max(4, Math.round((clicks / maxClicks) * 100)) : 0;
                  const sharePct =
                    summary.totalClicks > 0 ? Math.round((clicks / summary.totalClicks) * 100) : 0;
                  return (
                    <button
                      key={item.shortCode}
                      type="button"
                      onClick={() => onInspect(item.shortCode)}
                      className="group grid w-full grid-cols-[96px_1fr_88px] items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[var(--surface-hover)] sm:grid-cols-[120px_1fr_110px]"
                    >
                      <span className="truncate font-mono text-xs font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">
                        /{item.shortCode}
                      </span>
                      <span className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <span
                          className="block h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${widthPct}%`,
                            background:
                              idx === 0
                                ? 'linear-gradient(90deg, #0b6f88 0%, #10b981 100%)'
                                : 'linear-gradient(90deg, #0b6f88 0%, #38bdf8 100%)',
                          }}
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
                No clicks recorded yet — open any short URL to watch real-time click distribution.
              </p>
            )}
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)] lg:col-span-4">
            <div className="flex items-center gap-2">
              <PieChart className="h-4 w-4 text-[var(--amber)]" aria-hidden="true" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-2)]">
                Active vs Expired Ratio
              </h3>
            </div>

            <div className="my-4 flex items-center justify-center gap-5">
              <div className="relative flex h-24 w-24 items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--surface-subtle)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--cta-emerald)"
                    strokeWidth="10"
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
