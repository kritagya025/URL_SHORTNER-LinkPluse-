import {
  AlertCircle,
  ArrowDown,
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Download,
  Globe,
  Info,
  Link2,
  Loader2,
  Pencil,
  QrCode,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { FALLBACK_QR_SVG_DATA_URI, getQrCodeEndpoint } from '../lib/api';
import {
  formatDate,
  formatNumber,
  normalizeAndValidateUrl,
  toLocalInputValue,
  validateCustomAlias,
} from '../lib/format';
import type { AnalyticsSummary, RateLimitInfo, UrlItem } from '../types/url';

type HeroTab = 'shorten' | 'qr';
type ExpiryPreset = 'clear' | '1h' | '1d' | '7d' | '30d' | 'custom';

interface HeroShortenerProps {
  urls: UrlItem[];
  summary: AnalyticsSummary;
  hasLoadedOnce: boolean;
  isDemoMode: boolean;
  rateLimit: RateLimitInfo | null;
  lastCreated: UrlItem | null;
  copiedKey: string | null;
  onCreate: (payload: {
    originalUrl: string;
    expiresAt: string | null;
    customAlias?: string;
  }) => Promise<UrlItem | null>;
  onDismissResult: () => void;
  onCopy: (text: string, key: string) => void;
  onOpenQr: (item: UrlItem) => void;
  onInspect: (shortCode: string) => void;
  onOpenLegal: (kind: 'terms' | 'privacy') => void;
  onEnterDemo: () => void;
}

const PRESETS: { id: Exclude<ExpiryPreset, 'custom'>; label: string }[] = [
  { id: 'clear', label: 'No expiry' },
  { id: '1h', label: '1h' },
  { id: '1d', label: '24h' },
  { id: '7d', label: '7d' },
  { id: '30d', label: '30d' },
];

export function HeroShortener({
  urls,
  summary,
  hasLoadedOnce,
  isDemoMode,
  rateLimit,
  lastCreated,
  copiedKey,
  onCreate,
  onDismissResult,
  onCopy,
  onOpenQr,
  onInspect,
  onOpenLegal,
  onEnterDemo,
}: HeroShortenerProps) {
  const [activeTab, setActiveTab] = useState<HeroTab>('shorten');

  // Shorten tab state
  const [originalUrl, setOriginalUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [preset, setPreset] = useState<ExpiryPreset>('clear');
  const [expiresAtInput, setExpiresAtInput] = useState('');
  const [showCustomDate, setShowCustomDate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // QR tab state
  const [qrUrlInput, setQrUrlInput] = useState('');
  const [qrAliasInput, setQrAliasInput] = useState('');
  const [qrSize, setQrSize] = useState<number>(300);
  const [qrSelectedItem, setQrSelectedItem] = useState<UrlItem | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrImgFallback, setQrImgFallback] = useState(false);

  const hostLabel =
    typeof window !== 'undefined' ? window.location.host || 'localhost' : 'localhost';

  const handleSelectPreset = (next: Exclude<ExpiryPreset, 'custom'>) => {
    setPreset(next);
    setError(null);
    if (next === 'clear') {
      setExpiresAtInput('');
      setShowCustomDate(false);
      return;
    }
    setShowCustomDate(false);
    const target = new Date();
    if (next === '1h') target.setHours(target.getHours() + 1);
    else if (next === '1d') target.setDate(target.getDate() + 1);
    else if (next === '7d') target.setDate(target.getDate() + 7);
    else if (next === '30d') target.setDate(target.getDate() + 30);
    setExpiresAtInput(toLocalInputValue(target));
  };

  const handleShortenSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const urlCheck = normalizeAndValidateUrl(originalUrl);
    if (!urlCheck.valid) {
      setError(urlCheck.error ?? 'Invalid URL.');
      return;
    }

    const aliasError = validateCustomAlias(customAlias);
    if (aliasError) {
      setError(aliasError);
      return;
    }

    let expiresAt: string | null = null;
    if (expiresAtInput) {
      const targetDate = new Date(expiresAtInput);
      if (Number.isNaN(targetDate.getTime()) || targetDate.getTime() <= Date.now()) {
        setError('Expiration date must be in the future.');
        return;
      }
      expiresAt = expiresAtInput.length === 16 ? `${expiresAtInput}:00` : expiresAtInput;
    }

    setSubmitting(true);
    try {
      const created = await onCreate({
        originalUrl: urlCheck.normalized,
        expiresAt,
        customAlias: customAlias.trim() ? customAlias.trim() : undefined,
      });
      if (created) {
        setOriginalUrl('');
        setCustomAlias('');
        setPreset('clear');
        setExpiresAtInput('');
        setShowCustomDate(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to shorten URL.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQrGenerateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setQrError(null);

    const urlCheck = normalizeAndValidateUrl(qrUrlInput);
    if (!urlCheck.valid) {
      setQrError(urlCheck.error ?? 'Invalid URL.');
      return;
    }

    const aliasError = validateCustomAlias(qrAliasInput);
    if (aliasError) {
      setQrError(aliasError);
      return;
    }

    setQrLoading(true);
    try {
      const created = await onCreate({
        originalUrl: urlCheck.normalized,
        expiresAt: null,
        customAlias: qrAliasInput.trim() ? qrAliasInput.trim() : undefined,
      });
      if (created) {
        setQrSelectedItem(created);
        setQrImgFallback(isDemoMode);
        setQrUrlInput('');
        setQrAliasInput('');
      }
    } catch (err) {
      setQrError(err instanceof Error ? err.message : 'Failed to generate QR link.');
    } finally {
      setQrLoading(false);
    }
  };

  const aliasClean = customAlias.trim();
  const aliasInvalid = aliasClean.length > 0 && validateCustomAlias(aliasClean) !== null;
  const recentLinks = urls.slice(0, 4);
  const activeQrTarget = qrSelectedItem ?? lastCreated ?? urls[0] ?? null;
  const activeQrSrc =
    activeQrTarget && !qrImgFallback && !isDemoMode
      ? getQrCodeEndpoint(activeQrTarget.shortCode, qrSize)
      : FALLBACK_QR_SVG_DATA_URI;

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden text-white"
      style={{
        background:
          'linear-gradient(135deg, var(--hero-from) 0%, var(--hero-via) 55%, var(--hero-to) 100%)',
      }}
    >
      {/* Subtle geometric backdrop highlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-20 h-96 w-96 rounded-full bg-cyan-400/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-9 pb-8 sm:px-6 lg:pt-12 lg:pb-10">
        {/* Split Hero Grid */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Editorial Headline + Value Copy + CTAs + Live Pulse Pills */}
          <div className="space-y-5 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-cyan-100">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>Real-Time Base62 Shortener &amp; Analytics</span>
            </div>

            <h1
              id="hero-heading"
              className="font-display text-3xl leading-[1.12] font-bold tracking-tight text-white sm:text-4xl lg:text-[42px]"
            >
              URL Shortener,
              <br />
              Branded Short Links
              <br />
              &amp; Live Analytics
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-slate-200 sm:text-[15px]">
              Turn long URLs into crisp Base62 links or custom aliases, enforce automatic
              expirations, generate print-ready QR codes, and watch click analytics update live.
            </p>

            {/* Paired Dual Buttons inspired by TinyURL hero */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#analytics"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-slate-900 shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-slate-100"
              >
                <span>Explore Analytics</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onEnterDemo}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-cyan-300/35 bg-[#0b6f88] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0e83a1]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{isDemoMode ? 'Sample Data Active' : 'Try Demo Links'}</span>
              </button>
            </div>

            {/* Live compact stat strip */}
            <div className="grid max-w-md grid-cols-3 gap-2.5 pt-2">
              <div className="rounded-xl border border-white/15 bg-white/8 px-3 py-2.5 backdrop-blur-xs">
                <div className="font-mono text-lg font-bold text-white tabular-nums">
                  {formatNumber(summary.totalUrls)}
                </div>
                <div className="text-[11px] text-cyan-100/80">Short Links</div>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/8 px-3 py-2.5 backdrop-blur-xs">
                <div className="font-mono text-lg font-bold text-emerald-300 tabular-nums">
                  {formatNumber(summary.totalClicks)}
                </div>
                <div className="text-[11px] text-cyan-100/80">Total Clicks</div>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/8 px-3 py-2.5 backdrop-blur-xs">
                <div className="font-mono text-lg font-bold text-amber-300 tabular-nums">
                  {summary.totalUrls > 0
                    ? `${Math.round((summary.activeUrls / summary.totalUrls) * 100)}%`
                    : '100%'}
                </div>
                <div className="text-[11px] text-cyan-100/80">Active Health</div>
              </div>
            </div>
          </div>

          {/* Right Column: Dual-Tab Action Card */}
          <div className="lg:col-span-6">
            <div className="mx-auto w-full max-w-[540px] overflow-hidden rounded-2xl border border-white/15 bg-[var(--surface)] text-[var(--text)] shadow-[var(--hero-card-shadow)]">
              {/* Dual-Tab Header */}
              <div className="grid grid-cols-2" role="tablist" aria-label="Link actions">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'shorten'}
                  onClick={() => setActiveTab('shorten')}
                  className={`flex h-14 items-center justify-center gap-2 text-sm font-semibold transition-colors ${
                    activeTab === 'shorten'
                      ? 'bg-[var(--surface)] text-[var(--text)]'
                      : 'bg-[#095b77] text-white hover:bg-[#0b6f88]'
                  }`}
                >
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                  <span>Shorten a Link</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'qr'}
                  onClick={() => {
                    setActiveTab('qr');
                    setQrImgFallback(isDemoMode);
                  }}
                  className={`flex h-14 items-center justify-center gap-2 text-sm font-semibold transition-colors ${
                    activeTab === 'qr'
                      ? 'bg-[var(--surface)] text-[var(--text)]'
                      : 'bg-[#095b77] text-white hover:bg-[#0b6f88]'
                  }`}
                >
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                  <span>Generate QR Code</span>
                </button>
              </div>

              {/* Tab 1: Shorten a Link */}
              {activeTab === 'shorten' && (
                <form onSubmit={handleShortenSubmit} noValidate className="space-y-4 p-5 sm:p-6">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="original-url"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)]"
                      >
                        <Send className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        <span>
                          Destination URL <span className="text-rose-500">*</span>
                        </span>
                      </label>
                      {rateLimit && (
                        <span className="font-mono text-[11px] text-[var(--text-3)]">
                          Quota {rateLimit.remaining}/{rateLimit.limit}
                        </span>
                      )}
                    </div>
                    <input
                      id="original-url"
                      type="url"
                      value={originalUrl}
                      onChange={(e) => {
                        setOriginalUrl(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Paste long URL here (e.g. https://example.com/path)"
                      autoComplete="off"
                      spellCheck={false}
                      className="h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 font-mono text-sm text-[var(--text)] placeholder:font-sans placeholder:text-[var(--text-3)] transition-colors focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>

                  {/* Host + "/" + Alias side-by-side row */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-start">
                    <div>
                      <span className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)]">
                        <Globe className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        <span>Domain</span>
                      </span>
                      <div className="flex h-11 items-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 font-mono text-xs font-medium text-[var(--text-2)]">
                        <span className="truncate">{hostLabel}</span>
                      </div>
                    </div>

                    <span
                      aria-hidden="true"
                      className="hidden pt-8 font-mono text-lg font-bold text-[var(--text-3)] sm:block"
                    >
                      /
                    </span>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label
                          htmlFor="custom-alias"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)]"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                          <span>Alias (optional)</span>
                        </label>
                        <span className="font-mono text-[10px] text-[var(--text-3)]">
                          {aliasClean.length}/10
                        </span>
                      </div>
                      <input
                        id="custom-alias"
                        type="text"
                        maxLength={10}
                        value={customAlias}
                        onChange={(e) => {
                          setCustomAlias(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="Add alias here"
                        autoComplete="off"
                        spellCheck={false}
                        className={`h-11 w-full rounded-lg border bg-[var(--surface)] px-3 font-mono text-xs text-[var(--text)] placeholder:font-sans placeholder:text-[var(--text-3)] focus:outline-none ${
                          aliasInvalid
                            ? 'border-[var(--danger)] focus:border-[var(--danger)]'
                            : 'border-[var(--border-strong)] focus:border-[var(--accent)]'
                        }`}
                      />
                      <p className="mt-1 text-[11px] text-[var(--text-3)]">
                        3–10 alphanumeric chars
                      </p>
                    </div>
                  </div>

                  {/* Expiration chips */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div
                        className="flex flex-wrap items-center gap-1.5"
                        role="group"
                        aria-label="Expiration preset"
                      >
                        <span className="mr-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-2)]">
                          <Clock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                          <span>Expiry:</span>
                        </span>
                        {PRESETS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSelectPreset(p.id)}
                            aria-pressed={preset === p.id}
                            className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                              preset === p.id
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-2)] hover:text-[var(--text)]'
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            setShowCustomDate((v) => !v);
                            setPreset('custom');
                          }}
                          aria-pressed={preset === 'custom'}
                          className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                            preset === 'custom'
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-2)] hover:text-[var(--text)]'
                          }`}
                        >
                          Custom
                        </button>
                      </div>
                      {expiresAtInput && (
                        <span className="font-mono text-[11px] text-[var(--text-3)]">
                          {formatDate(expiresAtInput)}
                        </span>
                      )}
                    </div>

                    {showCustomDate && (
                      <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-2">
                        <label htmlFor="expires-at" className="text-[11px] font-medium text-[var(--text-2)]">
                          Until:
                        </label>
                        <input
                          id="expires-at"
                          type="datetime-local"
                          value={expiresAtInput}
                          onChange={(e) => {
                            setExpiresAtInput(e.target.value);
                            setPreset(e.target.value ? 'custom' : 'clear');
                          }}
                          className="h-8 flex-1 rounded border border-[var(--border-strong)] bg-[var(--surface)] px-2 font-mono text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-xs font-medium text-[var(--danger)]"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--cta-emerald)] text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--cta-emerald-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Shortening…</span>
                      </>
                    ) : (
                      <span>Shorten Link</span>
                    )}
                  </button>

                  <p className="text-[11px] leading-relaxed text-[var(--text-3)] italic">
                    By clicking Shorten Link, you agree with our{' '}
                    <button
                      type="button"
                      onClick={() => onOpenLegal('terms')}
                      className="text-[var(--accent)] underline"
                    >
                      Terms of Service
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => onOpenLegal('privacy')}
                      className="text-[var(--accent)] underline"
                    >
                      Privacy Policy
                    </button>
                    .
                  </p>
                </form>
              )}

              {/* Tab 2: Generate QR Code */}
              {activeTab === 'qr' && (
                <div className="space-y-4 p-5 sm:p-6">
                  <form onSubmit={handleQrGenerateSubmit} noValidate className="space-y-3">
                    <div>
                      <label
                        htmlFor="qr-url-input"
                        className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)]"
                      >
                        <Send className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        <span>
                          Destination URL <span className="text-rose-500">*</span>
                        </span>
                      </label>
                      <input
                        id="qr-url-input"
                        type="url"
                        value={qrUrlInput}
                        onChange={(e) => {
                          setQrUrlInput(e.target.value);
                          if (qrError) setQrError(null);
                        }}
                        placeholder="Paste destination URL to shorten & generate QR"
                        className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--text)] placeholder:font-sans placeholder:text-[var(--text-3)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={10}
                        value={qrAliasInput}
                        onChange={(e) => setQrAliasInput(e.target.value)}
                        placeholder="Optional alias"
                        aria-label="Optional alias for QR link"
                        className="h-10 w-36 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--text)] placeholder:font-sans placeholder:text-[var(--text-3)] focus:border-[var(--accent)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={qrLoading}
                        className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--cta-emerald)] px-4 text-xs font-semibold text-white hover:bg-[var(--cta-emerald-hover)] disabled:opacity-60"
                      >
                        {qrLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <QrCode className="h-4 w-4" />
                        )}
                        <span>Generate QR Code</span>
                      </button>
                    </div>

                    {qrError && (
                      <p role="alert" className="text-xs font-medium text-[var(--danger)]">
                        {qrError}
                      </p>
                    )}
                  </form>

                  {/* Preview existing or newly generated link QR */}
                  {activeQrTarget && (
                    <div className="flex flex-col items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 sm:flex-row">
                      <div className="shrink-0 rounded-xl border border-[var(--border)] bg-white p-2">
                        <img
                          src={activeQrSrc}
                          alt={`QR preview for ${activeQrTarget.shortUrl}`}
                          width={108}
                          height={108}
                          onError={() => setQrImgFallback(true)}
                          className="h-24 w-24 object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-xs font-semibold text-[var(--accent)]">
                            /{activeQrTarget.shortCode}
                          </span>
                          {urls.length > 1 && (
                            <select
                              aria-label="Select link for QR preview"
                              value={activeQrTarget.shortCode}
                              onChange={(e) => {
                                const found = urls.find((u) => u.shortCode === e.target.value);
                                if (found) {
                                  setQrSelectedItem(found);
                                  setQrImgFallback(isDemoMode);
                                }
                              }}
                              className="h-7 max-w-[120px] rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 font-mono text-[11px] text-[var(--text)]"
                            >
                              {urls.map((u) => (
                                <option key={u.shortCode} value={u.shortCode}>
                                  /{u.shortCode}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                        <div className="flex flex-wrap justify-center gap-1 sm:justify-start">
                          {[200, 300, 512].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => {
                                setQrSize(s);
                                if (!isDemoMode) setQrImgFallback(false);
                              }}
                              className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                                qrSize === s
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-3)]'
                              }`}
                            >
                              {s}px
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap justify-center gap-1.5 sm:justify-start">
                          <a
                            href={activeQrSrc}
                            download={`${activeQrTarget.shortCode}-${qrSize}px-qr.png`}
                            className="inline-flex h-7 items-center gap-1 rounded-md bg-[var(--accent)] px-2.5 text-[11px] font-semibold text-white"
                          >
                            <Download className="h-3 w-3" />
                            PNG
                          </a>
                          <button
                            type="button"
                            onClick={() => onCopy(activeQrTarget.shortUrl, `hero-qr-${activeQrTarget.shortCode}`)}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[11px] font-semibold text-[var(--text)]"
                          >
                            {copiedKey === `hero-qr-${activeQrTarget.shortCode}` ? (
                              <Check className="h-3 w-3 text-[var(--success)]" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            Copy
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Inline Created Spotlight */}
              {lastCreated && activeTab === 'shorten' && (
                <div
                  role="status"
                  className="animate-slide-up flex flex-wrap items-center justify-between gap-2 border-t border-[var(--success-border)] bg-[var(--success-soft)] px-5 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--success)]">
                      Short Link Ready
                    </p>
                    <a
                      href={lastCreated.shortUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-1 truncate font-mono text-xs font-semibold text-[var(--text)] hover:underline"
                    >
                      <span className="truncate">{lastCreated.shortUrl}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onCopy(lastCreated.shortUrl, `result-${lastCreated.shortCode}`)}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[11px] font-semibold text-[var(--text)]"
                    >
                      {copiedKey === `result-${lastCreated.shortCode}` ? (
                        <>
                          <Check className="h-3 w-3 text-[var(--success)]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenQr(lastCreated)}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[11px] font-semibold text-[var(--text)]"
                    >
                      <QrCode className="h-3 w-3" />
                      <span>QR</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspect(lastCreated.shortCode)}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[11px] font-semibold text-[var(--text)]"
                    >
                      <Info className="h-3 w-3" />
                      <span>Details</span>
                    </button>
                    <button
                      type="button"
                      onClick={onDismissResult}
                      aria-label="Dismiss created link"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-2)] hover:bg-[var(--surface)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sub-Hero "Your Recent Links:" Bar inspired by TinyURL */}
        <div className="mt-8 space-y-2">
          <p className="text-sm font-bold text-white">Your Recent Links:</p>
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-[var(--surface)] px-4 py-2 text-xs text-[var(--text)] shadow-lg">
            {!hasLoadedOnce && !isDemoMode ? (
              <span className="text-[var(--text-3)]">Loading recent links…</span>
            ) : recentLinks.length === 0 ? (
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[var(--text-2)]">
                  <Info className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <span>No links yet in your history. Create one above or try sample links.</span>
                </span>
                <button
                  type="button"
                  onClick={onEnterDemo}
                  className="font-semibold text-[var(--accent)] hover:underline"
                >
                  Load demo links →
                </button>
              </div>
            ) : (
              <div className="flex w-full flex-wrap items-center gap-2">
                {recentLinks.map((item) => (
                  <div
                    key={item.shortCode}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1"
                  >
                    <button
                      type="button"
                      onClick={() => onInspect(item.shortCode)}
                      className="font-mono text-xs font-semibold text-[var(--accent)] hover:underline"
                    >
                      /{item.shortCode}
                    </button>
                    <span className="text-[11px] text-[var(--text-3)] tabular-nums">
                      · {formatNumber(item.clickCount)} {item.clickCount === 1 ? 'click' : 'clicks'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onCopy(item.shortUrl, `recent-${item.shortCode}`)}
                      aria-label={`Copy ${item.shortUrl}`}
                      className="ml-0.5 rounded p-0.5 text-[var(--text-3)] hover:text-[var(--text)]"
                    >
                      {copiedKey === `recent-${item.shortCode}` ? (
                        <Check className="h-3 w-3 text-[var(--success)]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
