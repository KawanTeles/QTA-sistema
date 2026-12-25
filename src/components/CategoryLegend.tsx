import { useState } from 'react';
import { categoryTint } from '../lib/color';
import { IconChevronRight } from './icons';
import type { Category } from '../types/database';

export function CategoryLegend({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(true);

  if (categories.length === 0) return null;

  return (
    <div className="border-b border-linha bg-white px-4 py-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-1 py-1 text-xs font-semibold uppercase tracking-wide text-texto-suave focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul"
      >
        Legenda
        <IconChevronRight
          width={14}
          height={14}
          className={`transition-transform duration-200 ease-standard ${open ? 'rotate-90' : ''}`}
        />
      </button>
      {open && (
        <div className="flex flex-wrap gap-x-3 gap-y-1.5 pb-1.5 pt-1">
          {categories.map((c) => {
            const { text } = categoryTint(c.color);
            return (
              <span key={c.id} className="flex items-center gap-1.5 text-xs font-medium" style={{ color: text }}>
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                {c.name}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
