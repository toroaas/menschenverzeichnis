import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, LoaderCircle, Lock, Mail, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Brand, BrandMark } from './Brand';

function loginErrorMessage(message?: string): string {
  const text = (message ?? '').toLowerCase();
  if (text.includes('invalid')) return 'E-Mail oder Passwort ist nicht korrekt.';
  if (text.includes('fetch') || text.includes('network')) {
    return 'Keine Verbindung zum Server. Prüfe deine Internetverbindung.';
  }
  if (text.includes('rate') || text.includes('too many')) {
    return 'Zu viele Versuche. Bitte warte einen Moment.';
  }
  return 'Die Anmeldung hat nicht geklappt. Bitte versuche es erneut.';
}

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Bitte gib E-Mail und Passwort ein.');
      return;
    }

    setBusy(true);
    setError(null);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (signInError) {
      setError(loginErrorMessage(signInError.message));
      setBusy(false);
    }
  }

  return (
    <div className="login-shell">
      <header className="login-top">
        <Brand />
      </header>

      <main className="login-main">
        <section className="login-card" aria-labelledby="login-title">
          <div className="login-card-glow" aria-hidden="true" />
          <div className="login-badge">
            <BrandMark size="lg" />
          </div>
          <p className="eyebrow">Privat &amp; nur für dich</p>
          <h1 id="login-title" className="login-title">
            Die richtige Person <em>für jede Frage.</em>
          </h1>
          <p className="login-lead">
            Melde dich an, um dein persönliches Verzeichnis zu öffnen.
          </p>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label className="field-label" htmlFor="login-email">
                E-Mail
              </label>
              <div className="input-icon-wrap">
                <Mail size={17} aria-hidden="true" />
                <input
                  id="login-email"
                  className="field-input has-icon"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="name@beispiel.de"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={busy}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="login-password">
                Passwort
              </label>
              <div className="input-icon-wrap">
                <Lock size={17} aria-hidden="true" />
                <input
                  id="login-password"
                  className="field-input has-icon has-trailing"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Dein Passwort"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={busy}
                />
                <button
                  type="button"
                  className="input-trailing-btn"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Passwort verbergen' : 'Passwort anzeigen'}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="form-error" role="alert">
                <AlertCircle size={17} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-lg login-submit" disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle size={18} className="spin" aria-hidden="true" />
                  Anmelden …
                </>
              ) : (
                <>
                  Anmelden
                  <ArrowRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className="login-note">
            <ShieldCheck size={15} aria-hidden="true" />
            Deine Daten sind durch Login und Datenbankregeln geschützt.
          </p>
        </section>

        <p className="login-foot">Menschen · Dein persönliches Verzeichnis</p>
      </main>
    </div>
  );
}
