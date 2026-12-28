'use client';

import { useState, type FormEvent } from 'react';
import { ApiRoutes, type SpecialEvent } from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { FormActions } from '@/components/admin/catalog/form-actions';
import { useCatalogSave } from '@/components/admin/catalog/use-catalog-save';
import { catalogCopy, eventsCopy as copy } from '@/data/catalog-copy';
import {
  effectiveSlug,
  EVENT_NAME_MAX,
  toEventRequest,
  validateSpecialEvent,
  type FieldError,
} from './destination-forms';

const LIST = '/admin/catalogos/eventos';
const errors = catalogCopy.form.errors;
const message = (error: FieldError | undefined): string | undefined => {
  if (!error) return undefined;
  if (error === 'required') return errors.required;
  if (error === 'tooLong') return errors.tooLong(EVENT_NAME_MAX);
  if (error === 'order') return errors.dateOrder;
  return errors.slugInvalid;
};

/** HU-CRU-09: crear o editar un evento especial con su vigencia opcional. */
export function SpecialEventForm({ initial }: { initial?: SpecialEvent }) {
  const [draft, setDraft] = useState({
    name: initial?.name ?? '',
    slug: initial?.slug ?? '',
    startsOn: initial?.startsOn ?? '',
    endsOn: initial?.endsOn ?? '',
  });
  const [touched, setTouched] = useState(false);
  const { save, saving, error } = useCatalogSave({
    apiPath: ApiRoutes.adminSpecialEvents,
    id: initial?.id,
    listHref: LIST,
  });
  const fieldErrors = validateSpecialEvent(draft);
  const show = (field: keyof typeof fieldErrors) =>
    touched ? message(fieldErrors[field]) : undefined;
  const update = (patch: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...patch }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (Object.keys(fieldErrors).length > 0) return;
    void save(toEventRequest(draft));
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex max-w-xl flex-col gap-4 rounded-card bg-white p-6 shadow-card"
    >
      <AuthField
        id="event-name"
        label={copy.fields.name}
        value={draft.name}
        maxLength={EVENT_NAME_MAX}
        required
        onChange={(event) => update({ name: event.target.value })}
        error={show('name')}
      />
      <div>
        <AuthField
          id="event-slug"
          label={copy.fields.slug}
          value={draft.slug}
          autoComplete="off"
          onChange={(event) => update({ slug: event.target.value })}
          error={show('slug')}
          aria-describedby="event-slug-hint"
        />
        <p id="event-slug-hint" className="mt-1.5 px-1 text-xs text-gray-600">
          {catalogCopy.form.slugHint(effectiveSlug(draft))}
        </p>
      </div>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-bold text-navy">{copy.columns.validity}</legend>
        <AuthField
          id="event-starts"
          type="date"
          label={copy.fields.startsOn}
          value={draft.startsOn}
          onChange={(event) => update({ startsOn: event.target.value })}
        />
        <AuthField
          id="event-ends"
          type="date"
          label={copy.fields.endsOn}
          value={draft.endsOn}
          min={draft.startsOn || undefined}
          onChange={(event) => update({ endsOn: event.target.value })}
          error={show('endsOn')}
        />
        <p className="text-xs text-gray-600 sm:col-span-2">{copy.validityHint}</p>
      </fieldset>
      <FormActions saving={saving} cancelHref={LIST} error={error} />
    </form>
  );
}
