import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/auth';
import { supabase } from './lib/supabaseClient';
import { isAdmin } from './lib/permissions';
import { ToastProvider } from './components/Toast';
import { ReferenceDataProvider } from './lib/referenceData';
import { SettingsProvider } from './lib/settingsStore';
import { EventsProvider } from './lib/eventsStore';
import { FiltersProvider } from './lib/filters';
import { AppShell } from './components/AppShell';
import { Skeleton } from './components/States';
import Publico from './pages/Publico';
import Ano from './pages/Ano';
import Mes from './pages/Mes';
import Lista from './pages/Lista';
import Mais from './pages/Mais';
import Configuracoes from './pages/Configuracoes';
import Compartilhar from './pages/Compartilhar';

const Baixar = lazy(() => import('./pages/Baixar'));

function Login() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'enviando' | 'enviado' | 'erro'>('idle');

  async function enviarLink(e: React.FormEvent) {
    e.preventDefault();
    setStatus('enviando');
    const { error } = await supabase.auth.signInWithOtp({ email });
    setStatus(error ? 'erro' : 'enviado');
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-fundo px-4">
      <form onSubmit={enviarLink} className="w-full max-w-sm rounded-md border border-linha bg-white p-6">
        <h1 className="mb-1 text-2xl font-semibold text-noite">QTA</h1>
        <p className="mb-6 text-sm text-texto-suave">Entre com seu e-mail para acessar o calendário.</p>
        <label className="mb-1 block text-sm text-noite" htmlFor="email">
          E-mail
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded-sm border border-linha px-3 py-2 text-base text-noite outline-none focus:border-noite"
          placeholder="voce@exemplo.com"
        />
        <button
          type="submit"
          disabled={status === 'enviando'}
          className="min-h-[44px] w-full rounded-sm bg-sol px-4 py-2 font-semibold text-noite transition disabled:opacity-60"
        >
          {status === 'enviando' ? 'Enviando...' : 'Enviar link de acesso'}
        </button>
        {status === 'enviado' && (
          <p className="mt-3 text-sm text-texto-suave">Verifique seu e-mail e clique no link para entrar.</p>
        )}
        {status === 'erro' && <p className="mt-3 text-sm text-brasa">Não foi possível enviar o link. Tente novamente.</p>}
      </form>
    </div>
  );
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { role } = useAuth();
  if (!isAdmin(role)) return <Navigate to="/lista" replace />;
  return <>{children}</>;
}

function AuthenticatedApp() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-fundo">
        <Skeleton lines={6} />
      </div>
    );
  }

  if (!session) {
    return <Login />;
  }

  return (
    <ReferenceDataProvider>
      <SettingsProvider>
        <EventsProvider>
          <FiltersProvider>
            <AppShell>
              <Routes>
                <Route path="/" element={<Navigate to="/lista" replace />} />
                <Route path="/ano" element={<Ano />} />
                <Route path="/mes" element={<Mes />} />
                <Route path="/lista" element={<Lista />} />
                <Route path="/mais" element={<Mais />} />
                <Route
                  path="/baixar"
                  element={
                    <Suspense fallback={<Skeleton lines={4} />}>
                      <Baixar />
                    </Suspense>
                  }
                />
                <Route
                  path="/compartilhar"
                  element={
                    <RequireAdmin>
                      <Compartilhar />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="/configuracoes"
                  element={
                    <RequireAdmin>
                      <Configuracoes />
                    </RequireAdmin>
                  }
                />
                <Route path="*" element={<Navigate to="/lista" replace />} />
              </Routes>
            </AppShell>
          </FiltersProvider>
        </EventsProvider>
      </SettingsProvider>
    </ReferenceDataProvider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/c/:token" element={<Publico />} />
          <Route path="/*" element={<AuthenticatedApp />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
