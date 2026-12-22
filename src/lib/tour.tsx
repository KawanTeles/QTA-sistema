import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from './auth';
import { Tour } from '../components/Tour';
import { TOUR_STEPS } from './tourSteps';

const STORAGE_KEY = 'qta_tour_seen_v1';

const TourContext = createContext<() => void>(() => {});

export function useTourOpen() {
  return useContext(TourContext);
}

export function TourProvider({ children }: { children: ReactNode }) {
  const { role, status } = useAuth();
  const [visible, setVisible] = useState(false);
  const autoShown = useRef(false);

  useEffect(() => {
    if (autoShown.current || !role || status !== 'aprovado') return;
    autoShown.current = true;
    if (!localStorage.getItem(STORAGE_KEY)) setVisible(true);
  }, [role, status]);

  function close() {
    setVisible(false);
    localStorage.setItem(STORAGE_KEY, '1');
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
