import { useState } from 'react';
import { useReferenceData } from '../../lib/referenceData';
import { createCategory, updateCategory, deleteCategory } from '../../lib/api/categories';
import { useToast } from '../../components/Toast';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Button } from '../../components/Button';
import { CategoryChip } from '../../components/CategoryChip';
import { IconTrash } from '../../components/icons';

export function CategoriesSection() {
  const { categories, reload } = useReferenceData();
  const toast = useToast();
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#52605E');
  const [toDelete, setToDelete] = useState<string | null>(null);

  async function handleCreate() {
    const name = newName.trim();
    if (!name) return;
    try {
      await createCategory(name, newColor, categories.length + 1);
      await reload();
      setNewName('');
      toast('Categoria criada.');
    } catch {
      toast('Não foi possível criar a categoria.', 'error');
    }
  }

  async function handleRename(id: string, name: string) {
    try {
      await updateCategory(id, { name });
      await reload();
      toast('Categoria atualizada.');
    } catch {
      toast('Não foi possível renomear.', 'error');
    }
  }

  async function handleColor(id: string, color: string) {
    try {
      await updateCategory(id, { color });
      await reload();
      toast('Cor atualizada.');
    } catch {
      toast('Não foi possível alterar a cor.', 'error');
    }
  }

  async function handleDelete() {
    if (!toDelete) return;
    try {
      await deleteCategory(toDelete);
      await reload();
      toast('Categoria excluída. Eventos que a usavam ficaram sem categoria.');
    } catch {
      toast('Não foi possível excluir a categoria.', 'error');
    } finally {
      setToDelete(null);
    }
  }

  return (
    <div className="px-4 py-4">
      <p className="mb-3 text-xs text-texto-suave">A cor escolhida aqui é usada como fundo suave nos chips e faixas do calendário.</p>
      <ul className="divide-y divide-linha rounded-md border border-linha bg-white">
        {categories.map((c) => (
          <li key={c.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
            <input
              type="color"
              value={c.color}
              onChange={(e) => handleColor(c.id, e.target.value)}
              className="h-9 w-9 shrink-0 rounded-sm border border-linha"
              aria-label={`Cor de ${c.name}`}
            />
            <input
              defaultValue={c.name}
              aria-label={`Nome da categoria ${c.name}`}
              onBlur={(e) => {
                if (e.target.value.trim() && e.target.value !== c.name) handleRename(c.id, e.target.value.trim());
              }}
              className="h-10 min-w-0 flex-1 rounded-sm border border-campo-borda bg-campo px-3 text-sm text-noite outline-none focus:border-azul"
            />
            <div className="shrink-0">
              <CategoryChip name={c.name} color={c.color} />
            </div>
            <button
              type="button"
              onClick={() => setToDelete(c.id)}
              aria-label={`Excluir ${c.name}`}
              className="flex h-10 w-10 shrink-0 items-center justify-center text-texto-suave transition-colors duration-200 ease-standard hover:text-brasa focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul"
            >
              <IconTrash width={18} height={18} />
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center gap-2">
        <input
          type="color"
          value={newColor}
          onChange={(e) => setNewColor(e.target.value)}
          className="h-10 w-10 shrink-0 rounded-sm border border-linha"
          aria-label="Cor da nova categoria"
        />
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Nova categoria"
          aria-label="Nome da nova categoria"
          className="h-10 min-w-0 max-w-xs flex-1 rounded-sm border border-campo-borda bg-campo px-3 text-sm text-noite outline-none focus:border-azul"
        />
        <Button variant="secondary" onClick={handleCreate}>
          Adicionar
        </Button>
      </div>

      {toDelete && (
        <ConfirmDialog
          title="Excluir categoria"
          message="Eventos que usam essa categoria ficarão sem categoria. Quer continuar?"
          confirmLabel="Excluir"
          danger
          onConfirm={handleDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
