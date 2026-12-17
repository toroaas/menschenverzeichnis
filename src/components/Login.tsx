import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  Lock,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Brand, BrandMark } from './Brand';

type Mode = 'signin' | 'signup';

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,19}$/;
const LOGIN_EMAIL_DOMAIN = 'menschen.local';

function authErrorMessage(message?: string): string {
  const text = (message ?? '').toLowerCase();
  if (text.includes('invalid login credentials') || text.includes('invalid credentials')) {
    return 'Benutzername oder Passwort ist nicht korrekt.';
  }
  if (text.includes('username_taken') || text.includes('already registered') || text.includes('already exists')) {
    return 'Dieser Benutzername ist bereits vergeben.';
  }
  if (text.includes('invalid_username')) {
    return 'Der Benutzername ist ungültig. Erlaubt sind 3–20 Zeichen: Buchstaben, Zahlen, Punkt, Bindestrich und Unterstrich.';
  }
  if (text.includes('database error saving new user')) {
    return 'Dieser Benutzername ist bereits vergeben. Bitte wähle einen anderen.';
  }
  if (text.includes('email not confirmed')) {
    return 'Dieses Konto ist noch nicht bestätigt. Bitte wende dich an den Administrator.';
  }
  if (text.includes('password should be at least')) {
    return 'Das Passwort ist zu kurz (mindestens 8 Zeichen).';
  }
  if (text.includes('weak password') || text.includes('password is too weak')) {
    return 'Das Passwort ist zu schwach. Bitte wähle ein anderes.';
  }
  if (text.includes('signups not allowed') || text.includes('signup is disabled')) {
    return 'Die Registrierung ist gerade nicht verfügbar.';
  }
  if (text.includes('invalid email') || text.includes('email address') || text.includes('validate email')) {
    return 'Mit diesem Benutzernamen konnte kein Konto angelegt werden. Bitte wähle einen anderen Benutzernamen.';
  }
  if (text.includes('fetch') || text.includes('network') || text.includes('timeout')) {
    return 'Keine Verbindung zum Server. Prüfe deine Internetverbindung.';
  }
  if (text.includes('rate') || text.includes('too many')) {
    return 'Zu viele Versuche. Bitte warte einen Moment.';
  }
  return 'Das hat nicht geklappt. Bitte versuche es erneut.';
}

export function Login() {
  const [mode, setMode] = useState<Mode>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isSignup = mode === 'signup';

  function switchMode(nextMode: Mode) {
    if (busy || nextMode === mode) return;
    setMode(nextMode);
    setError(null);
    setNotice(null);
    setRepeat('');
    setShowPassword(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setError(null);
    setNotice(null);

    const rawName = username.trim();
    if (!rawName || !password) {
      setError('Bitte gib Benutzername und Passwort ein.');
      return;
    }

    setBusy(true);

    if (isSignup) {
      const cleanUsername = rawName.toLowerCase();
      if (!USERNAME_PATTERN.test(cleanUsername)) {
        setError(
          'Der Benutzername muss 3–20 Zeichen lang sein. Erlaubt sind Buchstaben, Zahlen, Punkt, Bindestrich und Unterstrich.',
        );
        setBusy(false);
        return;
      }
      if (password.length < 8) {
        setError('Das Passwort muss mindestens 8 Zeichen lang sein.');
        setBusy(false);
        return;
      }
      if (password !== repeat) {
        setError('Die beiden Passwörter stimmen nicht überein.');
        setBusy(false);
        return;
      }

      const { data: available, error: checkError } = await supabase.rpc('username_available', {
        p_username: cleanUsername,
      });

      if (checkError) {
        setError(authErrorMessage(checkError.message));
        setBusy(false);
        return;
      }
      if (!available) {
        setError('Dieser Benutzername ist bereits vergeben.');
        setBusy(false);
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: `${cleanUsername}@${LOGIN_EMAIL_DOMAIN}`,
        password,
        options: {
          data: { username: cleanUsername, display_name: cleanUsername },
        },
      });

      if (signUpError) {
        setError(authErrorMessage(signUpError.message));
        setBusy(false);
        return;
      }

      if (!data.session) {
        setBusy(false);
        setMode('signin');
        setPassword('');
        setRepeat('');
        setNotice('Dein Konto wurde angelegt. Melde dich jetzt mit deinem Benutzernamen an.');
        return;
      }

      setBusy(false);
      return;
    }

    // Anmeldung: Benutzername oder – als Übergang für das bestehende Konto – E-Mail-Adresse.
    let loginEmail = rawName;
    if (!rawName.includes('@')) {
      const { data: resolvedEmail, error: resolveError } = await supabase.rpc(
        'login_email_for_username',
        { p_username: rawName.toLowerCase() },
      );

      if (resolveError) {
        setError(authErrorMessage(resolveError.message));
        setBusy(false);
        return;
      }
      if (!resolvedEmail) {
        setError('Benutzername oder Passwort ist nicht korrekt.');
        setBusy(false);
        return;
      }
      loginEmail = resolvedEmail;
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password,
    });

    if (signInError) {
      setError(authErrorMessage(signInError.message));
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
          <p className="eyebrow">{isSignup ? 'Neues Konto' : 'Privat & nur für dich'}</p>
          <h1 id="login-title" className="login-title">
            Die richtige Person <em>für jede Frage.</em>
          </h1>
          <p className="login-lead">
            {isSignup
              ? 'Wähle einen Benutzernamen und ein Passwort. Dein Verzeichnis bleibt privat und gehört nur dir.'
              : 'Melde dich mit deinem Benutzernamen und Passwort an, um dein persönliches Verzeichnis zu öffnen.'}
          </p>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label className="field-label" htmlFor="login-username">
                Benutzername
              </label>
              <div className="input-icon-wrap">
                <UserRound size={17} aria-hidden="true" />
                <input
                  id="login-username"
                  className="field-input has-icon"
                  type="text"
                  inputMode="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="z. B. tobi"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  disabled={busy}
                />
              </div>
              <p className="field-hint">
                {isSignup
                  ? '3–20 Zeichen: Buchstaben, Zahlen, Punkt, Bindestrich und Unterstrich.'
                  : 'Du kannst auch deine E-Mail-Adresse eingeben.'}
              </p>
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
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  placeholder={isSignup ? 'Mindestens 8 Zeichen' : 'Dein Passwort'}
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

            {isSignup && (
              <div className="field">
                <label className="field-label" htmlFor="login-password-repeat">
                  Passwort wiederholen
                </label>
                <div className="input-icon-wrap">
                  <KeyRound size={17} aria-hidden="true" />
                  <input
                    id="login-password-repeat"
                    className="field-input has-icon has-trailing"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Passwort noch einmal eingeben"
                    value={repeat}
                    onChange={(event) => setRepeat(event.target.value)}
                    disabled={busy}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="form-error" role="alert">
                <AlertCircle size={17} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="form-notice" role="status">
                <CheckCircle2 size={17} aria-hidden="true" />
                <span>{notice}</span>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-lg login-submit" disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle size={18} className="spin" aria-hidden="true" />
                  {isSignup ? 'Konto wird angelegt …' : 'Anmelden …'}
                </>
              ) : (
                <>
                  {isSignup ? 'Konto erstellen' : 'Anmelden'}
                  <ArrowRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className="login-switch">
            {isSignup ? (
              <p>
                Schon registriert?{' '}
                <button
                  type="button"
                  className="login-switch-btn"
                  onClick={() => switchMode('signin')}
                  disabled={busy}
                >
                  Zur Anmeldung
                </button>
              </p>
            ) : (
              <p>
                Noch kein Konto?{' '}
                <button
                  type="button"
                  className="login-switch-btn"
                  onClick={() => switchMode('signup')}
                  disabled={busy}
                >
                  Jetzt registrieren
                </button>
              </p>
            )}
          </div>

          <p className="login-note">
            <ShieldCheck size={15} aria-hidden="true" />
            Deine Daten sind durch Login und Datenbankregeln geschützt. Jeder Zugang sieht nur
            die eigenen Personen.
          </p>
        </section>

        <p className="login-foot">Menschen · Dein persönliches Verzeichnis</p>
      </main>
    </div>
  );
}
