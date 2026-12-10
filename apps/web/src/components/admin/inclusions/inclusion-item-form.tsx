'use client';

import { useState, type FormEvent } from 'react';
import {
  ApiRoutes,
  INCLUSION_ICONS,
  INCLUSION_LABEL_MAX,
  INCLUSION_SUGGESTED_TYPES,
  type InclusionIcon as InclusionIconName,
  type InclusionItem,
} from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { FormActions } from '@/components/admin/catalog/form-actions';
import { useCatalogSave } from '@/components/admin/catalog/use-catalog-save';
import { catalogCopy, inclusionItemsCopy as copy } from '@/data/catalog-copy';
import { InclusionIcon } from './inclusion-icon';
import {
  toInclusionItemDraft,
  toInclusionItemRequest,
  validateInclusionItem,
  type InclusionItemDraft,
} from './inclusion-item-form-state';

const LIST = '/admin/catalogos/items';
const formErrors = catalogCopy.form.errors;
const optionClass =
  'flex cursor-pointer flex-col items-center gap-1 rounded-[var(--radius-field)] border px-2 py-2 text-[11px] text-navy has-[:checked]:border-navy has-[:checked]:bg-bg-soft has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-navy';

/** HU-CRU-07: ítem de la lista maestra, con un ícono de la lista cerrada (D-41). */
export function InclusionItemForm({ initial }: { initial?: InclusionItem }) {
  const [draft, setDraft] = useState(() => toInclusionItemDraft(initial));
  const [touched, setTouched] = useState(false);
  const { save, saving, error } = useCatalogSave({
    apiPath: ApiRoutes.adminInclusionItems,
    id: initial?.id,
    listHref: LIST,
  });
  const errors = validateInclusionItem(draft);
  const labelError =
    touched && errors.label
      ? errors.label === 'tooLong'
        ? formErrors.tooLong(INCLUSION_LABEL_MAX)
        : formErrors.required
      : undefined;
  const update = (patch: Partial<InclusionItemDraft>) => setDraft((d) => ({ ...d, ...patch }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (Object.keys(errors).length > 0) return;
    void save(toInclusionItemRequest(draft));
  }

  return (
    <form noValidate onSubmit={submit} className="flex max-w-3xl flex-col gap-5">
      <div className="flex flex-col gap-5 rounded-card bg-white p-6 shadow-card">
        <AuthField
          id="inclusion-label"
          label={copy.fields.label}
          value={draft.label}
          maxLength={INCLUSION_LABEL_MAX}
          required
          onChange={(event) => update({ label: event.target.value })}
          error={labelError}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-[11px] font-bold text-navy-light">
            {copy.fields.suggestedType}
          </legend>
          <div className="flex flex-wrap gap-4 text-sm text-navy">
            {INCLUSION_SUGGESTED_TYPES.map((type) => (
              <label key={type} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="suggested-type"
                  value={type}
                  checked={draft.suggestedType === type}
                  onChange={() => update({ suggestedType: type })}
                />
                {copy.suggestedTypes[type]}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-[11px] font-bold text-navy-light">{copy.fields.icon}</legend>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            <label className={optionClass}>
              <input
                type="radio"
                name="icon"
                value=""
                className="sr-only"
                checked={draft.icon === ''}
                onChange={() => update({ icon: '' })}
              />
              <span aria-hidden="true" className="h-5 leading-5">
                —
              </span>
              {copy.fields.noIcon}
            </label>
            {INCLUSION_ICONS.map((icon: InclusionIconName) => (
              <label key={icon} className={optionClass}>
                <input
                  type="radio"
                  name="icon"
                  value={icon}
                  className="sr-only"
                  checked={draft.icon === icon}
                  onChange={() => update({ icon })}
                />
                <InclusionIcon name={icon} className="h-5 w-5" />
                {copy.iconNames[icon]}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <FormActions saving={saving} cancelHref={LIST} error={error} />
    </form>
  );
}
