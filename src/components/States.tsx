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

export function EmptyState({ message, icon }: { message: string; icon?: ReactNode }) {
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
