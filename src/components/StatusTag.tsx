interface StatusTagProps {
  label: string;
  tone?: 'success' | 'warning' | 'error' | 'tertiary' | 'secondary' | 'neutral';
}

const TONE_CLASSES: Record<NonNullable<StatusTagProps['tone']>, string> = {
  success: 'bg-success-container text-on-success-container',
  warning: 'bg-warning-container text-on-warning-container',
  error: 'bg-error-container text-on-error-container',
  tertiary: 'bg-tertiary-container text-on-tertiary-container',
  secondary: 'bg-secondary-container text-on-secondary-container',
  neutral: 'bg-surface-container text-on-surface',
};

export function StatusTag({ label, tone = 'neutral' }: StatusTagProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-[11px] font-semibold whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}
