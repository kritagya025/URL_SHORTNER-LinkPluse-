import { Activity, Moon, Search, Sparkles, Sun, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Theme } from '../hooks/useTheme';
import { extractShortCode } from '../lib/format';
import type { ApiConnectionState, HealthStatus } from '../types/url';

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
  apiState: ApiConnectionState;
  health: HealthStatus | null;
  latencyMs: number | null;
  isDemoMode: boolean;
  onToggleDemo: () => void;
  onLookupCode: (code: string) => void;
}

export function Header({
  theme,
  onToggleTheme,
  apiState,
  health,
  latencyMs,
  isDemoMode,
  onToggleDemo,
  onLookupCode,
}: HeaderProps) {
  const [lookupInput, setLookupInput] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const code = extractShortCode(lookupInput);
    if (!code) return;
    onLookupCode(code);
    setMobileSearchOpen(false);
  };

  const statusMeta = (() => {
    if (isDemoMode) {
      return {
        label: 'Demo Mode',
        sub: 'Sample dataset',
        dotClass: 'bg-sky-300',
        pillClass: 'border-sky-300/35 bg-sky-400/15 text-sky-100',
        pulse: false,
      };
    }
    if (apiState === 'online') {
      return {
        label: 'Connected',
        sub: latencyMs !== null ? `Live 3s · ${latencyMs}ms` : 'Live 3s',
        dotClass: 'bg-emerald-400',
        pillClass: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-100',
        pulse: true,
      };
    }
    if (apiState === 'degraded') {
      return {
        label: 'Degraded',
        sub: health?.httpStatus ? `HTTP ${health.httpStatus}` : 'Partial',
        dotClass: 'bg-amber-400',
        pillClass: 'border-amber-400/40 bg-amber-400/15 text-amber-100',
        pulse: false,
      };
    }
    if (apiState === 'offline') {
      return {
        label: 'Offline',
        sub: 'Retrying',
        dotClass: 'bg-rose-400',
        pillClass: 'border-rose-400/40 bg-rose-400/15 text-rose-100',
        pulse: false,
      };
    }
    return {
      label: 'Connecting…',
      sub: '',
      dotClass: 'bg-slate-300',
      pillClass: 'border-white/20 bg-white/10 text-slate-100',
      pulse: false,
    };
  })();

  return (
    <header
      className="sticky top-0 z-40 border-b border-white/10 text-white shadow-sm backdrop-blur-md"
      style={{ background: 'linear-gradient(90deg, var(--nav-from) 0%, var(--nav-to) 100%)' }}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 lg:gap-7">
          <a href="#top" className="group flex shrink-0 items-center gap-2.5 text-white no-underline">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white shadow-sm shadow-black/20 transition-transform duration-200 group-hover:scale-105">
              <Activity className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight uppercase">
              LINKPULSE
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-5 text-sm font-medium text-white/85 md:flex">
            <a href="#analytics" className="transition-colors hover:text-white">
              Analytics
            </a>
            <a href="#links-section" className="transition-colors hover:text-white">
              Managed Links
            </a>
            <a href="#faq" className="transition-colors hover:text-white">
              Architecture &amp; FAQ
            </a>
          </nav>

          <div
            className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium ${statusMeta.pillClass}`}
            title={
              health
                ? `Service: ${health.service} | DB: ${health.database} | HTTP ${health.httpStatus}`
                : 'Backend connectivity status'
            }
          >
            <span className="relative flex h-2 w-2 shrink-0">
              {statusMeta.pulse && (
                <span
                  className={`animate-pulse-ring absolute inline-flex h-full w-full rounded-full ${statusMeta.dotClass}`}
                />
              )}
              <span className={`relative inline-flex h-2 w-2 rounded-full ${statusMeta.dotClass}`} />
            </span>
            <span>{statusMeta.label}</span>
            {statusMeta.sub && (
              <span className="hidden font-mono text-[11px] opacity-85 xl:inline">
                {statusMeta.sub}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <form
            onSubmit={handleSubmit}
            role="search"
            aria-label="Look up short code"
            className="relative hidden sm:block"
          >
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-white/60"
              aria-hidden="true"
            />
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="Inspect code…"
              aria-label="Look up a short code"
              autoComplete="off"
              spellCheck={false}
              className="h-9 w-40 rounded-lg border border-white/20 bg-white/10 pr-3 pl-8 font-mono text-xs text-white placeholder:font-sans placeholder:text-white/65 transition-all focus:w-52 focus:border-white/50 focus:bg-white/15 focus:outline-none"
            />
          </form>

          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="Toggle quick lookup"
            aria-expanded={mobileSearchOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 sm:hidden"
          >
            {mobileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleDemo}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              isDemoMode
                ? 'border-amber-300/60 bg-amber-400/20 text-amber-100'
                : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
            }`}
            title={isDemoMode ? 'Exit demo mode and reconnect to API' : 'Preview dashboard with sample demo links'}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{isDemoMode ? 'Exit Demo' : 'Try Demo'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileSearchOpen && (
        <div className="border-t border-white/15 bg-black/20 px-4 py-2.5 sm:hidden">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="Paste short code or URL…"
              autoFocus
              className="h-9 flex-1 rounded-lg border border-white/25 bg-white/10 px-3 font-mono text-xs text-white placeholder:font-sans placeholder:text-white/65 focus:border-white focus:outline-none"
            />
            <button
              type="submit"
              className="h-9 rounded-lg bg-emerald-500 px-3 text-xs font-semibold text-white"
            >
              Inspect
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
