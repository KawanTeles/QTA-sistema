import { useState } from 'react';
import { useReferenceData } from '../../lib/referenceData';
import { createResponsible, renameResponsible, deleteResponsible } from '../../lib/api/responsibles';
import { useToast } from '../../components/Toast';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Button } from '../../components/Button';
import { IconTrash } from '../../components/icons';

export function ResponsiblesSection() {
  const { responsibles, reload } = useReferenceData();
  const toast = useToast();
  const [newName, setNewName] = useState('');
  const [toDelete, setToDelete] = useState<string | null>(null);

  async function handleCreate() {
    const name = newName.trim();
    if (!name) return;
    try {
      await createResponsible(name);
      await reload();
      setNewName('');
      toast('Responsável adicionado.');
    } catch {
      toast('Não foi possível adicionar.', 'error');
    }
  }

  async function handleRename(id: string, name: string) {
    try {
      await renameResponsible(id, name);
      await reload();
    } catch {
      toast('Não foi possível renomear.', 'error');
    }
  }

  async function handleDelete() {
    if (!toDelete) return;
    try {
      await deleteResponsible(toDelete);
      await reload();
      toast('Responsável excluído.');
    } catch {
      toast('Não foi possível excluir.', 'error');
    } finally {
      setToDelete(null);
    }
  }

  return (
    <div className="px-4 py-4">
      <p className="mb-3 text-xs text-texto-suave">Pessoas que podem ser marcadas como responsáveis por um evento.</p>
      <ul className="divide-y divide-linha rounded-md border border-linha bg-white">
        {responsibles.map((r) => (
          <li key={r.id} className="flex items-center gap-3 px-4 py-3">
            <input
              defaultValue={r.name}
              aria-label={`Nome do responsável ${r.name}`}
              onBlur={(e) => {
                if (e.target.value.trim() && e.target.value !== r.name) handleRename(r.id, e.target.value.trim());
              }}
              className="h-10 min-w-0 flex-1 rounded-sm border border-campo-borda bg-campo px-3 text-sm text-noite outline-none focus:border-azul"
            />
            <button
              type="button"
              onClick={() => setToDelete(r.id)}
              aria-label={`Excluir ${r.name}`}
              className="flex h-10 w-10 items-center justify-center text-texto-suave hover:text-brasa"
            >
              <IconTrash width={18} height={18} />
            </button>
          </li>
        ))}
        {responsibles.length === 0 && <li className="px-4 py-6 text-sm text-texto-suave">Nenhum responsável cadastrado.</li>}
      </ul>

      <div className="mt-4 flex items-center gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Novo responsável"
          aria-label="Nome do novo responsável"
          className="h-10 min-w-0 max-w-xs flex-1 rounded-sm border border-campo-borda bg-campo px-3 text-sm text-noite outline-none focus:border-azul"
        />
        <Button variant="secondary" onClick={handleCreate}>
          Adicionar
        </Button>
      </div>

      {toDelete && (
        <ConfirmDialog
          title="Excluir responsável"
          message="Esse responsável será removido dos eventos em que está marcado. Quer continuar?"
          confirmLabel="Excluir"
          danger
          onConfirm={handleDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
