import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastState = {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
} | null;

export function Toast({ toast, onDismiss }: { toast: ToastState; onDismiss: () => void }) {
  if (!toast) return null;

  return (
    <div className={`toast toast-${toast.type}`} role="status" aria-live="polite">
      {toast.type === 'success' && <CheckCircle2 size={18} aria-hidden="true" />}
      {toast.type === 'error' && <AlertCircle size={18} aria-hidden="true" />}
      {toast.type === 'info' && <Info size={18} aria-hidden="true" />}
      <span>{toast.message}</span>
      <button type="button" className="toast-close" onClick={onDismiss} aria-label="Hinweis schließen">
        <X size={15} />
      </button>
    </div>
  );
}
