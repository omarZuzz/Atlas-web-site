'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import {
  ApiRoutes,
  countryName,
  portOptionsResponseSchema,
  type Port,
  type PortOption,
} from '@atlas/shared';
import { portsCopy } from '@/data/catalog-copy';
import { apiClient } from '@/lib/api-client';
import { PortForm } from './port-form';

const copy = portsCopy.picker;
const SEARCH_DELAY_MS = 250;
const noSubscribe = () => () => undefined;

/**
 * HU-CRU-04 · criterios 1 y 2: buscador de puertos para el itinerario (módulo 05). Sugiere los
 * activos existentes (sin distinguir mayúsculas ni tildes) antes de ofrecer «Crear puerto», que
 * abre la ficha en un modal y deja el puerto nuevo elegido sin salir del formulario.
 * `canCreate` solo con `catalogs.manage`: la API lo exige igual.
 */
export function PortPicker({
  value,
  onChange,
  canCreate,
  label = copy.label,
  disabled,
}: {
  value: PortOption | null;
  onChange: (port: PortOption | null) => void;
  canCreate: boolean;
  label?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<PortOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const [creating, setCreating] = useState(false);
  // El modal va en `document.body`: dentro del formulario del paquete no puede haber otro `<form>`.
  // En el servidor no hay `document`; en el navegador, sí.
  const mounted = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      apiClient
        .get(ApiRoutes.adminPortOptions, {
          schema: portOptionsResponseSchema,
          query: { search: term.trim() || undefined },
          cache: 'no-store',
        })
        .then((res) => {
          setOptions(res.data);
          setActive(-1);
        })
        .catch(() => setError(copy.error))
        .finally(() => setLoading(false));
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [term, open]);

  const choose = (port: PortOption) => {
    onChange(port);
    setTerm('');
    setOpen(false);
  };

  const openCreate = () => {
    setOpen(false);
    setCreating(true);
    dialog.current?.showModal();
  };

  const closeCreate = () => {
    dialog.current?.close();
    setCreating(false);
  };

  const created = (port: Port) => {
    closeCreate();
    choose({ id: port.id, name: port.name, countryCode: port.countryCode });
  };

  const listId = `${id}-list`;
  const createIndex = options.length;
  const total = options.length + (canCreate ? 1 : 0);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={`${id}-input`} className="text-[11px] font-bold text-navy-light">
        {label}
      </label>
      {value ? (
        <div className="flex items-center justify-between gap-2 rounded-[var(--radius-field)] bg-bg-soft px-4 py-2 text-[15px] text-navy">
          <span>{copy.selected(value.name, countryName(value.countryCode))}</span>
          <button
            type="button"
            disabled={disabled}
            aria-label={copy.clear}
            onClick={() => onChange(null)}
            className="grid size-7 place-items-center rounded-[var(--radius-field)] hover:bg-white"
          >
            ×
          </button>
        </div>
      ) : (
        <div className="relative">
          <input
            id={`${id}-input`}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
            placeholder={copy.placeholder}
            disabled={disabled}
            value={term}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onChange={(event) => {
              setTerm(event.target.value);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActive((i) => Math.min(i + 1, total - 1));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActive((i) => Math.max(i - 1, 0));
              } else if (event.key === 'Enter' && active >= 0) {
                event.preventDefault();
                const option = options[active];
                if (option) choose(option);
                else if (canCreate && active === createIndex) openCreate();
              } else if (event.key === 'Escape') {
                setOpen(false);
              }
            }}
            className="w-full rounded-[var(--radius-field)] border border-transparent bg-bg-soft px-4 py-2 text-[15px] text-navy outline-none focus:border-navy focus:bg-white"
          />
          {open ? (
            <ul
              id={listId}
              role="listbox"
              aria-label={label}
              className="absolute z-10 mt-1 max-h-72 w-full overflow-auto rounded-card bg-white py-1 shadow-card"
            >
              {loading ? (
                <li className="px-4 py-2 text-sm text-gray-600">{copy.searching}</li>
              ) : null}
              {error ? <li className="px-4 py-2 text-sm text-danger">{error}</li> : null}
              {!loading && !error && options.length === 0 ? (
                <li className="px-4 py-2 text-sm text-gray-600">{copy.noResults}</li>
              ) : null}
              {options.map((option, index) => (
                <li
                  key={option.id}
                  id={`${id}-opt-${index}`}
                  role="option"
                  aria-selected={index === active}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option)}
                  className={`cursor-pointer px-4 py-2 text-sm text-navy ${
                    index === active ? 'bg-navy-50' : 'hover:bg-bg-soft'
                  }`}
                >
                  {copy.selected(option.name, countryName(option.countryCode))}
                </li>
              ))}
              {canCreate ? (
                <li
                  id={`${id}-opt-${createIndex}`}
                  role="option"
                  aria-selected={active === createIndex}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={openCreate}
                  className={`cursor-pointer border-t border-gray-200 px-4 py-2 text-sm font-bold text-navy ${
                    active === createIndex ? 'bg-navy-50' : 'hover:bg-bg-soft'
                  }`}
                >
                  {copy.create(term.trim())}
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
      )}
      {mounted
        ? createPortal(
            <dialog
              ref={dialog}
              aria-labelledby={`${id}-dialog-title`}
              onClose={() => setCreating(false)}
              className="w-[min(100%-2rem,48rem)] rounded-card bg-bg-soft p-0 shadow-card backdrop:bg-navy/40"
            >
              <div className="flex items-center justify-between px-6 pt-5">
                <h2 id={`${id}-dialog-title`} className="text-lg font-bold text-navy">
                  {copy.dialogTitle}
                </h2>
                <button
                  type="button"
                  aria-label={copy.close}
                  onClick={closeCreate}
                  className="grid size-8 place-items-center rounded-[var(--radius-field)] text-navy hover:bg-white"
                >
                  ×
                </button>
              </div>
              <div className="p-6">
                {creating ? (
                  <PortForm initialName={term.trim()} onSaved={created} onCancel={closeCreate} />
                ) : null}
              </div>
            </dialog>,
            document.body,
          )
        : null}
    </div>
  );
}
