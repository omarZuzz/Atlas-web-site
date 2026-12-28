import Link from 'next/link';
import { catalogCopy } from '@/data/catalog-copy';

const copy = catalogCopy.form;

/** Botones Guardar / Cancelar y error general de un formulario del panel. */
export function FormActions({
  saving,
  cancelHref,
  error,
}: {
  saving: boolean;
  cancelHref: string;
  error: string | null;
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
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={saving}
          aria-busy={saving}
          className="rounded-[var(--radius-field)] bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:cursor-wait disabled:opacity-60"
        >
          {saving ? copy.saving : copy.save}
        </button>
        <Link
          href={cancelHref}
          className="rounded-[var(--radius-field)] px-4 py-2 text-sm text-navy hover:bg-bg-soft"
        >
          {copy.cancel}
        </Link>
      </div>
    </>
  );
}
