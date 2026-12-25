import { type ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

/** Cabeçalho padrão de tela: título, uma linha curta de contexto e a ação principal (quando houver). */
export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <header className="rounded-b-xl border-b border-linha bg-noite px-4 py-4 md:rounded-none md:bg-white md:px-6 md:py-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-xl font-semibold text-white md:text-2xl md:text-noite">{title}</h1>
          {description && <p className="mt-1 text-sm text-white/70 md:text-texto-suave">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </header>
  );
}
