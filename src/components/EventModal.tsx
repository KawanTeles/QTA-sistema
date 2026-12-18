import { useState } from 'react';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';
import { useReferenceData } from '../lib/referenceData';
import { useToast } from './Toast';
import { createEvent, updateEvent, deleteEvent, type EventWithRelations } from '../lib/api/events';
import { createResponsible } from '../lib/api/responsibles';
import { useAuth } from '../lib/auth';
import { canEdit } from '../lib/permissions';
import { IconTrash, IconCopy } from './icons';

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
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      onClose();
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
    'h-11 w-full rounded-sm border border-linha px-3 text-base text-noite outline-none focus:border-noite disabled:bg-fundo disabled:text-texto-suave';

  return (
    <Modal
      title={readOnly ? 'Detalhes do evento' : isEditing ? 'Editar evento' : 'Novo evento'}
      onClose={onClose}
      footer={
        readOnly ? (
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className="min-h-[44px] rounded-sm border border-linha px-4 text-sm font-medium text-noite">
              Fechar
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {isEditing && (
                <>
                  <button
                    type="button"
                    onClick={handleDuplicate}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-sm border border-linha px-3 text-sm text-noite"
                  >
                    <IconCopy width={16} height={16} />
                    Duplicar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-sm border border-linha px-3 text-sm text-brasa"
                  >
                    <IconTrash width={16} height={16} />
                    Excluir
                  </button>
                </>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="min-h-[44px] rounded-sm border border-linha px-4 text-sm font-medium text-noite">
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="min-h-[44px] rounded-sm bg-sol px-4 text-sm font-semibold text-noite disabled:opacity-60"
              >
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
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

        <div className="grid grid-cols-2 gap-3">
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

        <div className="grid grid-cols-2 gap-3">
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
          <p className="mb-1.5 text-sm font-medium text-noite">Categoria</p>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => {
              const active = categoryId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={readOnly}
                  onClick={() => setCategoryId(active ? null : c.id)}
                  className={`flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-medium disabled:opacity-60 ${
                    active ? 'border-noite text-noite' : 'border-linha text-texto-suave'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-medium text-noite">Responsáveis</p>
          <div className="flex flex-wrap gap-2">
            {responsibles.map((r) => {
              const active = responsibleIds.includes(r.id);
              if (readOnly && !active) return null;
              return (
                <button
                  key={r.id}
                  type="button"
                  disabled={readOnly}
                  onClick={() => toggleResponsible(r.id)}
                  className={`rounded-sm border px-3 py-1.5 text-xs font-medium disabled:opacity-60 ${
                    active ? 'border-noite text-noite' : 'border-linha text-texto-suave'
                  }`}
                >
                  {r.name}
                </button>
              );
            })}
            {readOnly && responsibleIds.length === 0 && <span className="text-sm text-texto-suave">Nenhum responsável.</span>}
          </div>
          {!readOnly && (
            <div className="mt-2 flex gap-2">
              <input
                value={newResponsibleName}
                onChange={(e) => setNewResponsibleName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddResponsible();
                  }
                }}
                placeholder="Adicionar novo responsável"
                aria-label="Nome do novo responsável"
                className="h-10 flex-1 rounded-sm border border-linha px-3 text-sm text-noite outline-none focus:border-noite"
              />
              <button
                type="button"
                onClick={handleAddResponsible}
                className="min-h-[40px] rounded-sm border border-linha px-3 text-sm font-medium text-noite"
              >
                Adicionar
              </button>
            </div>
          )}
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
            className="w-full rounded-sm border border-linha px-3 py-2 text-base text-noite outline-none focus:border-noite disabled:bg-fundo disabled:text-texto-suave"
          />
        </div>
      </div>
    </Modal>
  );
}
