import { lazy, Suspense, useState, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './lib/auth';
import { supabase } from './lib/supabaseClient';
import { isAdmin } from './lib/permissions';
import { ToastProvider, useToast } from './components/Toast';
import { ReferenceDataProvider } from './lib/referenceData';
import { SettingsProvider } from './lib/settingsStore';
import { EventsProvider } from './lib/eventsStore';
import { FiltersProvider } from './lib/filters';
import { TourProvider } from './lib/tour';
import { AppShell } from './components/AppShell';
import { Skeleton } from './components/States';
import Publico from './pages/Publico';
import Ano from './pages/Ano';
import Mes from './pages/Mes';
import Lista from './pages/Lista';
import Mais from './pages/Mais';
import Ajuda from './pages/Ajuda';
import Configuracoes from './pages/Configuracoes';
import Compartilhar from './pages/Compartilhar';

const Baixar = lazy(() => import('./pages/Baixar'));

function Login() {
  const [modo, setModo] = useState<'entrar' | 'criar' | 'recuperar'>('entrar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [status, setStatus] = useState<'idle' | 'enviando'>('idle');
  const [erro, setErro] = useState<string | null>(null);
  const [cadastroOk, setCadastroOk] = useState(false);
  const [recuperarOk, setRecuperarOk] = useState(false);

  function trocarModo(novo: 'entrar' | 'criar') {
    setModo(novo);
    setErro(null);
    setCadastroOk(false);
    setRecuperarOk(false);
    setSenha('');
    setConfirmarSenha('');
  }

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setStatus('enviando');
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    setStatus('idle');
    if (error) setErro('E-mail ou senha incorretos.');
  }

  async function recuperarSenha(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setStatus('enviando');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    setStatus('idle');
    if (error) {
      setErro('Não foi possível enviar o e-mail. Confira o endereço e tente de novo.');
      return;
    }
    setRecuperarOk(true);
  }

  async function criarConta(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (senha !== confirmarSenha) {
      setErro('As senhas não conferem.');
      return;
    }
    setStatus('enviando');
    const { error } = await supabase.auth.signUp({ email, password: senha });
    setStatus('idle');
    if (error) {
      setErro(
        error.message.toLowerCase().includes('already')
          ? 'Já existe uma conta com esse e-mail.'
          : 'Não foi possível criar a conta. Tente novamente.',
      );
      return;
    }
    setCadastroOk(true);
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-fundo px-4">
      <div className="w-full max-w-sm rounded-md border border-linha bg-white p-6">
        <h1 className="mb-1 text-2xl font-semibold text-noite">QTA</h1>
        <p className="mb-6 text-sm text-texto-suave">
          {modo === 'entrar' && 'Entre com seu e-mail e senha.'}
          {modo === 'criar' && 'Crie sua conta para solicitar acesso.'}
          {modo === 'recuperar' && 'Informe seu e-mail para redefinir a senha.'}
        </p>

        {modo !== 'recuperar' && (
          <div className="mb-5 flex gap-1 rounded-sm bg-fundo p-1">
            <button
              type="button"
              onClick={() => trocarModo('entrar')}
              className={`flex-1 rounded-sm py-2 text-sm font-medium transition ${
                modo === 'entrar' ? 'bg-white text-noite shadow-sm' : 'text-texto-suave'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => trocarModo('criar')}
              className={`flex-1 rounded-sm py-2 text-sm font-medium transition ${
                modo === 'criar' ? 'bg-white text-noite shadow-sm' : 'text-texto-suave'
              }`}
            >
              Criar conta
            </button>
          </div>
        )}

        {modo === 'criar' && cadastroOk ? (
          <p className="text-sm text-texto-suave">
            Conta criada. Assim que um administrador aprovar seu acesso e definir seu papel, você poderá entrar
            normalmente.
          </p>
        ) : modo === 'recuperar' && recuperarOk ? (
          <div>
            <p className="text-sm text-texto-suave">
              Se houver uma conta com esse e-mail, enviamos um link para redefinir a senha. Verifique sua caixa de
              entrada.
            </p>
            <button
              type="button"
              onClick={() => trocarModo('entrar')}
              className="mt-4 text-sm font-medium text-noite underline"
            >
              Voltar para o login
            </button>
          </div>
        ) : (
          <form onSubmit={modo === 'entrar' ? entrar : modo === 'criar' ? criarConta : recuperarSenha}>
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
            {modo !== 'recuperar' && (
              <>
                <label className="mb-1 block text-sm text-noite" htmlFor="senha">
                  Senha
                </label>
                <input
                  id="senha"
                  type="password"
                  required
                  minLength={6}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="mb-4 w-full rounded-sm border border-linha px-3 py-2 text-base text-noite outline-none focus:border-noite"
                  placeholder="••••••••"
                />
              </>
            )}
            {modo === 'criar' && (
              <>
                <label className="mb-1 block text-sm text-noite" htmlFor="confirmar-senha">
                  Confirmar senha
                </label>
                <input
                  id="confirmar-senha"
                  type="password"
                  required
                  minLength={6}
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  className="mb-4 w-full rounded-sm border border-linha px-3 py-2 text-base text-noite outline-none focus:border-noite"
                  placeholder="••••••••"
                />
              </>
            )}
            <button
              type="submit"
              disabled={status === 'enviando'}
              className="min-h-[44px] w-full rounded-sm bg-sol px-4 py-2 font-semibold text-noite transition disabled:opacity-60"
            >
              {status === 'enviando'
                ? 'Enviando...'
                : modo === 'entrar'
                  ? 'Entrar'
                  : modo === 'criar'
                    ? 'Criar conta'
                    : 'Enviar link de redefinição'}
            </button>
            {erro && <p className="mt-3 text-sm text-brasa">{erro}</p>}
            {modo === 'entrar' && (
              <button
                type="button"
                onClick={() => {
                  setModo('recuperar');
                  setErro(null);
                }}
                className="mt-4 text-sm text-texto-suave underline"
              >
                Esqueci minha senha
              </button>
            )}
            {modo === 'recuperar' && (
              <button
                type="button"
                onClick={() => trocarModo('entrar')}
                className="mt-4 text-sm text-texto-suave underline"
              >
                Voltar para o login
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

function DefinirNovaSenha() {
  const toast = useToast();
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (senha !== confirmarSenha) {
      setErro('As senhas não conferem.');
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) {
      setSaving(false);
      setErro('Não foi possível definir a senha. Peça um novo link de redefinição.');
      return;
    }
    toast('Senha definida. Entrando...');
    window.location.href = '/';
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-fundo px-4">
      <div className="w-full max-w-sm rounded-md border border-linha bg-white p-6">
        <h1 className="mb-1 text-2xl font-semibold text-noite">QTA</h1>
        <p className="mb-6 text-sm text-texto-suave">Defina sua nova senha.</p>
        <form onSubmit={handleSubmit}>
          <label className="mb-1 block text-sm text-noite" htmlFor="nova-senha">
            Nova senha
          </label>
          <input
            id="nova-senha"
            type="password"
            required
            minLength={6}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className="mb-4 w-full rounded-sm border border-linha px-3 py-2 text-base text-noite outline-none focus:border-noite"
            placeholder="••••••••"
          />
          <label className="mb-1 block text-sm text-noite" htmlFor="confirmar-nova-senha">
            Confirmar nova senha
          </label>
          <input
            id="confirmar-nova-senha"
            type="password"
            required
            minLength={6}
            value={confirmarSenha}
            onChange={(e) => setConfirmarSenha(e.target.value)}
            className="mb-4 w-full rounded-sm border border-linha px-3 py-2 text-base text-noite outline-none focus:border-noite"
            placeholder="••••••••"
          />
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] w-full rounded-sm bg-sol px-4 py-2 font-semibold text-noite transition disabled:opacity-60"
          >
            {saving ? 'Salvando...' : 'Salvar nova senha'}
          </button>
          {erro && <p className="mt-3 text-sm text-brasa">{erro}</p>}
        </form>
      </div>
    </div>
  );
}

function AguardandoAprovacao() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-fundo px-4">
      <div className="w-full max-w-sm rounded-md border border-linha bg-white p-6 text-center">
        <h1 className="mb-1 text-2xl font-semibold text-noite">QTA</h1>
        <p className="mb-6 text-sm text-texto-suave">
          Sua conta foi criada e está aguardando aprovação de um administrador. Assim que seu acesso for aprovado e
          seu papel definido, você poderá usar o calendário.
        </p>
        <button
          type="button"
          onClick={() => supabase.auth.signOut()}
          className="min-h-[44px] w-full rounded-sm border border-linha px-4 py-2 font-semibold text-noite transition"
        >
          Sair
        </button>
      </div>
    </div>
  );
}

function RouteTransition({ children }: { children: ReactNode }) {
  const location = useLocation();
  return (
    <div key={location.pathname} className="animate-fade-in-up">
      {children}
    </div>
  );
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { role } = useAuth();
  if (!isAdmin(role)) return <Navigate to="/lista" replace />;
  return <>{children}</>;
}

function AuthenticatedApp() {
  const { session, status, recovery, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-fundo">
        <Skeleton lines={6} />
      </div>
    );
  }

  if (recovery) {
    return <DefinirNovaSenha />;
  }

  if (!session) {
    return <Login />;
  }

  if (status !== 'aprovado') {
    return <AguardandoAprovacao />;
  }

  return (
    <ReferenceDataProvider>
      <SettingsProvider>
        <EventsProvider>
          <FiltersProvider>
            <TourProvider>
              <AppShell>
                <RouteTransition>
                <Routes>
                  <Route path="/" element={<Navigate to="/lista" replace />} />
                  <Route path="/ano" element={<Ano />} />
                  <Route path="/mes" element={<Mes />} />
                  <Route path="/lista" element={<Lista />} />
                  <Route path="/mais" element={<Mais />} />
                  <Route path="/ajuda" element={<Ajuda />} />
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
                </RouteTransition>
              </AppShell>
            </TourProvider>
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
