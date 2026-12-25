import { forwardRef, type ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'bg-sol text-noite hover:brightness-95 active:brightness-90',
  secondary: 'border border-linha text-noite bg-white hover:bg-fundo active:bg-fundo',
  ghost: 'text-texto-suave hover:text-noite active:bg-fundo',
  danger: 'bg-brasa text-fundo hover:brightness-110 active:brightness-90',
};

// Feedback de toque (escala 0,98 + fundo) sempre em 100ms, mesmo quando o
// botão também transiciona cor/fundo no hover em 200ms — active:duration-100
// vence por especificidade só enquanto pressionado.
const PRESS_FEEDBACK =
  'active:scale-[0.98] active:duration-100 disabled:active:scale-100 disabled:active:duration-200';

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', className = '', type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-sm px-4 text-sm font-semibold transition-[color,background-color,border-color,transform] duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul focus-visible:ring-offset-2 ${PRESS_FEEDBACK} disabled:cursor-not-allowed disabled:opacity-60 ${VARIANT_CLASS[variant]} ${className}`}
      {...props}
    />
  );
});

/** Botão só com ícone (ex.: fechar modal, excluir item de uma lista). */
export const IconButton = forwardRef<HTMLButtonElement, ButtonProps>(function IconButton(
  { variant = 'ghost', className = '', type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-sm transition-[color,background-color,border-color,transform] duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul focus-visible:ring-offset-2 ${PRESS_FEEDBACK} disabled:cursor-not-allowed disabled:opacity-60 ${VARIANT_CLASS[variant]} ${className}`}
      {...props}
    />
  );
});
