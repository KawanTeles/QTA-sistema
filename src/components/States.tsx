import type { ReactNode } from 'react';

export function Skeleton({ lines = 4 }: { lines?: number }) {
  return (
    <div className="animate-pulse space-y-3 px-4 py-4" aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="h-5 rounded-sm bg-linha" />
      ))}
    </div>
  );
}

interface EmptyStateProps {
  message: string;
  icon?: ReactNode;
  /** 'plain' (padrão): texto centralizado, usado em telas inteiras vazias. 'dashed': cartão com borda tracejada, usado para um recorte vazio dentro de uma lista (ex.: um mês sem eventos). */
  variant?: 'plain' | 'dashed';
}

export function EmptyState({ message, icon, variant = 'plain' }: EmptyStateProps) {
  if (variant === 'dashed') {
    return (
      <div className="mx-4 my-3 rounded-md border border-dashed border-linha px-4 py-6 text-center text-sm text-texto-suave">
        {icon && <span className="mb-2 block text-texto-leve">{icon}</span>}
        <p>{message}</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center text-sm text-texto-suave">
      {icon && <span className="text-texto-leve">{icon}</span>}
      <p>{message}</p>
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return <p className="px-4 py-10 text-center text-sm text-brasa">{message}</p>;
}
