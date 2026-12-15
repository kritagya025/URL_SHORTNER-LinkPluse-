import { Check, Copy, Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FALLBACK_QR_SVG_DATA_URI, getQrCodeEndpoint } from '../lib/api';

interface QrModalProps {
  target: { shortCode: string; shortUrl: string } | null;
  isDemoMode: boolean;
  copiedKey: string | null;
  onCopy: (text: string, key: string) => void;
  onClose: () => void;
}

const SIZES = [200, 300, 512, 1024] as const;

export function QrModal({ target, isDemoMode, copiedKey, onCopy, onClose }: QrModalProps) {
  const [size, setSize] = useState<number>(300);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    setFallback(isDemoMode);
    setSize(300);
  }, [target, isDemoMode]);

  if (!target) return null;

  const endpoint = getQrCodeEndpoint(target.shortCode, size);
  const imgSrc = fallback ? FALLBACK_QR_SVG_DATA_URI : endpoint;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="animate-slide-up relative z-10 w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="qr-modal-title" className="text-base font-bold text-[var(--text)]">
              QR Code Studio
            </h2>
            <p className="font-mono text-xs text-[var(--text-3)]">/{target.shortCode}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR code modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-col items-center gap-3">
          <div className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-inner">
            <img
              src={imgSrc}
              alt={`QR code for ${target.shortUrl}`}
              width={200}
              height={200}
              onError={() => setFallback(true)}
              className="h-48 w-48 object-contain"
            />
          </div>

          {fallback && (
            <p className="text-center text-[11px] text-[var(--warning)]">
              Showing offline preview — rebuild/connect backend for live ZXing PNG export.
            </p>
          )}

          <div className="flex items-center gap-1.5" role="group" aria-label="QR resolution">
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSize(s);
                  if (!isDemoMode) setFallback(false);
                }}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                  size === s
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-2)] hover:text-[var(--text)]'
                }`}
              >
                {s}px
              </button>
            ))}
          </div>

          <p className="w-full truncate text-center font-mono text-xs text-[var(--text-2)]">
            {target.shortUrl}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <a
            href={imgSrc}
            download={`${target.shortCode}-${size}px-qr.png`}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-3 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download PNG</span>
          </a>
          <button
            type="button"
            onClick={() => onCopy(target.shortUrl, 'qr-modal-copy')}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]"
          >
            {copiedKey === 'qr-modal-copy' ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
