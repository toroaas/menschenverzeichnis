import type { ReactNode } from 'react';
import { AlertCircle, LoaderCircle, Trash2 } from 'lucide-react';
import { Modal } from './Modal';

type ConfirmDialogProps = {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  busyLabel?: string;
  busy: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  busyLabel = 'Wird gelöscht …',
  busy,
  error,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal onClose={onClose} labelledBy="confirm-dialog-title" className="modal-small" dismissible={!busy}>
      <div className="confirm-body">
        <div className="confirm-icon" aria-hidden="true">
          <Trash2 size={22} />
        </div>
        <h2 id="confirm-dialog-title" className="modal-title">
          {title}
        </h2>
        <div className="confirm-text">{description}</div>

        {error && (
          <div className="form-error" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </div>
      <div className="modal-foot">
        <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
          Abbrechen
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? (
            <>
              <LoaderCircle size={17} className="spin" aria-hidden="true" />
              {busyLabel}
            </>
          ) : (
            <>
              <Trash2 size={16} aria-hidden="true" />
              {confirmLabel}
            </>
          )}
        </button>
      </div>
    </Modal>
  );
}
