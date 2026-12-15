import { Modal } from './Modal';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ title, message, confirmLabel = 'Confirmar', danger, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      footer={
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-sm border border-linha px-4 text-sm font-medium text-noite"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] rounded-sm px-4 text-sm font-semibold text-fundo ${danger ? 'bg-brasa' : 'bg-noite'}`}
          >
            {confirmLabel}
          </button>
        </div>
      }
    >
      <p className="text-sm text-texto-suave">{message}</p>
    </Modal>
  );
}
