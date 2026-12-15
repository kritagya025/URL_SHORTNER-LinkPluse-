import { useState, type FormEvent } from 'react';
import type { Theme } from '../hooks/useTheme';
import { extractShortCode } from '../lib/format';
import type { ApiConnectionState, HealthStatus } from '../types/url';
import { BrandPulseIcon, CloseIcon, MoonIcon, SamplePlayIcon, SearchIcon, SunIcon } from './Icons';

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
        dotClass: 'bg-[#7dc4d8]',
        pillClass: 'border-[#2b5b78] bg-[#0b3854] text-[#d5eef5]',
        pulse: false,
      };
    }
    if (apiState === 'online') {
      return {
        label: 'Connected',
        sub: latencyMs !== null ? `Live 3s · ${latencyMs}ms` : 'Live 3s',
        dotClass: 'bg-[#45b37c]',
        pillClass: 'border-[#1d5e45] bg-[#093228] text-[#cbeede]',
        pulse: true,
      };
    }
    if (apiState === 'degraded') {
      return {
        label: 'Degraded',
        sub: health?.httpStatus ? `HTTP ${health.httpStatus}` : 'Partial',
        dotClass: 'bg-[#d4963a]',
        pillClass: 'border-[#6b4d1b] bg-[#2e210b] text-[#f5dfb8]',
        pulse: false,
      };
    }
    if (apiState === 'offline') {
      return {
        label: 'Offline',
        sub: 'Retrying',
        dotClass: 'bg-[#e26464]',
        pillClass: 'border-[#6d292e] bg-[#301316] text-[#f7d0d3]',
        pulse: false,
      };
    }
    return {
      label: 'Connecting…',
      sub: '',
      dotClass: 'bg-[#9aa9b8]',
      pillClass: 'border-[#1e4663] bg-[#0c314b] text-[#d9e2ec]',
      pulse: false,
    };
  })();

  return (
    <header
      className="sticky top-0 z-40 border-b border-[#143c57] text-[#f1f5f9]"
      style={{ backgroundColor: 'var(--nav-bg)' }}
    >
      <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 lg:gap-7">
          <a href="#top" className="flex shrink-0 items-center gap-2 text-[#f1f5f9] no-underline">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--cta-emerald)] text-[#f5f7fa]">
              <BrandPulseIcon className="h-4 w-4" />
            </span>
            <span className="text-base font-bold tracking-tight uppercase">LINKPULSE</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-5 text-sm font-medium text-[#cbd5e1] md:flex"
          >
            <a href="#analytics" className="transition-colors hover:text-[#f8fafc]">
              Analytics
            </a>
            <a href="#links-section" className="transition-colors hover:text-[#f8fafc]">
              Managed Links
            </a>
            <a href="#faq" className="transition-colors hover:text-[#f8fafc]">
              Architecture &amp; FAQ
            </a>
          </nav>

          <div
            className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusMeta.pillClass}`}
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
              <span className="hidden font-mono text-[11px] opacity-90 xl:inline">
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
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#94a3b8]" />
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="Inspect code…"
              aria-label="Look up a short code"
              autoComplete="off"
              spellCheck={false}
              className="h-8 w-40 rounded-md border border-[#1e4967] bg-[#0b334f] pr-3 pl-8 font-mono text-xs text-[#f1f5f9] placeholder:font-sans placeholder:text-[#94a3b8] transition-colors focus:w-52 focus:border-[#4ea8c2] focus:bg-[#0e3c5c] focus:outline-none"
            />
          </form>

          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="Toggle quick lookup"
            aria-expanded={mobileSearchOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#1e4967] bg-[#0b334f] text-[#e2e8f0] hover:bg-[#114266] sm:hidden"
          >
            {mobileSearchOpen ? <CloseIcon className="h-4 w-4" /> : <SearchIcon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleDemo}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors ${
              isDemoMode
                ? 'border-[#8a6523] bg-[#2e210b] text-[#f5dfb8]'
                : 'border-[#1e4967] bg-[#0b334f] text-[#e2e8f0] hover:bg-[#114266]'
            }`}
            title={
              isDemoMode
                ? 'Exit demo mode and reconnect to API'
                : 'Preview dashboard with sample demo links'
            }
          >
            <SamplePlayIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isDemoMode ? 'Exit Demo' : 'Try Demo'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#1e4967] bg-[#0b334f] text-[#e2e8f0] transition-colors hover:bg-[#114266]"
          >
            {theme === 'dark' ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileSearchOpen && (
        <div className="border-t border-[#143c57] bg-[#052236] px-4 py-2.5 sm:hidden">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="Paste short code or URL…"
              autoFocus
              className="h-8 flex-1 rounded-md border border-[#1e4967] bg-[#0b334f] px-3 font-mono text-xs text-[#f1f5f9] placeholder:font-sans placeholder:text-[#94a3b8] focus:border-[#4ea8c2] focus:outline-none"
            />
            <button
              type="submit"
              className="h-8 rounded-md bg-[var(--cta-emerald)] px-3 text-xs font-semibold text-[#f5f7fa]"
            >
              Inspect
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
