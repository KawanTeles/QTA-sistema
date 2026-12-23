import { useState } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import type { TourStep } from '../lib/tourSteps';

export function Tour({ steps, onClose }: { steps: TourStep[]; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [closing, setClosing] = useState(false);
  const step = steps[i];
  const isLast = i === steps.length - 1;

  if (!step) return null;

  function requestClose() {
    setClosing(true);
  }

  return (
    <Modal
      title={step.title}
      onClose={onClose}
      closing={closing}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <div className="flex gap-1" aria-hidden="true">
            {steps.map((_, idx) => (
              <span key={idx} className={`h-1.5 w-1.5 rounded-full ${idx === i ? 'bg-noite' : 'bg-linha'}`} />
            ))}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={requestClose}>
              Pular
            </Button>
            <Button variant="primary" onClick={() => (isLast ? requestClose() : setI((v) => v + 1))}>
              {isLast ? 'Concluir' : 'Próximo'}
            </Button>
          </div>
        </div>
      }
    >
      <p className="text-sm text-texto-suave">{step.description}</p>
    </Modal>
  );
}
