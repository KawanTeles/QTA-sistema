import { categoryTint, onSolidText } from '../lib/color';
import { IconCheck } from './icons';

interface CategoryChipProps {
  name: string;
  color: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  /**
   * 'outline' (padrão): fundo sempre suave, `active` só adiciona o contorno —
   * usado na legenda e nos filtros, onde várias categorias ficam visíveis ao
   * mesmo tempo. 'solid': `active` vira fundo na cor cheia + ícone de check —
   * usado no seletor de categoria do modal de evento (uma escolha por vez).
   */
  selectedStyle?: 'outline' | 'solid';
}

/**
 * Chip de categoria: fundo sempre na cor salva (suave, ~14%) com texto numa
 * versão escura da mesma cor (contraste garantido) — a cor nunca é o único
 * sinal, o nome sempre aparece.
 */
export function CategoryChip({ name, color, active, disabled, onClick, selectedStyle = 'outline' }: CategoryChipProps) {
  const { bg, text, dot } = categoryTint(color);
  const solidActive = selectedStyle === 'solid' && Boolean(active);
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={onClick ? Boolean(active) : undefined}
      style={{ backgroundColor: solidActive ? color : bg, color: solidActive ? onSolidText(color) : text }}
      className={`flex min-h-[44px] items-center gap-1.5 rounded-sm border px-3 text-xs font-medium transition-[border-color,background-color,color,transform,filter] duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
        onClick ? 'active:scale-[0.98] active:brightness-95 active:duration-100 disabled:active:scale-100' : ''
      } ${active && !solidActive ? 'border-noite' : 'border-transparent'}`}
    >
      {solidActive ? (
        <IconCheck width={14} height={14} className="shrink-0" />
      ) : (
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: dot }} />
      )}
      {name}
    </button>
  );
}
