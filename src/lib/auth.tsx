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
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadRole() {
      if (!session) {
        setRole(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      const { data, error } = await supabase
        .from('members')
        .select('role')
        .eq('user_id', session.user.id)
        .maybeSingle();
      if (!cancelled) {
        setRole(error ? null : (data?.role ?? null));
        setLoading(false);
      }
    }
    loadRole();
    return () => {
      cancelled = true;
    };
  }, [session]);

  return <AuthContext.Provider value={{ session, role, loading }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
