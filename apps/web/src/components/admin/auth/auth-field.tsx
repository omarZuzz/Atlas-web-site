import type { InputHTMLAttributes, ReactNode } from 'react';

type AuthFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  id: string;
  label: string;
  /** Icono o botón a la derecha del campo. */
  adornment?: ReactNode;
  error?: string;
};

/**
 * Campo con la etiqueta dentro de la caja (estilo de la referencia):
 * fondo suave, etiqueta pequeña arriba, valor abajo y un icono a la derecha.
 */
export function AuthField({
  id,
  label,
  adornment,
  error,
  className,
  'aria-describedby': describedBy,
  ...input
}: AuthFieldProps) {
  const errorId = `${id}-error`;
  const describedByIds = [error ? errorId : null, describedBy].filter(Boolean).join(' ');
  return (
    <div className={className}>
      <div
        className={[
          'flex items-center gap-3 rounded-[var(--radius-field)] border bg-bg-soft px-4 pb-2 pt-2.5 transition',
          'focus-within:border-navy focus-within:bg-white focus-within:ring-4 focus-within:ring-navy/10',
          error ? 'border-danger bg-danger-soft/60' : 'border-transparent',
        ].join(' ')}
      >
        <div className="flex min-w-0 flex-1 flex-col">
          <label htmlFor={id} className="text-[11px] font-bold text-navy-light">
            {label}
          </label>
          <input
            id={id}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedByIds || undefined}
            className="w-full bg-transparent pt-0.5 text-[15px] text-navy outline-none placeholder:text-gray-400"
            {...input}
          />
        </div>
        {adornment ? <div className="shrink-0 text-navy-light">{adornment}</div> : null}
      </div>
      {error ? (
        <p id={errorId} className="mt-1.5 px-1 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
