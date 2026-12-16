'use client';

import { useState, type FormEvent } from 'react';
import {
  ApiRoutes,
  CRUISE_TYPES,
  SHIP_DESCRIPTION_MAX,
  SHIP_FIRST_YEAR,
  toBusinessDate,
  tonnageRequired,
  visibleTextLength,
  type CatalogOption,
  type Ship,
} from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { FormActions } from '@/components/admin/catalog/form-actions';
import { useCatalogSave } from '@/components/admin/catalog/use-catalog-save';
import { catalogCopy, shipsCopy as copy } from '@/data/catalog-copy';
import { ShipGalleryEditor } from './ship-gallery-editor';
import {
  previewSpaceRatio,
  SHIP_FLAG_MAX,
  SHIP_NAME_MAX,
  toShipDraft,
  toShipRequest,
  validateShip,
  type ShipDraft,
  type ShipErrors,
  type ShipFieldError,
} from './ship-form-state';

const LIST = '/admin/catalogos/barcos';
const formErrors = catalogCopy.form.errors;
const fieldClass =
  'rounded-[var(--radius-field)] border border-transparent bg-bg-soft px-4 py-2 text-[15px] font-normal text-navy outline-none focus:border-navy focus:bg-white';

type TextField = Exclude<keyof ShipDraft, 'gallery' | 'cruiseType'>;

const messageFor = (field: TextField, error: ShipFieldError | undefined, currentYear: number) => {
  switch (error) {
    case undefined:
      return undefined;
    case 'required':
      return field === 'cruiseLineId' ? copy.errors.cruiseLine : formErrors.required;
    case 'tooLong':
      if (field === 'description') return copy.errors.descriptionTooLong(SHIP_DESCRIPTION_MAX);
      return formErrors.tooLong(field === 'flag' ? SHIP_FLAG_MAX : SHIP_NAME_MAX);
    case 'year':
      return copy.errors.year(SHIP_FIRST_YEAR, currentYear);
    case 'yearOrder':
      return copy.errors.yearOrder;
    case 'positive':
      return copy.errors.positive;
    case 'measure':
      return copy.errors.measure;
    case 'videoUrl':
      return copy.errors.videoUrl;
  }
};

const galleryMessage = (errors: ShipErrors) =>
  errors.gallery === 'cover' ? copy.gallery.coverRequired : errors.gallery;

/**
 * HU-CRU-02: ficha del barco con su galería. `cruiseLines` son las navieras activas; al editar un
 * barco de una naviera inactiva, esa también se ofrece para no cambiarla sin querer.
 */
export function ShipForm({
  initial,
  cruiseLines,
}: {
  initial?: Ship;
  cruiseLines: CatalogOption[];
}) {
  const [draft, setDraft] = useState(() => toShipDraft(initial));
  const [touched, setTouched] = useState(false);
  const currentYear = Number(toBusinessDate(new Date()).slice(0, 4));
  const { save, saving, error } = useCatalogSave({
    apiPath: ApiRoutes.adminShips,
    id: initial?.id,
    listHref: LIST,
    redirectTo: initial ? undefined : (id) => `${LIST}/${id}`,
  });
  const errors = validateShip(draft, currentYear);
  const show = (field: TextField) =>
    touched ? messageFor(field, errors[field], currentYear) : undefined;
  const update = (patch: Partial<ShipDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const ratio = previewSpaceRatio(draft);

  const lineOptions =
    initial && !cruiseLines.some((line) => line.id === initial.cruiseLine.id)
      ? [
          ...cruiseLines,
          { id: initial.cruiseLine.id, name: `${initial.cruiseLine.name} ${copy.inactiveLine}` },
        ]
      : cruiseLines;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (Object.keys(errors).length > 0) return;
    void save(toShipRequest(draft));
  }

  const field = (
    name: TextField,
    label: string,
    extra: {
      inputMode?: 'numeric' | 'decimal' | 'url';
      maxLength?: number;
      required?: boolean;
    } = {},
  ) => (
    <AuthField
      id={`ship-${name}`}
      label={label}
      value={draft[name]}
      onChange={(event) => update({ [name]: event.target.value })}
      error={show(name)}
      {...extra}
    />
  );

  return (
    <form noValidate onSubmit={submit} className="flex max-w-3xl flex-col gap-6">
      <fieldset className="flex flex-col gap-4 rounded-card bg-white p-6 shadow-card">
        <legend className="sr-only">{copy.sections.general}</legend>
        <h2 className="text-lg font-bold text-navy">{copy.sections.general}</h2>
        <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light">
          {copy.fields.cruiseLine}
          <select
            value={draft.cruiseLineId}
            required
            aria-invalid={Boolean(show('cruiseLineId'))}
            onChange={(event) => update({ cruiseLineId: event.target.value })}
            className={fieldClass}
          >
            <option value="">{copy.fields.cruiseLinePlaceholder}</option>
            {lineOptions.map((line) => (
              <option key={line.id} value={line.id}>
                {line.name}
              </option>
            ))}
          </select>
        </label>
        {show('cruiseLineId') ? (
          <p role="alert" className="-mt-2 px-1 text-xs text-danger">
            {show('cruiseLineId')}
          </p>
        ) : null}
        {field('name', copy.fields.name, { maxLength: SHIP_NAME_MAX, required: true })}
        <fieldset className="flex flex-col gap-2" aria-describedby="ship-cruise-type-hint">
          <legend className="mb-1 text-[11px] font-bold text-navy-light">
            {copy.cruiseType.label}
          </legend>
          <div className="flex flex-wrap gap-6">
            {CRUISE_TYPES.map((type) => (
              <label key={type} className="flex items-center gap-2 text-[15px] text-navy">
                <input
                  type="radio"
                  name="ship-cruise-type"
                  value={type}
                  checked={draft.cruiseType === type}
                  onChange={() => update({ cruiseType: type })}
                  className="size-4 accent-navy"
                />
                {copy.cruiseType.options[type]}
              </label>
            ))}
          </div>
          <p id="ship-cruise-type-hint" className="px-1 text-xs text-gray-600">
            {copy.cruiseType.hint}
          </p>
        </fieldset>
        <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light">
          {copy.fields.description}
          <textarea
            value={draft.description}
            rows={8}
            required
            aria-invalid={Boolean(show('description'))}
            aria-describedby="ship-description-hint"
            onChange={(event) => update({ description: event.target.value })}
            className={fieldClass}
          />
        </label>
        <p id="ship-description-hint" className="-mt-2 px-1 text-xs text-gray-600">
          {copy.descriptionHint(visibleTextLength(draft.description), SHIP_DESCRIPTION_MAX)}
        </p>
        {show('description') ? (
          <p role="alert" className="-mt-2 px-1 text-xs text-danger">
            {show('description')}
          </p>
        ) : null}
        {field('videoUrl', copy.fields.videoUrl, { inputMode: 'url' })}
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-card bg-white p-6 shadow-card">
        <legend className="sr-only">{copy.sections.specs}</legend>
        <h2 className="text-lg font-bold text-navy">{copy.sections.specs}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('yearBuilt', copy.fields.yearBuilt, { inputMode: 'numeric', required: true })}
          {field('yearRenovated', copy.fields.yearRenovated, { inputMode: 'numeric' })}
          {tonnageRequired(draft.cruiseType)
            ? field('tonnage', copy.fields.tonnage, { inputMode: 'numeric', required: true })
            : field('tonnage', copy.fields.tonnageOptional, { inputMode: 'numeric' })}
          {field('maxPassengers', copy.fields.maxPassengers, {
            inputMode: 'numeric',
            required: true,
          })}
          {field('totalCabins', copy.fields.totalCabins, { inputMode: 'numeric' })}
          {field('crew', copy.fields.crew, { inputMode: 'numeric' })}
          {field('lengthFt', copy.fields.lengthFt, { inputMode: 'decimal' })}
          {field('beamFt', copy.fields.beamFt, { inputMode: 'decimal' })}
          {field('flag', copy.fields.flag, { maxLength: SHIP_FLAG_MAX })}
          <div className="rounded-[var(--radius-field)] bg-navy-50 px-4 py-2.5">
            <p className="text-[11px] font-bold text-navy-light">{copy.fields.spaceRatio}</p>
            <p className="text-[15px] font-bold text-navy" aria-live="polite">
              {copy.ratio(ratio)}
            </p>
          </div>
        </div>
        <p className="text-xs text-gray-600">{copy.ratioHint}</p>
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-card bg-white p-6 shadow-card">
        <legend className="sr-only">{copy.sections.gallery}</legend>
        <h2 className="text-lg font-bold text-navy">{copy.sections.gallery}</h2>
        <ShipGalleryEditor
          gallery={draft.gallery}
          onChange={(gallery) => update({ gallery })}
          error={touched ? galleryMessage(errors) : undefined}
          disabled={saving}
        />
      </fieldset>

      <FormActions saving={saving} cancelHref={LIST} error={error} />
    </form>
  );
}
