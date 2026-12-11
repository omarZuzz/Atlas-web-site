'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  ApiRoutes,
  PACKAGE_NIGHTS,
  PACKAGE_TITLE_MAX,
  createdPackageSchema,
  type CatalogOption,
  type CreatePackageRequest,
} from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { PortPicker } from '@/components/admin/ports/port-picker';
import { packageCopy as copy } from '@/data/package-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import { CruiseLineShipFields } from './cruise-line-ship-fields';
import { validateCreate, type CreateDraft } from './package-general-state';
import { SelectField } from './select-field';
import { ShipPreviewCard } from './ship-preview-card';

/** HU-CRU-10 · criterio 3 y D-47: crea el borrador y abre su formulario. */
export function CreatePackageForm({
  cruiseLines,
  regions,
  canCreatePort,
}: {
  cruiseLines: CatalogOption[];
  regions: CatalogOption[];
  canCreatePort: boolean;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<CreateDraft>({
    cruiseLineId: '',
    shipId: '',
    title: '',
    regionId: '',
    port: null,
    durationNights: '7',
  });
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errors = validateCreate(draft);
  const show = (field: keyof CreateDraft): string | undefined => {
    if (!touched || !errors[field]) return undefined;
    if (field === 'title' && errors.title === 'tooLong')
      return copy.errors.tooLong(PACKAGE_TITLE_MAX);
    if (field === 'durationNights')
      return copy.errors.nights(PACKAGE_NIGHTS.min, PACKAGE_NIGHTS.max);
    if (field === 'cruiseLineId') return copy.errors.cruiseLine;
    if (field === 'shipId') return copy.errors.ship;
    if (field === 'regionId') return copy.errors.region;
    if (field === 'port') return copy.errors.port;
    return copy.errors.required;
  };
  const update = (patch: Partial<CreateDraft>) => setDraft((d) => ({ ...d, ...patch }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (Object.keys(errors).length > 0) return;
    setSaving(true);
    setError(null);
    const body: CreatePackageRequest = {
      shipId: draft.shipId,
      title: draft.title.trim(),
      regionId: draft.regionId,
      departurePortId: draft.port?.id ?? '',
      durationNights: Number(draft.durationNights),
    };
    try {
      const created = await apiClient.post(ApiRoutes.adminPackages, {
        schema: createdPackageSchema,
        json: body,
      });
      router.push(`/admin/paquetes/${created.id}`);
    } catch (caught) {
      setError(adminActionError(caught));
      setSaving(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex max-w-3xl flex-col gap-5"
    >
      <div className="flex flex-col gap-4 rounded-card bg-white p-6 shadow-card">
        <CruiseLineShipFields
          idPrefix="package"
          cruiseLines={cruiseLines}
          cruiseLineId={draft.cruiseLineId}
          shipId={draft.shipId}
          onCruiseLineChange={(cruiseLineId) => update({ cruiseLineId, shipId: '' })}
          onShipChange={(shipId) => update({ shipId })}
          cruiseLineError={show('cruiseLineId')}
          shipError={show('shipId')}
        />
        <ShipPreviewCard shipId={draft.shipId} />
        <AuthField
          id="package-title"
          label={copy.fields.title}
          value={draft.title}
          maxLength={PACKAGE_TITLE_MAX}
          required
          onChange={(event) => update({ title: event.target.value })}
          error={show('title')}
        />
        <p className="-mt-2 px-1 text-xs text-gray-600">
          {copy.fields.titleCount(draft.title.trim().length, PACKAGE_TITLE_MAX)}
        </p>
        <SelectField
          id="package-region"
          label={copy.fields.region}
          placeholder={copy.fields.regionPlaceholder}
          options={regions}
          value={draft.regionId}
          required
          onChange={(event) => update({ regionId: event.target.value })}
          error={show('regionId')}
        />
        <PortPicker
          value={draft.port}
          onChange={(port) => update({ port })}
          canCreate={canCreatePort}
        />
        {show('port') ? (
          <p role="alert" className="-mt-2 px-1 text-xs text-danger">
            {show('port')}
          </p>
        ) : null}
        <AuthField
          id="package-nights"
          label={copy.fields.nights}
          inputMode="numeric"
          value={draft.durationNights}
          required
          onChange={(event) => update({ durationNights: event.target.value })}
          error={show('durationNights')}
        />
      </div>
      {error ? (
        <p
          role="alert"
          className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}
      <div>
        <button
          type="submit"
          disabled={saving}
          aria-busy={saving}
          className="rounded-[var(--radius-field)] bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:cursor-wait disabled:opacity-60"
        >
          {saving ? copy.creating : copy.create}
        </button>
      </div>
    </form>
  );
}
