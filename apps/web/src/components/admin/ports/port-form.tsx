'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  ApiRoutes,
  PORT_DESCRIPTION_MAX,
  PORT_GALLERY,
  PORT_MAP_URL_MAX,
  PORT_NAME_MAX,
  countryOptions,
  portSchema,
  type Port,
} from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { FormActions } from '@/components/admin/catalog/form-actions';
import { MediaListEditor } from '@/components/admin/catalog/media-list-editor';
import { useCatalogSave } from '@/components/admin/catalog/use-catalog-save';
import { catalogCopy, portsCopy as copy } from '@/data/catalog-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import {
  toPortDraft,
  toPortRequest,
  validatePort,
  type PortDraft,
  type PortErrors,
} from './port-form-state';

const LIST = '/admin/catalogos/puertos';
const formErrors = catalogCopy.form.errors;
const fieldClass =
  'rounded-[var(--radius-field)] border border-transparent bg-bg-soft px-4 py-2 text-[15px] font-normal text-navy outline-none focus:border-navy focus:bg-white';

type TextField = Exclude<keyof PortDraft, 'images'>;

const messageFor = (field: TextField, error: PortErrors[TextField]) => {
  if (!error) return undefined;
  if (field === 'countryCode') return copy.errors.country;
  if (field === 'mapUrl' && error === 'invalid') return copy.errors.mapUrl;
  if (error === 'tooLong') {
    return formErrors.tooLong(field === 'shortDescription' ? PORT_DESCRIPTION_MAX : PORT_NAME_MAX);
  }
  return formErrors.required;
};

/**
 * HU-CRU-04: ficha del puerto. En su página guarda y vuelve al listado; dentro del `PortPicker`
 * (`onSaved`) guarda y devuelve el puerto para dejarlo elegido sin salir del formulario.
 */
export function PortForm({
  initial,
  initialName,
  onSaved,
  onCancel,
}: {
  initial?: Port;
  initialName?: string;
  onSaved?: (port: Port) => void;
  onCancel?: () => void;
}) {
  const [draft, setDraft] = useState(() => toPortDraft(initial, initialName));
  const [touched, setTouched] = useState(false);
  const [inlineSaving, setInlineSaving] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const page = useCatalogSave({ apiPath: ApiRoutes.adminPorts, id: initial?.id, listHref: LIST });
  const countries = useMemo(() => countryOptions(), []);
  const errors = validatePort(draft);
  const show = (field: TextField) => (touched ? messageFor(field, errors[field]) : undefined);
  const update = (patch: Partial<PortDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const saving = onSaved ? inlineSaving : page.saving;

  async function saveInline(save: (port: Port) => void) {
    setInlineSaving(true);
    setInlineError(null);
    try {
      save(
        await apiClient.post(ApiRoutes.adminPorts, {
          schema: portSchema,
          json: toPortRequest(draft),
        }),
      );
    } catch (caught) {
      setInlineError(adminActionError(caught));
    } finally {
      setInlineSaving(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    setTouched(true);
    if (Object.keys(errors).length > 0) return;
    if (onSaved) void saveInline(onSaved);
    else void page.save(toPortRequest(draft));
  }

  return (
    <form noValidate onSubmit={submit} className="flex max-w-3xl flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-card bg-white p-6 shadow-card">
        <AuthField
          id="port-name"
          label={copy.fields.name}
          value={draft.name}
          maxLength={PORT_NAME_MAX}
          required
          onChange={(event) => update({ name: event.target.value })}
          error={show('name')}
        />
        <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light">
          {copy.fields.country}
          <select
            value={draft.countryCode}
            required
            aria-invalid={Boolean(show('countryCode'))}
            onChange={(event) => update({ countryCode: event.target.value })}
            className={fieldClass}
          >
            <option value="">{copy.fields.countryPlaceholder}</option>
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </select>
        </label>
        {show('countryCode') ? (
          <p role="alert" className="-mt-2 px-1 text-xs text-danger">
            {show('countryCode')}
          </p>
        ) : null}
        <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light">
          {copy.fields.shortDescription}
          <textarea
            value={draft.shortDescription}
            maxLength={PORT_DESCRIPTION_MAX}
            rows={3}
            onChange={(event) => update({ shortDescription: event.target.value })}
            className={fieldClass}
          />
        </label>
        <p className="-mt-2 px-1 text-xs text-gray-600">
          {copy.descriptionHint(draft.shortDescription.trim().length, PORT_DESCRIPTION_MAX)}
        </p>
        <AuthField
          id="port-map-url"
          label={copy.fields.mapUrl}
          inputMode="url"
          value={draft.mapUrl}
          maxLength={PORT_MAP_URL_MAX}
          onChange={(event) => update({ mapUrl: event.target.value })}
          error={show('mapUrl')}
        />
      </div>
      <fieldset className="flex flex-col gap-4 rounded-card bg-white p-6 shadow-card">
        <legend className="sr-only">{copy.fields.images}</legend>
        <h2 className="text-lg font-bold text-navy">{copy.fields.images}</h2>
        <MediaListEditor
          items={draft.images}
          onChange={(images) => update({ images })}
          max={PORT_GALLERY.max}
          profile="photo"
          copy={copy.gallery}
          error={touched ? errors.images : undefined}
          disabled={saving}
        />
      </fieldset>
      {onSaved ? (
        <div className="flex flex-col gap-3">
          {inlineError ? (
            <p
              role="alert"
              className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
            >
              {inlineError}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              aria-busy={saving}
              className="rounded-[var(--radius-field)] bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? catalogCopy.form.saving : catalogCopy.form.save}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-[var(--radius-field)] px-4 py-2 text-sm text-navy hover:bg-bg-soft"
            >
              {catalogCopy.form.cancel}
            </button>
          </div>
        </div>
      ) : (
        <FormActions saving={saving} cancelHref={LIST} error={page.error} />
      )}
    </form>
  );
}
