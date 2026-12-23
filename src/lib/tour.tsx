import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from './auth';
import { Tour } from '../components/Tour';
import { TOUR_STEPS } from './tourSteps';

// Por usuário — num aparelho/navegador compartilhado, a conta B (nova)
// precisa ver o próprio tour mesmo que a conta A já tenha visto o dela antes.
const STORAGE_KEY_PREFIX = 'qta_tour_seen_v1:';

const TourContext = createContext<() => void>(() => {});

export function useTourOpen() {
  return useContext(TourContext);
}

export function TourProvider({ children }: { children: ReactNode }) {
  const { session, role, status } = useAuth();
  const [visible, setVisible] = useState(false);
  const autoShown = useRef(false);
  const userId = session?.user.id;

  useEffect(() => {
    if (autoShown.current || !role || status !== 'aprovado' || !userId) return;
    autoShown.current = true;
    if (!localStorage.getItem(STORAGE_KEY_PREFIX + userId)) setVisible(true);
  }, [role, status, userId]);

  function close() {
    setVisible(false);
    if (userId) localStorage.setItem(STORAGE_KEY_PREFIX + userId, '1');
  }

  function open() {
    setVisible(true);
  }

  const steps = role ? TOUR_STEPS[role] : [];

  return (
    <TourContext.Provider value={open}>
      {children}
      {visible && steps.length > 0 && <Tour steps={steps} onClose={close} />}
    </TourContext.Provider>
  );
}
