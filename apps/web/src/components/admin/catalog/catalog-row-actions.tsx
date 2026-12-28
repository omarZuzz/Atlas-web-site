'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';
import { catalogCopy } from '@/data/catalog-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { ConfirmDialog } from './confirm-dialog';

const copy = catalogCopy.actions;
const ignore = z.unknown();

const buttonClass =
  'rounded-[var(--radius-field)] px-3 py-1 text-sm transition disabled:cursor-wait disabled:opacity-60';

type Dialog =
  { kind: 'confirm' } | { kind: 'inUse'; message: string } | { kind: 'error'; message: string };

/**
 * Editar, activar/desactivar y eliminar un registro de catálogo. Si la API responde 409 al
 * eliminar (está en uso), ofrece desactivarlo en el mismo diálogo.
 */
export function CatalogRowActions({
  name,
  isActive,
  apiPath,
  editHref,
  onEdit,
}: {
  name: string;
  isActive: boolean;
  /** Ruta del registro en la API, p. ej. `/admin/regions/abc`. */
  apiPath: string;
  /** Ficha del registro en otra página… */
  editHref?: string;
  /** …o edición en la misma pantalla (p. ej. las categorías dentro del barco). */
  onEdit?: () => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<Dialog | null>(null);

  async function run(action: () => Promise<unknown>, onConflict?: (message: string) => void) {
    setBusy(true);
    try {
      await action();
      setDialog(null);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 401) {
        router.replace('/admin/login');
        return;
      }
      if (onConflict && error instanceof ApiClientError && error.status === 409) {
        onConflict(error.userMessage);
        return;
      }
      setDialog({ kind: 'error', message: adminActionError(error) });
    } finally {
      setBusy(false);
    }
  }

  const setActive = (value: boolean) =>
    run(() => apiClient.patch(`${apiPath}/active`, { schema: ignore, json: { isActive: value } }));

  const remove = () =>
    run(
      () => apiClient.delete(apiPath, { schema: ignore }),
      (message) => setDialog({ kind: 'inUse', message }),
    );

  return (
    <div className="flex flex-wrap justify-end gap-1">
      {editHref ? (
        <Link
          href={editHref}
          aria-label={copy.editLabel(name)}
          className={`${buttonClass} text-navy hover:bg-navy-50`}
        >
          {copy.edit}
        </Link>
      ) : null}
      {onEdit ? (
        <button
          type="button"
          aria-label={copy.editLabel(name)}
          onClick={onEdit}
          className={`${buttonClass} text-navy hover:bg-navy-50`}
        >
          {copy.edit}
        </button>
      ) : null}
      <button
        type="button"
        disabled={busy}
        aria-label={isActive ? copy.deactivateLabel(name) : copy.activateLabel(name)}
        onClick={() => void setActive(!isActive)}
        className={`${buttonClass} text-navy hover:bg-navy-50`}
      >
        {isActive ? copy.deactivate : copy.activate}
      </button>
      <button
        type="button"
        disabled={busy}
        aria-label={copy.deleteLabel(name)}
        onClick={() => setDialog({ kind: 'confirm' })}
        className={`${buttonClass} text-danger hover:bg-danger-soft`}
      >
        {copy.delete}
      </button>

      <ConfirmDialog
        open={dialog !== null}
        onClose={() => setDialog(null)}
        title={dialog?.kind === 'confirm' ? copy.confirmDeleteTitle(name) : copy.inUseTitle}
        actions={
          <>
            <button
              type="button"
              onClick={() => setDialog(null)}
              className={`${buttonClass} text-navy hover:bg-bg-soft`}
            >
              {copy.cancel}
            </button>
            {dialog?.kind === 'confirm' ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void remove()}
                className={`${buttonClass} bg-danger font-bold text-white`}
              >
                {copy.delete}
              </button>
            ) : null}
            {dialog?.kind === 'inUse' && isActive ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void setActive(false)}
                className={`${buttonClass} bg-navy font-bold text-white`}
              >
                {copy.deactivate}
              </button>
            ) : null}
          </>
        }
      >
        {dialog?.kind === 'confirm' ? <p>{copy.confirmDeleteBody}</p> : null}
        {dialog?.kind === 'inUse' ? (
          <>
            <p className="font-bold text-navy">{dialog.message}</p>
            <p className="mt-1">{copy.inUseHint}</p>
          </>
        ) : null}
        {dialog?.kind === 'error' ? (
          <p role="alert" className="text-danger">
            {dialog.message}
          </p>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
