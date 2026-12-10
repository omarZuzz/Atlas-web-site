'use client';

import { useState, type FormEvent } from 'react';
import { ApiRoutes, type CruiseLine } from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { FormActions } from '@/components/admin/catalog/form-actions';
import { useCatalogSave } from '@/components/admin/catalog/use-catalog-save';
import { MediaPicker } from '@/components/admin/media/media-picker';
import { catalogCopy, cruiseLinesCopy as copy } from '@/data/catalog-copy';
import {
  CRUISE_LINE_NAME_MAX,
  TIPS_NOTES_MAX,
  toCruiseLineDraft,
  toCruiseLineRequest,
  validateCruiseLine,
  type CruiseLineDraft,
  type CruiseLineErrors,
} from './cruise-line-form-state';

const LIST = '/admin/catalogos/navieras';
const formErrors = catalogCopy.form.errors;

const messageFor = (
  field: keyof CruiseLineDraft,
  error: CruiseLineErrors[keyof CruiseLineDraft],
) => {
  if (!error) return undefined;
  if (field === 'logo') return copy.errors.logo;
  if (error === 'invalid') return copy.errors.amount;
  if (error === 'tooLong') {
    return formErrors.tooLong(field === 'tipsNotes' ? TIPS_NOTES_MAX : CRUISE_LINE_NAME_MAX);
  }
  return formErrors.required;
};

/** HU-CRU-01: datos de la naviera. Al crearla se abre su ficha para agregar las políticas. */
export function CruiseLineForm({ initial }: { initial?: CruiseLine }) {
  const [draft, setDraft] = useState(() => toCruiseLineDraft(initial));
  const [touched, setTouched] = useState(false);
  const { save, saving, error } = useCatalogSave({
    apiPath: ApiRoutes.adminCruiseLines,
    id: initial?.id,
    listHref: LIST,
    redirectTo: initial ? undefined : (id) => `${LIST}/${id}`,
  });
  const errors = validateCruiseLine(draft);
  const show = (field: keyof CruiseLineDraft) =>
    touched ? messageFor(field, errors[field]) : undefined;
  const update = (patch: Partial<CruiseLineDraft>) => setDraft((d) => ({ ...d, ...patch }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (Object.keys(errors).length > 0) return;
    void save(toCruiseLineRequest(draft));
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex max-w-2xl flex-col gap-5 rounded-card bg-white p-6 shadow-card"
    >
      <AuthField
        id="line-name"
        label={copy.fields.name}
        value={draft.name}
        maxLength={CRUISE_LINE_NAME_MAX}
        required
        onChange={(event) => update({ name: event.target.value })}
        error={show('name')}
      />
      <div>
        <MediaPicker
          profile="logo"
          label={copy.fields.logo}
          value={draft.logo}
          onChange={(logo) => update({ logo })}
          disabled={saving}
        />
        {show('logo') ? (
          <p role="alert" className="mt-1.5 px-1 text-xs text-danger">
            {show('logo')}
          </p>
        ) : null}
      </div>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-bold text-navy">{copy.tipsLegend}</legend>
        <AuthField
          id="line-tips-prepaid"
          label={copy.fields.tipsPrepaid}
          inputMode="decimal"
          value={draft.tipsPrepaid}
          onChange={(event) => update({ tipsPrepaid: event.target.value })}
          error={show('tipsPrepaid')}
        />
        <AuthField
          id="line-tips-onboard"
          label={copy.fields.tipsOnboard}
          inputMode="decimal"
          value={draft.tipsOnboard}
          onChange={(event) => update({ tipsOnboard: event.target.value })}
          error={show('tipsOnboard')}
        />
        <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light sm:col-span-2">
          {copy.fields.tipsNotes}
          <textarea
            value={draft.tipsNotes}
            maxLength={TIPS_NOTES_MAX}
            rows={3}
            onChange={(event) => update({ tipsNotes: event.target.value })}
            className="rounded-[var(--radius-field)] border border-transparent bg-bg-soft px-4 py-2 text-[15px] font-normal text-navy outline-none focus:border-navy focus:bg-white"
          />
        </label>
        {show('tipsNotes') ? (
          <p className="text-xs text-danger sm:col-span-2">{show('tipsNotes')}</p>
        ) : null}
      </fieldset>
      <FormActions saving={saving} cancelHref={LIST} error={error} />
    </form>
  );
}
