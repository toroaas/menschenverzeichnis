import { useState, type FormEvent } from 'react';
import { AlertCircle, Eye, EyeOff, KeyRound, LoaderCircle, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Modal } from './Modal';

type ChangePasswordDialogProps = {
  onClose: () => void;
  onDone: () => void;
};

export function ChangePasswordDialog({ onClose, onDone }: ChangePasswordDialogProps) {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    if (password.length < 8) {
      setError('Das neue Passwort muss mindestens 8 Zeichen lang sein.');
      return;
    }
    if (password !== repeat) {
      setError('Die beiden Passwörter stimmen nicht überein.');
      return;
    }

    setBusy(true);
    setError(null);

    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      const text = updateError.message.toLowerCase();
      if (text.includes('should be different') || text.includes('same password')) {
        setError('Das neue Passwort muss sich vom bisherigen unterscheiden.');
      } else if (text.includes('password')) {
        setError('Das Passwort erfüllt die Anforderungen nicht. Bitte wähle ein anderes.');
      } else {
        setError('Das Passwort konnte nicht geändert werden. Bitte versuche es erneut.');
      }
      setBusy(false);
      return;
    }

    setBusy(false);
    onDone();
  }

  return (
    <Modal onClose={onClose} labelledBy="password-dialog-title" className="modal-small" dismissible={!busy}>
      <div className="modal-head">
        <div>
          <p className="eyebrow">Konto</p>
          <h2 id="password-dialog-title" className="modal-title">
            Passwort ändern
          </h2>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Dialog schließen" disabled={busy}>
          <X size={18} />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body password-body">
          <p className="modal-lead">
            Wähle ein neues Passwort mit mindestens 8 Zeichen. Du bleibst danach angemeldet.
          </p>

          <div className="field">
            <label className="field-label" htmlFor="new-password">
              Neues Passwort
            </label>
            <div className="input-icon-wrap">
              <KeyRound size={17} aria-hidden="true" />
              <input
                id="new-password"
                className="field-input has-icon has-trailing"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={busy}
                autoFocus
              />
              <button
                type="button"
                className="input-trailing-btn"
                onClick={() => setShow((value) => !value)}
                aria-label={show ? 'Passwörter verbergen' : 'Passwörter anzeigen'}
                tabIndex={-1}
              >
                {show ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="repeat-password">
              Neues Passwort wiederholen
            </label>
            <div className="input-icon-wrap">
              <KeyRound size={17} aria-hidden="true" />
              <input
                id="repeat-password"
                className="field-input has-icon has-trailing"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                value={repeat}
                onChange={(event) => setRepeat(event.target.value)}
                disabled={busy}
              />
            </div>
          </div>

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
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? (
              <>
                <LoaderCircle size={17} className="spin" aria-hidden="true" />
                Wird gespeichert …
              </>
            ) : (
              'Passwort speichern'
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
