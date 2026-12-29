import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useVault } from '../context/VaultContext';

export function Modal() {
  const { modal, closeModal } = useVault();

  useEffect(() => {
    if (!modal.open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [modal.open, closeModal]);

  if (!modal.open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-modal-title"
      onClick={closeModal}
    >
      <div
        className="rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant shadow-xl w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-6 py-4 border-b border-outline-variant/50 flex items-center justify-between gap-4">
          <h2 id="app-modal-title" className="font-title text-title-lg font-semibold text-on-surface">
            {modal.title}
          </h2>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-md flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="px-6 py-4 font-body text-body-md text-on-surface-variant">
          {modal.content}
        </div>

        <footer className="px-6 py-4 bg-surface-container-low/60 border-t border-outline-variant/50 flex items-center justify-end gap-3">
          {!modal.hideCancel && (
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-md border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-lg hover:bg-surface-container-low"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              modal.onConfirm?.();
              closeModal();
            }}
            className={`px-4 py-2 rounded-md font-label text-label-lg transition-colors ${
              modal.isDestructive
                ? 'bg-error text-on-error hover:opacity-90'
                : 'bg-secondary text-on-secondary hover:bg-primary'
            }`}
          >
            {modal.confirmLabel}
          </button>
        </footer>
      </div>
    </div>
  );
}
