import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { LoaderCircle } from 'lucide-react';
import { supabase } from './lib/supabase';
import { AmbientBackground } from './components/Ambient';
import { BrandMark } from './components/Brand';
import { Login } from './components/Login';
import { Directory } from './components/Directory';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setChecking(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setChecking(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <>
      <AmbientBackground />
      {checking ? (
        <div className="splash" role="status" aria-live="polite">
          <div className="splash-mark">
            <BrandMark size="lg" />
          </div>
          <LoaderCircle className="spin" size={22} aria-hidden="true" />
          <p>Dein Verzeichnis wird geöffnet …</p>
        </div>
      ) : session ? (
        <Directory key={session.user.id} session={session} />
      ) : (
        <Login />
      )}
    </>
  );
}
