import { categoryTint } from '../lib/color';

interface CategoryChipProps {
  name: string;
  color: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

/**
 * Chip de categoria: fundo sempre na cor salva (suave, ~14%) com texto numa
 * versão escura da mesma cor (contraste garantido) — a cor nunca é o único
 * sinal, o nome sempre aparece. `active` só adiciona o contorno de seleção.
 */
export function CategoryChip({ name, color, active, disabled, onClick }: CategoryChipProps) {
  const { bg, text, dot } = categoryTint(color);
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={onClick ? Boolean(active) : undefined}
      style={{ backgroundColor: bg, color: text }}
      className={`flex min-h-[44px] items-center gap-1.5 rounded-sm border px-3 text-xs font-medium transition-[border-color,transform,filter] duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
        onClick ? 'active:scale-[0.98] active:brightness-95 active:duration-100 disabled:active:scale-100' : ''
      } ${active ? 'border-noite' : 'border-transparent'}`}
    >
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: dot }} />
      {name}
    </button>
  );
}
