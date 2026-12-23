import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type ToastKind = 'success' | 'error';
interface ToastItemData {
  id: number;
  message: string;
  kind: ToastKind;
}

interface ToastContextValue {
  show: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue>({ show: () => {} });

export function useToast() {
  return useContext(ToastContext).show;
}

function ToastItem({ item, onDone }: { item: ToastItemData; onDone: (id: number) => void }) {
  const [shown, setShown] = useState(false);
  // `shown` sozinho não diferencia "antes de montar" de "depois de sair" (os
  // dois são false) — precisa de uma flag própria pra saber qual duração usar.
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    const hide = window.setTimeout(() => {
      setShown(false);
      setExiting(true);
    }, 2700);
    const remove = window.setTimeout(() => onDone(item.id), 2850);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(hide);
      window.clearTimeout(remove);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  return (
    <div
      role="status"
      className={`pointer-events-auto max-w-sm rounded-sm px-4 py-2 text-sm font-medium text-fundo shadow-sm transition-all ${
        exiting ? 'duration-150 ease-standard' : 'duration-200 ease-enter'
      } ${item.kind === 'error' ? 'bg-brasa' : 'bg-noite'} ${shown ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
    >
      {item.message}
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItemData[]>([]);
  const counter = useRef(0);

  const show = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = ++counter.current;
    setItems((prev) => [...prev, { id, message, kind }]);
  }, []);

  const remove = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
        {items.map((t) => (
          <ToastItem key={t.id} item={t} onDone={remove} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
