import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  QrCode,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { formatDate, formatNumber, formatRelative } from '../lib/format';
import type { UrlItem, UrlStats } from '../types/url';

interface LinkInspectorDrawerProps {
  open: boolean;
  shortCode: string | null;
  stats: UrlStats | null;
  totalSystemClicks: number;
  loading: boolean;
  error: string | null;
  staleNotice: boolean;
  copiedKey: string | null;
  onCopy: (text: string, key: string) => void;
  onRetry: () => void;
  onClose: () => void;
  onOpenQr: (item: Pick<UrlItem, 'shortCode' | 'shortUrl'>) => void;
  onDelete: (shortCode: string) => void;
}

export function LinkInspectorDrawer({
  open,
  shortCode,
  stats,
  totalSystemClicks,
  loading,
  error,
  staleNotice,
  copiedKey,
  onCopy,
  onRetry,
  onClose,
  onOpenQr,
  onDelete,
}: LinkInspectorDrawerProps) {
  if (!open || !shortCode) return null;

  const isActive = stats?.status === 'ACTIVE';
  const sharePct =
    stats && totalSystemClicks > 0
      ? Math.round(((stats.clickCount || 0) / totalSystemClicks) * 100)
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="inspector-title">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="animate-slide-up relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-3)]">
              Link Telemetry
            </p>
            <h2 id="inspector-title" className="font-mono text-base font-bold text-[var(--text)]">
              /{shortCode}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {loading && !stats && (
            <div className="space-y-4">
              <div className="h-14 animate-pulse rounded-xl bg-[var(--surface-subtle)]" />
              <div className="h-20 animate-pulse rounded-xl bg-[var(--surface-subtle)]" />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-20 animate-pulse rounded-xl bg-[var(--surface-subtle)]" />
                <div className="h-20 animate-pulse rounded-xl bg-[var(--surface-subtle)]" />
              </div>
            </div>
          )}

          {error && !stats && (
            <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] p-4 text-center">
              <AlertCircle className="mx-auto mb-2 h-6 w-6 text-[var(--danger)]" />
              <p className="text-sm font-semibold text-[var(--text)]">Unable to inspect link</p>
              <p className="mt-1 text-xs text-[var(--text-2)]">{error}</p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Try again
              </button>
            </div>
          )}

          {staleNotice && (
            <div className="rounded-xl border border-[var(--warning-border)] bg-[var(--warning-soft)] px-3 py-2 text-xs text-[var(--warning)]">
              Showing cached details; latest refresh from server failed.
            </div>
          )}

          {stats && (
            <>
              {/* Short URL */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-3)]">Short Link</span>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5">
                  <a
                    href={stats.shortUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    <span className="truncate">{stats.shortUrl}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onCopy(stats.shortUrl, 'drawer-short')}
                    aria-label="Copy short link"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-2)] hover:bg-[var(--surface)]"
                  >
                    {copiedKey === 'drawer-short' ? (
                      <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Destination URL */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-3)]">Destination URL</span>
                  <button
                    type="button"
                    onClick={() => onCopy(stats.originalUrl, 'drawer-dest')}
                    className="text-xs font-medium text-[var(--accent)] hover:underline"
                  >
                    {copiedKey === 'drawer-dest' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 font-mono text-xs break-all text-[var(--text-2)]">
                  {stats.originalUrl}
                </div>
              </div>

              {/* Telemetry Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 p-3">
                  <span className="text-[11px] font-medium text-[var(--text-3)]">Total Clicks</span>
                  <p className="mt-1 font-mono text-xl font-bold text-[var(--text)] tabular-nums">
                    {formatNumber(stats.clickCount)}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 p-3">
                  <span className="text-[11px] font-medium text-[var(--text-3)]">Traffic Share</span>
                  <p className="mt-1 font-mono text-xl font-bold text-[var(--text)] tabular-nums">
                    {sharePct}%
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 p-3">
                  <span className="text-[11px] font-medium text-[var(--text-3)]">Status</span>
                  <div className="mt-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold ${
                        isActive
                          ? 'border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success)]'
                          : 'border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]'
                      }`}
                    >
                      {isActive ? 'Active' : 'Expired'}
                    </span>
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 p-3">
                  <span className="text-[11px] font-medium text-[var(--text-3)]">HTTP Behavior</span>
                  <p className="mt-1.5 font-mono text-xs font-semibold text-[var(--text)]">
                    {isActive ? '302 Found' : '410 Gone'}
                  </p>
                </div>
              </div>

              {/* Timestamps */}
              <dl className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] text-xs">
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <dt className="text-[var(--text-3)]">Created</dt>
                  <dd className="text-right font-medium text-[var(--text)]">
                    <div>{formatDate(stats.createdAt)}</div>
                    <div className="text-[11px] text-[var(--text-3)]">
                      {formatRelative(stats.createdAt)}
                    </div>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <dt className="text-[var(--text-3)]">Expires</dt>
                  <dd className="text-right font-medium text-[var(--text)]">
                    {stats.expiresAt ? (
                      <>
                        <div>{formatDate(stats.expiresAt)}</div>
                        <div className="text-[11px] text-[var(--text-3)]">
                          {formatRelative(stats.expiresAt)}
                        </div>
                      </>
                    ) : (
                      <span className="text-[var(--text-3)]">Never</span>
                    )}
                  </dd>
                </div>
              </dl>

              {/* Actions */}
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenQr({ shortCode: stats.shortCode, shortUrl: stats.shortUrl })}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text)] transition-colors hover:bg-[var(--surface-hover)]"
                >
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                  <span>Open QR Code Studio</span>
                </button>

                <button
                  type="button"
                  onClick={() => onDelete(stats.shortCode)}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] text-xs font-semibold text-[var(--danger)] transition-opacity hover:opacity-85"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Delete Short Link</span>
                </button>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
