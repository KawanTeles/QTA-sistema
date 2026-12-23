import { useState } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ title, message, confirmLabel = 'Confirmar', danger, onConfirm, onCancel }: ConfirmDialogProps) {
  const [closing, setClosing] = useState(false);

  return (
    <Modal
      title={title}
      onClose={onCancel}
      closing={closing}
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setClosing(true)}>
            Cancelar
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="text-sm text-texto-suave">{message}</p>
    </Modal>
  );
}
