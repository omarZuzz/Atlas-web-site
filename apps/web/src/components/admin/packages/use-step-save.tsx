'use client';

import { useState } from 'react';
import { ApiRoutes, packageDetailSchema, type PackageDetail } from '@atlas/shared';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';

/** Guardado de un paso con su endpoint `PUT /admin/packages/:id/<path>` (pasos 3, 4 y 6). */
export function useStepSave(packageId: string) {
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save(path: string, json: unknown, savedMessage: string) {
    setSaving(true);
    setStatus(null);
    setError(null);
    try {
      const next: PackageDetail = await apiClient.put(
        `${ApiRoutes.adminPackages}/${packageId}/${path}`,
        { schema: packageDetailSchema, json },
      );
      setStatus(savedMessage);
      return next;
    } catch (caught) {
      setError(adminActionError(caught));
      return null;
    } finally {
      setSaving(false);
    }
  }

  return { saving, status, error, save, clearStatus: () => setStatus(null) };
}

export const cardClass = 'flex flex-col gap-4 rounded-card bg-white p-6 shadow-card';
export const saveButtonClass =
  'rounded-[var(--radius-field)] bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:cursor-wait disabled:opacity-60';
export const secondaryButtonClass =
  'rounded-[var(--radius-field)] border border-navy px-4 py-2 text-sm font-bold text-navy hover:bg-navy-50 disabled:opacity-40';
export const iconButtonClass =
  'rounded-[var(--radius-field)] px-2 py-1 text-navy hover:bg-navy-50 disabled:opacity-30';

/** Pie de un paso: error, botón de guardar y estado. */
export function StepFooter({
  saving,
  status,
  error,
  label,
  savingLabel,
  onSave,
}: {
  saving: boolean;
  status: string | null;
  error: string | null;
  label: string;
  savingLabel: string;
  onSave: () => void;
}) {
  return (
    <>
      {error ? (
        <p
          role="alert"
          className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={saving}
          aria-busy={saving}
          onClick={onSave}
          className={saveButtonClass}
        >
          {saving ? savingLabel : label}
        </button>
        <p role="status" className="text-sm text-gray-600">
          {status}
        </p>
      </div>
    </>
  );
}
