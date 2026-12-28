'use client';

import { useState, type FormEvent } from 'react';
import { ApiRoutes, type Region } from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { FormActions } from '@/components/admin/catalog/form-actions';
import { useCatalogSave } from '@/components/admin/catalog/use-catalog-save';
import { catalogCopy, regionsCopy as copy } from '@/data/catalog-copy';
import {
  effectiveSlug,
  REGION_NAME_MAX,
  validateRegion,
  type FieldError,
} from './destination-forms';

const LIST = '/admin/catalogos/regiones';
const errors = catalogCopy.form.errors;
const message = (error: FieldError | undefined): string | undefined =>
  !error
    ? undefined
    : error === 'required'
      ? errors.required
      : error === 'tooLong'
        ? errors.tooLong(REGION_NAME_MAX)
        : errors.slugInvalid;

/** HU-CRU-09: crear o editar una región. El slug se genera del nombre si se deja vacío. */
export function RegionForm({ initial }: { initial?: Region }) {
  const [draft, setDraft] = useState({ name: initial?.name ?? '', slug: initial?.slug ?? '' });
  const [touched, setTouched] = useState(false);
  const { save, saving, error } = useCatalogSave({
    apiPath: ApiRoutes.adminRegions,
    id: initial?.id,
    listHref: LIST,
  });
  const fieldErrors = validateRegion(draft);
  const show = (field: keyof typeof fieldErrors) =>
    touched ? message(fieldErrors[field]) : undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (Object.keys(fieldErrors).length > 0) return;
    void save({ name: draft.name.trim(), slug: effectiveSlug(draft) });
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex max-w-xl flex-col gap-4 rounded-card bg-white p-6 shadow-card"
    >
      <AuthField
        id="region-name"
        label={copy.fields.name}
        value={draft.name}
        maxLength={REGION_NAME_MAX}
        required
        onChange={(event) => setDraft((d) => ({ ...d, name: event.target.value }))}
        error={show('name')}
      />
      <div>
        <AuthField
          id="region-slug"
          label={copy.fields.slug}
          value={draft.slug}
          autoComplete="off"
          onChange={(event) => setDraft((d) => ({ ...d, slug: event.target.value }))}
          error={show('slug')}
          aria-describedby="region-slug-hint"
        />
        <p id="region-slug-hint" className="mt-1.5 px-1 text-xs text-gray-600">
          {catalogCopy.form.slugHint(effectiveSlug(draft))}
        </p>
      </div>
      <FormActions saving={saving} cancelHref={LIST} error={error} />
    </form>
  );
}
