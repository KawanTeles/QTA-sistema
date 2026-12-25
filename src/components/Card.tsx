import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/** Cartão branco padrão (cantos generosos + sombra suave) para resumos, painéis e listas. */
export function Card({ children, className = '', ...props }: CardProps) {
  return (
    <div className={`rounded-md border border-linha bg-white p-4 shadow-sm ${className}`} {...props}>
      {children}
    </div>
  );
}
