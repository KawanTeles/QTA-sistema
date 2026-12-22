import { type ReactNode } from 'react';

interface TooltipProps {
  label: string;
  children: ReactNode;
}

/** Dica discreta ao passar o mouse/focar — só CSS, some em prefers-reduced-motion por herdar a transição global. */
export function Tooltip({ label, children }: TooltipProps) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-sm bg-noite px-2 py-1 text-xs font-medium text-fundo opacity-0 transition-opacity duration-150 ease-standard group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}
