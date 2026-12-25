import { onSolidText } from '../lib/color';

interface EventDateBlockProps {
  /** Cor sólida da categoria do evento (ou um neutro, se não tiver categoria). */
  color: string;
  day: number;
  /** Segunda linha: sigla do dia da semana, mês abreviado, ou "a N" para eventos de vários dias — decidido por quem usa. */
  secondary: string;
  size?: 'sm' | 'md';
}

/** Bloco de data com a cor sólida da categoria, usado nos itens de evento da Lista e do painel "Próximos eventos" do Mês. */
export function EventDateBlock({ color, day, secondary, size = 'md' }: EventDateBlockProps) {
  const sizeClass = size === 'sm' ? 'w-10 py-1' : 'w-11 py-1.5';
  return (
    <div
      style={{ backgroundColor: color, color: onSolidText(color) }}
      className={`flex shrink-0 flex-col items-center justify-center rounded-sm leading-none ${sizeClass}`}
    >
      <span className="text-lg font-bold">{day}</span>
      <span className="mt-0.5 text-[10px] font-semibold uppercase">{secondary}</span>
    </div>
  );
}
