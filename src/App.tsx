import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './lib/auth';
import { ToastProvider } from './components/Toast';
import { ReferenceDataProvider } from './lib/referenceData';
import { SettingsProvider } from './lib/settingsStore';
import { EventsProvider } from './lib/eventsStore';
import { FiltersProvider } from './lib/filters';
import { TourProvider } from './lib/tour';
import { AppShell } from './components/AppShell';
import { Skeleton } from './components/States';
import Login from './pages/auth/Login';
import NewPassword from './pages/auth/NewPassword';
import { AccessStatus } from './pages/auth/AccessStatus';
import Publico from './pages/Publico';
import Ano from './pages/Ano';
import Mes from './pages/Mes';
import Lista from './pages/Lista';
import Mais from './pages/Mais';
import Ajuda from './pages/Ajuda';
import Configuracoes from './pages/Configuracoes';
import Compartilhar from './pages/Compartilhar';

const Baixar = lazy(() => import('./pages/Baixar'));

function RouteTransition({ children }: { children: ReactNode }) {
  const location = useLocation();
  return (
    <div key={location.pathname} className="animate-fade-in-up">
      {children}
    </div>
  );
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
    return <NewPassword />;
  }

  if (!session) {
    return <Login />;
  }

  if (status !== 'aprovado') {
    return <AccessStatus status={status} />;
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
                  <Route path="/compartilhar" element={<Compartilhar />} />
                  <Route path="/configuracoes" element={<Configuracoes />} />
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
