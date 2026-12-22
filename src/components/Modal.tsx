import { type ReactNode, useEffect, useState } from 'react';
import { IconClose } from './icons';
import { IconButton } from './Button';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({ title, onClose, children, footer }: ModalProps) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-noite/40 p-4 transition-opacity duration-150 ease-standard ${
        shown ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex max-h-[85dvh] w-full max-w-lg flex-col rounded-md bg-white shadow-sm transition-all duration-150 ease-standard ${
          shown ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-linha px-5 py-4">
          <h2 className="text-lg font-semibold text-noite">{title}</h2>
          <IconButton onClick={onClose} aria-label="Fechar">
            <IconClose />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="shrink-0 border-t border-linha px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}
