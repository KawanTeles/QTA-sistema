import { IconMonth } from './icons';

interface BrandMarkProps {
  /** Texto e ícone claros, para uso sobre fundo noite (padrão). false = versão escura, para fundo claro. */
  dark?: boolean;
  /** Texto mostrado abaixo de "QTA" (ex.: "Quadro de Trabalho Anual" no login, "Ano 2027" no menu). Omitido = sem subtítulo. */
  subtitle?: string;
  size?: number;
}

/** Logo do QTA: ícone de calendário em quadrado âmbar + nome do produto. Usado no login e no menu lateral. */
export function BrandMark({ dark = true, subtitle, size = 44 }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-3">
      <span
        style={{ width: size, height: size }}
        className="flex shrink-0 items-center justify-center rounded-md bg-sol text-noite"
      >
        <IconMonth width={size * 0.55} height={size * 0.55} strokeWidth={1.9} />
      </span>
      <div className="min-w-0">
        <span className={`block text-xl font-bold leading-none ${dark ? 'text-white' : 'text-noite'}`}>QTA</span>
        {subtitle && (
          <span className={`block text-xs ${dark ? 'text-sobre-suave' : 'text-texto-suave'}`}>
            Quadro de Trabalho Anual
          </span>
        )}
      </div>
    </div>
  );
}
