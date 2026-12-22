import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabaseClient';
import type { MemberStatus, Role } from '../types/database';

interface AuthState {
  session: Session | null;
  role: Role | null;
  status: MemberStatus | null;
  recovery: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthState>({ session: null, role: null, status: null, recovery: false, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, role: null, status: null, recovery: false, loading: true });

  useEffect(() => {
    let cancelled = false;

    async function resolve(session: Session | null) {
      if (!session) {
        if (!cancelled) setState({ session: null, role: null, status: null, recovery: false, loading: false });
        return;
      }
      // Atualiza sessão e loading juntos para nunca renderizar com sessão nova
      // e papel antigo (evita redirecionar telas de admin antes do papel carregar).
      if (!cancelled) setState((prev) => ({ ...prev, session, loading: true }));
      const { data, error } = await supabase
        .from('members')
        .select('role, status')
        .eq('user_id', session.user.id)
        .maybeSingle();
      if (!cancelled) {
        setState((prev) => ({
          session,
          role: error ? null : (data?.role ?? null),
          status: error ? null : (data?.status ?? null),
          recovery: prev.recovery,
          loading: false,
        }));
      }
    }

    supabase.auth.getSession().then(({ data }) => resolve(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, newSession) => {
      // Link de redefinição de senha: mantém a tela de "definir nova senha"
      // em vez de cair direto no app com uma sessão provisória de recuperação.
      if (event === 'PASSWORD_RECOVERY') {
        setState((prev) => ({ ...prev, session: newSession, recovery: true, loading: false }));
        return;
      }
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
