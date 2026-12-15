import { useState } from 'react';
import { useFilters } from '../lib/filters';
import { useReferenceData } from '../lib/referenceData';
import { IconSearch, IconFilter, IconClose } from './icons';

export function FilterBar() {
  const filters = useFilters();
  const { categories, responsibles } = useReferenceData();
  const [open, setOpen] = useState(false);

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
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border ${
            filters.isActive ? 'border-noite text-noite' : 'border-linha text-texto-suave'
          }`}
          aria-label="Filtros"
        >
          <IconFilter width={18} height={18} />
        </button>
      </div>

      {open && (
        <div className="mt-3 space-y-3">
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-texto-suave">Categoria</p>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => {
                const active = filters.categoryIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => filters.toggleCategory(c.id)}
                    className={`flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-medium ${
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
                      className={`rounded-sm border px-3 py-1.5 text-xs font-medium ${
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

          {filters.isActive && (
            <button
              type="button"
              onClick={filters.clear}
              className="flex items-center gap-1 text-xs font-medium text-brasa"
            >
              <IconClose width={14} height={14} />
              Limpar filtros
            </button>
          )}
        </div>
      )}
    </div>
  );
}
