import { AlertIcon, SpinnerIcon } from './Icons';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  error: string | null;
  pending: boolean;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  error,
  pending,
  confirmLabel = 'Delete',
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
    >
      <div
        className="fixed inset-0 bg-black/45"
        onClick={() => !pending && onCancel()}
        aria-hidden="true"
      />
      <div className="animate-slide-up relative z-10 w-full max-w-md rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[var(--overlay-shadow)]">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]">
            <AlertIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 id="confirm-dialog-title" className="text-base font-bold text-[var(--text)]">
              {title}
            </h2>
            <p id="confirm-dialog-desc" className="mt-1 text-xs leading-relaxed text-[var(--text-2)]">
              {description}
            </p>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-md border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]"
          >
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="h-9 rounded-md border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#c53030] px-4 text-xs font-semibold text-[#f8fafc] hover:bg-[#9b2c2c] disabled:opacity-60"
          >
            {pending && <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />}
            <span>{pending ? 'Deleting…' : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
