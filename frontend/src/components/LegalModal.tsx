import { X } from 'lucide-react';

interface LegalModalProps {
  kind: 'terms' | 'privacy' | null;
  onClose: () => void;
}

export function LegalModal({ kind, onClose }: LegalModalProps) {
  if (!kind) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="animate-slide-up relative z-10 flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <h2 id="legal-modal-title" className="text-base font-bold text-[var(--text)]">
            {kind === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-[var(--text-2)]">
          {kind === 'terms' ? (
            <>
              <div>
                <h3 className="font-semibold text-[var(--text)]">1. Acceptable Use</h3>
                <p className="mt-1">
                  LinkPulse is built for creating fast, readable short links to legitimate public web resources. Creating links to phishing campaigns, malware, credential harvesters, or internal SSRF targets is strictly prohibited.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[var(--text)]">2. Availability &amp; Expirations</h3>
                <p className="mt-1">
                  You may set optional expirations (from 1 hour to custom dates). Once a link passes its expiration timestamp, it returns HTTP 410 Gone and stops redirecting traffic.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[var(--text)]">3. Rate Limits</h3>
                <p className="mt-1">
                  To preserve low-latency redirects for all users, creation requests via POST /api/urls are throttled per client IP and return HTTP 429 when exceeded.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[var(--text)]">4. Deletion</h3>
                <p className="mt-1">
                  You can delete individual links or purge expired links at any time via the dashboard.
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <h3 className="font-semibold text-[var(--text)]">1. Information Stored</h3>
                <p className="mt-1">
                  LinkPulse stores only the destination URL, generated short code, creation timestamp, aggregate click counter, and optional expiration date.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[var(--text)]">2. Privacy-First Click Analytics</h3>
                <p className="mt-1">
                  Redirects increment an atomic aggregate counter without tracking individual visitors, browser fingerprints, or third-party cookies.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[var(--text)]">3. Local Browser Storage</h3>
                <p className="mt-1">
                  This interface uses <code className="font-mono">localStorage</code> solely to remember your light or dark theme preference.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end border-t border-[var(--border)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
