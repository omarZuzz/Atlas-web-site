'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ApiRoutes, cabinCategorySchema, type CabinCategory } from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { CatalogRowActions } from '@/components/admin/catalog/catalog-row-actions';
import { MediaThumb } from '@/components/admin/catalog/media-thumb';
import { SortableList } from '@/components/admin/catalog/sortable-list';
import { StatusBadge } from '@/components/admin/catalog/status-badge';
import { MediaPicker } from '@/components/admin/media/media-picker';
import { cabinsCopy as copy, catalogCopy } from '@/data/catalog-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient, ApiClientError } from '@/lib/api-client';
import {
  CABIN_DESCRIPTION_MAX,
  CABIN_NAME_MAX,
  toCabinDraft,
  toCabinRequest,
  validateCabin,
  type CabinDraft,
  type CabinErrors,
} from './cabin-category-form-state';

const formErrors = catalogCopy.form.errors;
const fieldClass =
  'rounded-[var(--radius-field)] border border-transparent bg-bg-soft px-4 py-2 text-[15px] font-normal text-navy outline-none focus:border-navy focus:bg-white';
const secondaryButton =
  'rounded-[var(--radius-field)] border border-navy px-4 py-2 text-sm font-bold text-navy hover:bg-navy-50';

const messageFor = (field: keyof CabinDraft, error: CabinErrors[keyof CabinDraft]) => {
  switch (error) {
    case undefined:
      return undefined;
    case 'required':
      return formErrors.required;
    case 'tooLong':
      return formErrors.tooLong(field === 'description' ? CABIN_DESCRIPTION_MAX : CABIN_NAME_MAX);
    case 'size':
      return copy.errors.size;
    case 'sizeOrder':
      return copy.errors.sizeOrder;
  }
};

/**
 * HU-CRU-03: categorías del barco. Se agregan y editan aquí mismo, se ordenan por arrastre
 * (o con flechas) y, si están en uso, solo se desactivan. La lista viene del servidor; tras
 * cada cambio se refresca la página.
 */
export function CabinCategoriesEditor({
  shipId,
  categories,
}: {
  shipId: string;
  categories: CabinCategory[];
}) {
  const router = useRouter();
  const basePath = `${ApiRoutes.adminShips}/${shipId}/cabin-categories`;
  const [editing, setEditing] = useState<{ id?: string; draft: CabinDraft } | null>(null);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ordering, setOrdering] = useState(false);

  const errors = editing ? validateCabin(editing.draft) : {};
  const show = (field: keyof CabinDraft) =>
    touched ? messageFor(field, errors[field]) : undefined;
  const update = (patch: Partial<CabinDraft>) =>
    setEditing((current) =>
      current ? { ...current, draft: { ...current.draft, ...patch } } : current,
    );

  const open = (category?: CabinCategory) => {
    setOrdering(false);
    setTouched(false);
    setError(null);
    setEditing({ id: category?.id, draft: toCabinDraft(category) });
  };

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setTouched(true);
    if (Object.keys(errors).length > 0) return;
    setSaving(true);
    setError(null);
    try {
      const options = { schema: cabinCategorySchema, json: toCabinRequest(editing.draft) };
      await (editing.id
        ? apiClient.put(`${basePath}/${editing.id}`, options)
        : apiClient.post(basePath, options));
      setEditing(null);
      router.refresh();
    } catch (caught) {
      if (caught instanceof ApiClientError && caught.status === 401) {
        router.replace('/admin/login');
        return;
      }
      setError(adminActionError(caught));
    } finally {
      setSaving(false);
    }
  }

  const editingName = categories.find((c) => c.id === editing?.id)?.name;

  return (
    <section
      aria-labelledby="cabins-title"
      className="flex max-w-3xl flex-col gap-4 rounded-card bg-white p-6 shadow-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="cabins-title" className="text-lg font-bold text-navy">
            {copy.title}
          </h2>
          <p className="mt-1 text-sm text-gray-600">{copy.intro}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.length > 1 ? (
            <button
              type="button"
              className={secondaryButton}
              onClick={() => setOrdering((o) => !o)}
            >
              {ordering ? copy.closeReorder : copy.reorder}
            </button>
          ) : null}
          <button type="button" className={secondaryButton} onClick={() => open()}>
            {copy.add}
          </button>
        </div>
      </div>

      {ordering ? (
        <SortableList
          key={categories.map((c) => c.id).join()}
          initial={categories}
          apiPath={`${basePath}/order`}
        />
      ) : categories.length === 0 ? (
        <p className="text-sm text-gray-600">{copy.empty}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-gray-200/60">
          {categories.map((category) => (
            <li key={category.id} className="flex flex-wrap items-center gap-4 py-3">
              <MediaThumb media={category.media} alt={copy.photoAlt(category.name)} />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-navy">{category.name}</p>
                <p className="text-xs text-gray-600">
                  {copy.size(category.sizeMinM2, category.sizeMaxM2)}
                </p>
              </div>
              <StatusBadge isActive={category.isActive} />
              <CatalogRowActions
                name={category.name}
                isActive={category.isActive}
                apiPath={`${basePath}/${category.id}`}
                onEdit={() => open(category)}
              />
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <form
          noValidate
          onSubmit={save}
          aria-label={editingName ? copy.editTitle(editingName) : copy.newTitle}
          className="flex flex-col gap-4 rounded-card border border-gray-200 p-4"
        >
          <h3 className="font-bold text-navy">
            {editingName ? copy.editTitle(editingName) : copy.newTitle}
          </h3>
          <AuthField
            id="cabin-name"
            label={copy.fields.name}
            value={editing.draft.name}
            maxLength={CABIN_NAME_MAX}
            required
            onChange={(event) => update({ name: event.target.value })}
            error={show('name')}
          />
          <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light">
            {copy.fields.description}
            <textarea
              value={editing.draft.description}
              maxLength={CABIN_DESCRIPTION_MAX}
              rows={3}
              onChange={(event) => update({ description: event.target.value })}
              className={fieldClass}
            />
          </label>
          {show('description') ? (
            <p className="-mt-2 px-1 text-xs text-danger">{show('description')}</p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <AuthField
              id="cabin-size-min"
              label={copy.fields.sizeMin}
              inputMode="decimal"
              value={editing.draft.sizeMin}
              onChange={(event) => update({ sizeMin: event.target.value })}
              error={show('sizeMin')}
            />
            <AuthField
              id="cabin-size-max"
              label={copy.fields.sizeMax}
              inputMode="decimal"
              value={editing.draft.sizeMax}
              onChange={(event) => update({ sizeMax: event.target.value })}
              error={show('sizeMax')}
            />
          </div>
          <MediaPicker
            profile="photo"
            label={copy.fields.photo}
            value={editing.draft.photo}
            onChange={(photo) => update({ photo })}
            disabled={saving}
          />
          {error ? (
            <p
              role="alert"
              className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
            >
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              aria-busy={saving}
              className="rounded-[var(--radius-field)] bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? copy.saving : copy.save}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-[var(--radius-field)] px-4 py-2 text-sm text-navy hover:bg-bg-soft"
            >
              {copy.cancel}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
