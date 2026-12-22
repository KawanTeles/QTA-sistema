import { forwardRef, type ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'bg-sol text-noite hover:brightness-95',
  secondary: 'border border-linha text-noite bg-white hover:bg-fundo',
  ghost: 'text-texto-suave hover:text-noite',
  danger: 'bg-brasa text-fundo hover:brightness-110',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', className = '', type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-sm px-4 text-sm font-semibold transition-[color,background-color,border-color,transform] duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol focus-visible:ring-offset-2 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${VARIANT_CLASS[variant]} ${className}`}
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
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-sm transition-[color,background-color,border-color,transform] duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol focus-visible:ring-offset-2 active:scale-[0.94] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${VARIANT_CLASS[variant]} ${className}`}
      {...props}
    />
  );
});
