import type { SelectHTMLAttributes } from 'react';

const fieldClass =
  'rounded-[var(--radius-field)] border border-transparent bg-bg-soft px-4 py-2 text-[15px] font-normal text-navy outline-none focus:border-navy focus:bg-white';

/** Selector con etiqueta y error, con el mismo estilo que `AuthField`. */
export function SelectField({
  id,
  label,
  error,
  hint,
  options,
  placeholder,
  ...props
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  options: readonly { id: string; name: string }[];
  placeholder?: string;
}) {
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null]
    .filter(Boolean)
    .join(' ');
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[11px] font-bold text-navy-light">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
        className={fieldClass}
        {...props}
      >
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
      {hint ? (
        <p id={`${id}-hint`} className="px-1 text-xs text-gray-600">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="px-1 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const textAreaClass = fieldClass;
