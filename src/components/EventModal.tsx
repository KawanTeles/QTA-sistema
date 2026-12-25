import { useState } from 'react';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';
import { Button } from './Button';
import { CategoryChip } from './CategoryChip';
import { useReferenceData } from '../lib/referenceData';
import { useToast } from './Toast';
import { createEvent, updateEvent, deleteEvent, type EventWithRelations } from '../lib/api/events';
import { createResponsible } from '../lib/api/responsibles';
import { useAuth } from '../lib/auth';
import { canEdit } from '../lib/permissions';
import { IconTrash, IconCopy, IconChevronRight, IconPlus } from './icons';

const HOLIDAY_CATEGORY_NAME = 'Feriado/data comemorativa';

interface EventModalProps {
  event?: EventWithRelations;
  initialDate?: string;
  onClose: () => void;
  onSaved: () => void;
}

export function EventModal({ event, initialDate, onClose, onSaved }: EventModalProps) {
  const { categories, responsibles, reload } = useReferenceData();
  const toast = useToast();
  const { role } = useAuth();
  const readOnly = !canEdit(role);

  const [isNew, setIsNew] = useState(!event);
  const [title, setTitle] = useState(event?.title ?? '');
  const [startDate, setStartDate] = useState(event?.start_date ?? initialDate ?? '');
  const [endDate, setEndDate] = useState(event?.end_date ?? initialDate ?? '');
  const [startTime, setStartTime] = useState(event?.start_time ?? '');
  const [location, setLocation] = useState(event?.location ?? '');
  const [categoryId, setCategoryId] = useState<string | null>(event?.category_id ?? null);
  const [responsibleIds, setResponsibleIds] = useState<string[]>(event?.responsible_ids ?? []);
  const [notes, setNotes] = useState(event?.notes ?? '');
  const [newResponsibleName, setNewResponsibleName] = useState('');
  const [addingResponsible, setAddingResponsible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(Boolean(event?.start_time || event?.location || event?.notes));
  const [closing, setClosing] = useState(false);

  // Fechamento "comum" (Cancelar/X/Esc/Fechar/salvar com sucesso) toca a
  // animação de saída do Modal antes de desmontar de verdade. Excluir já tem
  // seu próprio diálogo de confirmação e fecha na hora após o toast.
  function requestClose() {
    setClosing(true);
  }

  function toggleResponsible(id: string) {
    setResponsibleIds((prev) => (prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]));
  }

  async function handleAddResponsible() {
    const name = newResponsibleName.trim();
    if (!name) return;
    const created = await createResponsible(name);
    await reload();
    setResponsibleIds((prev) => [...prev, created.id]);
    setNewResponsibleName('');
    setAddingResponsible(false);
  }

  function buildInput() {
    const holidayCat = categories.find((c) => c.name === HOLIDAY_CATEGORY_NAME);
    const type = categoryId && holidayCat && categoryId === holidayCat.id ? ('feriado' as const) : ('atividade' as const);
    return {
      title: title.trim(),
      start_date: startDate,
      end_date: endDate || startDate,
      start_time: startTime || null,
      location: location.trim() || null,
      category_id: categoryId,
      notes: notes.trim() || null,
      type,
      responsible_ids: responsibleIds,
    };
  }

  async function handleSave() {
    setError(null);
    if (!title.trim()) {
      setError('Dê um título ao evento.');
      return;
    }
    if (!startDate) {
      setError('Escolha a data de início.');
      return;
    }
    if (endDate && endDate < startDate) {
      setError('A data de fim não pode ser antes da data de início.');
      return;
    }
    setSaving(true);
    try {
      const input = buildInput();
      if (event && !isNew) {
        await updateEvent(event.id, input);
        toast('Evento atualizado.');
      } else {
        await createEvent(input);
        toast('Evento criado.');
      }
      onSaved();
      requestClose();
    } catch {
      toast('Não foi possível salvar o evento.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!event) return;
    setSaving(true);
    try {
      await deleteEvent(event.id);
      toast('Evento excluído.');
      onSaved();
      onClose();
    } catch {
      toast('Não foi possível excluir o evento.', 'error');
    } finally {
      setSaving(false);
    }
  }

  function handleDuplicate() {
    setIsNew(true);
  }

  if (confirmDelete) {
    return (
      <ConfirmDialog
        title="Excluir evento"
        message={`Tem certeza que quer excluir "${event?.title}"? Essa ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    );
  }

  const isEditing = Boolean(event) && !isNew;
  const fieldClass =
    'h-11 w-full rounded-sm border border-campo-borda bg-campo px-3 text-base text-noite outline-none focus:border-azul disabled:bg-fundo disabled:text-texto-suave';

  return (
    <Modal
      title={readOnly ? 'Detalhes do evento' : isEditing ? 'Editar evento' : 'Novo evento'}
      onClose={onClose}
      closing={closing}
      accent={!readOnly}
      footer={
        readOnly ? (
          <div className="flex justify-end">
            <Button variant="secondary" onClick={requestClose}>
              Fechar
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {isEditing && (
                <>
                  <Button variant="secondary" onClick={handleDuplicate}>
                    <IconCopy width={16} height={16} />
                    Duplicar
                  </Button>
                  <Button variant="secondary" className="text-brasa" onClick={() => setConfirmDelete(true)}>
                    <IconTrash width={16} height={16} />
                    Excluir
                  </Button>
                </>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={requestClose}>
                Cancelar
              </Button>
              <Button variant="primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Salvando...' : 'Salvar'}
              </Button>
            </div>
          </div>
        )
      }
    >
      <div className="space-y-4">
        {error && <p className="text-sm text-brasa">{error}</p>}

        <div>
          <label className="mb-1 block text-sm font-medium text-noite" htmlFor="ev-title">
            Título
          </label>
          <input
            id="ev-title"
            value={title}
            disabled={readOnly}
            onChange={(e) => setTitle(e.target.value)}
            className={fieldClass}
            placeholder="Nome do evento"
          />
        </div>

        <div>
          <p className="mb-1.5 text-sm font-medium text-noite">Categoria</p>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => {
              const active = categoryId === c.id;
              return (
                <CategoryChip
                  key={c.id}
                  name={c.name}
                  color={c.color}
                  active={active}
                  disabled={readOnly}
                  selectedStyle="solid"
                  onClick={() => setCategoryId(active ? null : c.id)}
                />
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 xs:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-noite" htmlFor="ev-start">
              Início
            </label>
            <input
              id="ev-start"
              type="date"
              value={startDate}
              disabled={readOnly}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (!endDate || endDate < e.target.value) setEndDate(e.target.value);
              }}
              className={fieldClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-noite" htmlFor="ev-end">
              Fim
            </label>
            <input
              id="ev-end"
              type="date"
              value={endDate}
              min={startDate || undefined}
              disabled={readOnly}
              onChange={(e) => setEndDate(e.target.value)}
              className={fieldClass}
            />
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-medium text-noite">
            Responsável <span className="font-normal text-texto-suave">(opcional)</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {!readOnly && (
              <button
                type="button"
                onClick={() => setResponsibleIds([])}
                className={`min-h-[44px] rounded-sm border px-3 text-xs font-medium transition-colors duration-200 ease-standard ${
                  responsibleIds.length === 0 ? 'border-noite text-noite' : 'border-linha text-texto-suave'
                }`}
              >
                Sem responsável
              </button>
            )}
            {responsibles.map((r) => {
              const active = responsibleIds.includes(r.id);
              if (readOnly && !active) return null;
              return (
                <button
                  key={r.id}
                  type="button"
                  disabled={readOnly}
                  onClick={() => toggleResponsible(r.id)}
                  className={`min-h-[44px] rounded-sm border px-3 text-xs font-medium transition-colors duration-200 ease-standard disabled:opacity-60 ${
                    active ? 'border-noite text-noite' : 'border-linha text-texto-suave'
                  }`}
                >
                  {r.name}
                </button>
              );
            })}
            {readOnly && responsibleIds.length === 0 && <span className="text-sm text-texto-suave">Nenhum responsável.</span>}
            {!readOnly && !addingResponsible && (
              <button
                type="button"
                onClick={() => setAddingResponsible(true)}
                className="flex min-h-[44px] items-center gap-1 rounded-sm border border-dashed border-azul px-3 text-xs font-semibold text-azul transition-colors duration-200 ease-standard hover:bg-azul/5"
              >
                <IconPlus width={14} height={14} />
                Adicionar
              </button>
            )}
          </div>
          {!readOnly && addingResponsible && (
            <div className="mt-2 flex gap-2">
              <input
                autoFocus
                value={newResponsibleName}
                onChange={(e) => setNewResponsibleName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddResponsible();
                  }
                }}
                placeholder="Nome do responsável"
                aria-label="Nome do novo responsável"
                className="h-11 flex-1 rounded-sm border border-campo-borda bg-campo px-3 text-sm text-noite outline-none focus:border-azul"
              />
              <Button variant="primary" onClick={handleAddResponsible}>
                OK
              </Button>
            </div>
          )}
        </div>

        <div className="border-t border-linha pt-3">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className="flex items-center gap-1 text-sm font-medium text-noite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul"
          >
            <IconChevronRight width={16} height={16} className={`transition-transform duration-200 ease-standard ${moreOpen ? 'rotate-90' : ''}`} />
            Mais detalhes
          </button>

          {moreOpen && (
            <div className="mt-3 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-noite" htmlFor="ev-time">
                    Horário (opcional)
                  </label>
                  <input
                    id="ev-time"
                    type="time"
                    value={startTime}
                    disabled={readOnly}
                    onChange={(e) => setStartTime(e.target.value)}
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-noite" htmlFor="ev-location">
                    Local (opcional)
                  </label>
                  <input id="ev-location" value={location} disabled={readOnly} onChange={(e) => setLocation(e.target.value)} className={fieldClass} />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-noite" htmlFor="ev-notes">
                  Observações (opcional)
                </label>
                <textarea
                  id="ev-notes"
                  value={notes}
                  disabled={readOnly}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="w-full rounded-sm border border-campo-borda bg-campo px-3 py-2 text-base text-noite outline-none focus:border-azul disabled:bg-fundo disabled:text-texto-suave"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
