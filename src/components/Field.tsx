import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  /** Ação dentro do campo, alinhada à direita (ex.: botão Mostrar/Ocultar senha). */
  suffix?: ReactNode;
}

/** Campo de texto rotulado, com fundo e borda próprios e erro inline — base para os formulários do app. */
export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, error, id, suffix, className = '', ...props },
  ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-noite" htmlFor={fieldId}>
        {label}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          className={`h-11 w-full rounded-sm border bg-campo px-3 text-base text-noite outline-none transition-colors duration-200 ease-standard placeholder:text-texto-leve focus:border-azul disabled:bg-fundo disabled:text-texto-suave ${
            suffix ? 'pr-20' : ''
          } ${error ? 'border-brasa' : 'border-campo-borda'} ${className}`}
          {...props}
        />
        {suffix && <div className="absolute inset-y-0 right-3 flex items-center">{suffix}</div>}
      </div>
      {error && <p className="mt-1 text-sm text-brasa">{error}</p>}
    </div>
  );
});
