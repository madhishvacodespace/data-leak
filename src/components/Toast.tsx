import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useVault } from '../context/VaultContext';

export function Toast() {
  const { toast } = useVault();
  if (!toast) return null;

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'error'
      ? AlertCircle
      : Info;

  const iconColor =
    toast.tone === 'success'
      ? 'text-success-container'
      : toast.tone === 'error'
      ? 'text-error-container'
      : 'text-cyan-accent';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-md bg-primary text-on-primary shadow-lg flex items-center gap-2.5 font-label text-label-md max-w-sm"
    >
      <Icon className={`w-5 h-5 shrink-0 ${iconColor}`} aria-hidden="true" />
      <span>{toast.message}</span>
    </div>
  );
}
