import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

const FAQ_ITEMS = [
  {
    q: 'How does LinkPulse generate short codes?',
    a: 'Random links use a 6-character Base62 alphabet (a–z, A–Z, 0–9) generated with Java SecureRandom (~56.8 billion combinations) with automatic collision retries. You can also specify a custom alphanumeric alias of 3–10 characters.',
  },
  {
    q: 'How are click counts kept accurate under concurrent traffic?',
    a: 'Every redirect executes an atomic SQL UPDATE (click_count = click_count + 1) directly in PostgreSQL and responds with HTTP 302 Found plus Cache-Control: no-store so browsers never bypass click tracking.',
  },
  {
    q: 'What happens when a shortened link expires?',
    a: 'Once the optional expiration timestamp passes, LinkPulse stops redirecting and answers requests with HTTP 410 Gone. You can bulk-remove all expired links at any time using the Purge Expired action.',
  },
  {
    q: 'What security protections are built into the backend?',
    a: 'LinkPulse validates URL length (<= 2,048 chars), restricts schemes to http/https, blocks SSRF targets (localhost, private/link-local/CGNAT IPs, and obfuscated host forms), enforces OWASP/CSP headers, and rate-limits link creation per IP.',
  },
  {
    q: 'How do QR codes work?',
    a: 'Clicking QR Code calls GET /api/urls/{shortCode}/qr on the Spring Boot backend, which renders a high-resolution PNG via ZXing (configurable from 64px to 1024px) ready for instant preview or download.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--card-shadow)] sm:p-8"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
            How It Works
          </p>
          <h2
            id="faq-heading"
            className="font-display mt-2 text-2xl leading-tight font-bold tracking-tight text-[var(--text)] sm:text-3xl"
          >
            Frequently
            <br />
            Asked
            <br />
            Questions
          </h2>
          <p className="mt-3 text-xs leading-relaxed text-[var(--text-3)]">
            Architecture, redirect semantics, SSRF validation, and QR code rendering built on Spring Boot 3 &amp; PostgreSQL 16.
          </p>
        </div>

        <div className="divide-y divide-[var(--border)] lg:col-span-8">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q} className="py-3.5 first:pt-0 last:pb-0">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 py-1 text-left text-sm font-semibold text-[var(--text)] hover:text-[var(--accent)]"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--text-3)] transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[var(--accent)]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 pr-6 text-xs leading-relaxed text-[var(--text-2)]">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
