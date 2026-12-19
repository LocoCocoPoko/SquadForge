import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { defaultWorkspaceMode, supabase } from './client';

type Mode = 'demo' | 'live';
const modeKey = 'squadforge.workspace.mode.v1';

interface AuthState {
  mode: Mode;
  configured: boolean;
  session: Session | null;
  loading: boolean;
  authError: string;
  selectMode: (mode: Mode) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

function initialMode(): Mode {
  if (!supabase) return 'demo';
  try {
    const saved = sessionStorage.getItem(modeKey);
    if (saved === 'live' || saved === 'demo') return saved;
  } catch {
    /* use the configured default */
  }
  return defaultWorkspaceMode;
}

export function WorkspaceAuth({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    let authEventReceived = false;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!active) return;
      authEventReceived = true;
      setSession(next);
      setLoading(false);
      setAuthError('');
    });
    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active || authEventReceived) return;
        if (error) setAuthError(error.message);
        setSession(error ? null : data.session);
        setLoading(false);
      })
      .catch(() => {
        if (active && !authEventReceived) {
          setAuthError('Unable to restore your session. Please sign in again.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  function selectMode(next: Mode) {
    const available = supabase ? next : 'demo';
    setMode(available);
    try {
      sessionStorage.setItem(modeKey, available);
    } catch {
      /* memory-only selection */
    }
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw new Error(error.message);
    setSession(null);
  }

  return (
    <AuthContext.Provider
      value={{
        mode,
        configured: Boolean(supabase),
        session,
        loading,
        authError,
        selectMode,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useWorkspaceAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('Workspace authentication is required.');
  return context;
}
