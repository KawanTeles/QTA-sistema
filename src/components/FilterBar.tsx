import { useState } from 'react';
import { useFilters } from '../lib/filters';
import { useReferenceData } from '../lib/referenceData';
import { IconSearch, IconFilter, IconClose } from './icons';
import { CategoryChip } from './CategoryChip';

function RemovableChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="flex items-center gap-1 rounded-sm border border-linha bg-fundo px-2 py-1 text-xs font-medium text-noite">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remover filtro ${label}`}
        className="flex h-4 w-4 items-center justify-center rounded-full text-texto-suave hover:text-brasa focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol"
      >
        <IconClose width={10} height={10} />
      </button>
    </span>
  );
}

export function FilterBar({ resultCount }: { resultCount?: number }) {
  const filters = useFilters();
  const { categories, responsibles } = useReferenceData();
  const [open, setOpen] = useState(false);

  const activeCategoryChips = categories.filter((c) => filters.categoryIds.includes(c.id));
  const activeResponsibleChips = responsibles.filter((r) => filters.responsibleIds.includes(r.id));

  return (
    <div className="border-b border-linha bg-white px-4 py-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-texto-leve" width={18} height={18} />
          <input
            value={filters.search}
            onChange={(e) => filters.setSearch(e.target.value)}
            placeholder="Buscar evento"
            className="h-11 w-full rounded-sm border border-linha pl-10 pr-3 text-sm text-noite outline-none focus:border-noite"
          />
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border transition-colors duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol focus-visible:ring-offset-2 ${
            filters.isActive ? 'border-noite text-noite' : 'border-linha text-texto-suave'
          }`}
          aria-label="Filtros"
        >
          <IconFilter width={18} height={18} />
        </button>
      </div>

      {(resultCount !== undefined || filters.isActive) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {resultCount !== undefined && (
            <span className="text-xs text-texto-suave">
              {resultCount} {resultCount === 1 ? 'evento' : 'eventos'}
            </span>
          )}
          {activeCategoryChips.map((c) => (
            <RemovableChip key={c.id} label={c.name} onRemove={() => filters.toggleCategory(c.id)} />
          ))}
          {activeResponsibleChips.map((r) => (
            <RemovableChip key={r.id} label={r.name} onRemove={() => filters.toggleResponsible(r.id)} />
          ))}
          {!filters.showHolidays && <RemovableChip label="Sem feriados" onRemove={() => filters.setShowHolidays(true)} />}
          {filters.search.trim() && <RemovableChip label={`"${filters.search.trim()}"`} onRemove={() => filters.setSearch('')} />}
          {filters.isActive && (
            <button
              type="button"
              onClick={filters.clear}
              className="flex items-center gap-1 text-xs font-medium text-brasa focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol"
            >
              <IconClose width={12} height={12} />
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {open && (
        <div className="mt-3 space-y-3">
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-texto-suave">Categoria</p>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <CategoryChip
                  key={c.id}
                  name={c.name}
                  color={c.color}
                  active={filters.categoryIds.includes(c.id)}
                  onClick={() => filters.toggleCategory(c.id)}
                />
              ))}
            </div>
          </div>

          {responsibles.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-texto-suave">Responsável</p>
              <div className="flex flex-wrap gap-2">
                {responsibles.map((r) => {
                  const active = filters.responsibleIds.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => filters.toggleResponsible(r.id)}
                      className={`min-h-[44px] rounded-sm border px-3 text-xs font-medium transition-colors duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol ${
                        active ? 'border-noite text-noite' : 'border-linha text-texto-suave'
                      }`}
                    >
                      {r.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-sm text-noite">
            <input
              type="checkbox"
              checked={filters.showHolidays}
              onChange={(e) => filters.setShowHolidays(e.target.checked)}
              className="h-4 w-4"
            />
            Mostrar feriados e datas comemorativas
          </label>
        </div>
      )}
    </div>
  );
}
