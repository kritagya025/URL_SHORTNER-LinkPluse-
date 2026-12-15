import { AlertCircle, Check, Info, X } from 'lucide-react';
import type { ToastItem } from '../types/url';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-xs flex-col gap-2"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isInfo = toast.type === 'info';
        return (
          <div
            key={toast.id}
            role={isError ? 'alert' : 'status'}
            className="animate-slide-up pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-xs font-medium text-[var(--text)] shadow-xl"
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                isError
                  ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                  : isInfo
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'bg-[var(--success-soft)] text-[var(--success)]'
              }`}
            >
              {isError ? (
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              ) : isInfo ? (
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </span>
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[var(--text-3)] hover:text-[var(--text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
