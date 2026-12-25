import { type ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconClose } from './icons';
import { IconButton } from './Button';
import { MOTION } from '../lib/motion';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /**
   * O próprio chamador liga isto (em vez de chamar onClose direto) quando o
   * fechamento vem de um botão do rodapé (Cancelar, Salvar com sucesso...),
   * para reaproveitar a mesma animação de saída do X/Esc em vez de desmontar
   * na hora. onClose só é chamado de verdade depois dos 150ms da saída.
   */
  closing?: boolean;
  /** Faixa fina âmbar no topo do painel — usada no modal de evento, para destacar a ação de criar/editar. */
  accent?: boolean;
}

/**
 * Renderiza via portal direto em document.body: o app envolve cada rota numa
 * div animada (RouteTransition, ver App.tsx) cuja animação de entrada deixa
 * um transform residual (fill-mode "both") mesmo depois de terminar — e
 * qualquer transform != none vira containing block de position:fixed,
 * quebrando "fixed inset-0" se o modal nascer dentro dela. O portal evita
 * esse problema por completo, não importa o que exista entre ele e o body.
 */
export function Modal({ title, onClose, children, footer, closing: externalClosing, accent }: ModalProps) {
  const [shown, setShown] = useState(false);
  const [internalClosing, setInternalClosing] = useState(false);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);
  const [isMobileWidth, setIsMobileWidth] = useState(() => window.innerWidth < 640);
  const closing = Boolean(externalClosing) || internalClosing;

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Só desmonta de verdade (chama onClose) depois que a saída termina de
  // tocar — senão o painel some na hora e não dá tempo de ver a reversão.
  useEffect(() => {
    if (!closing) return;
    const timeout = window.setTimeout(onClose, MOTION.durationClose);
    return () => window.clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setInternalClosing(true);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // Trava a rolagem do fundo enquanto o modal está aberto.
  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, []);

  // A viewport visual (não a layout) encolhe quando o teclado virtual abre no
  // celular; usamos isso para o modal nunca ficar maior que o espaço livre
  // real, então o rodapé (Salvar) nunca fica atrás do teclado. Só no celular:
  // no desktop isso sobrescreveria (via style inline) o teto de sm:max-h-[85dvh]
  // pretendido, deixando o modal mais alto do que devia.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    function update() {
      setViewportHeight(vv!.height);
      setIsMobileWidth(window.innerWidth < 640);
    }
    update();
    vv.addEventListener('resize', update);
    window.addEventListener('resize', update);
    return () => {
      vv.removeEventListener('resize', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const maxHeightStyle =
    isMobileWidth && viewportHeight ? { maxHeight: `${Math.round(viewportHeight - 24)}px` } : undefined;
  const visible = shown && !closing;
  // Classes Tailwind precisam ser strings literais (o scanner não avalia
  // `duration-${MOTION.durationOpen}`) — os números abaixo espelham MOTION.
  const transitionClass = closing ? 'duration-150 ease-standard' : 'duration-200 ease-enter';

  return createPortal(
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-noite/50 p-3 transition-opacity sm:p-4 ${transitionClass} ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={maxHeightStyle}
        className={`flex max-h-[calc(100dvh-24px)] w-full max-w-lg flex-col rounded-md bg-white shadow-sm transition-all sm:max-h-[85dvh] ${transitionClass} ${
          visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-3 scale-[0.98] opacity-0'
        }`}
      >
        {accent && <div className="h-1 shrink-0 rounded-t-md bg-sol" aria-hidden="true" />}
        <div className="flex shrink-0 items-center justify-between border-b border-linha px-5 py-4">
          <h2 className="text-lg font-semibold text-noite">{title}</h2>
          <IconButton onClick={() => setInternalClosing(true)} aria-label="Fechar">
            <IconClose />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="shrink-0 border-t border-linha px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">{footer}</div>
        )}
      </div>
    </div>,
    document.body,
  );
}
