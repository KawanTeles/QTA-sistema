import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabaseClient';
import type { Role } from '../types/database';

interface AuthState {
  session: Session | null;
  role: Role | null;
  loading: boolean;
}

const AuthContext = createContext<AuthState>({ session: null, role: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, role: null, loading: true });

  useEffect(() => {
    let cancelled = false;

    async function resolve(session: Session | null) {
      if (!session) {
        if (!cancelled) setState({ session: null, role: null, loading: false });
        return;
      }
      // Atualiza sessão e loading juntos para nunca renderizar com sessão nova
      // e papel antigo (evita redirecionar telas de admin antes do papel carregar).
      if (!cancelled) setState((prev) => ({ session, role: prev.role, loading: true }));
      const { data, error } = await supabase.from('members').select('role').eq('user_id', session.user.id).maybeSingle();
      if (!cancelled) setState({ session, role: error ? null : (data?.role ?? null), loading: false });
    }

    supabase.auth.getSession().then(({ data }) => resolve(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      resolve(newSession);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
