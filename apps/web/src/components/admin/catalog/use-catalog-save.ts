'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient, ApiClientError } from '@/lib/api-client';

/** POST (nuevo) o PUT (edición) y vuelta al listado (o a donde indique `redirectTo`). */
const savedSchema = z.object({ id: z.string() });

export function useCatalogSave({
  apiPath,
  id,
  listHref,
  redirectTo,
}: {
  /** Ruta de la colección en la API, p. ej. `/admin/regions`. */
  apiPath: string;
  id?: string;
  listHref: string;
  /** Destino tras guardar, con el id del registro (p. ej. la ficha para seguir editando). */
  redirectTo?: (id: string) => string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(body: unknown) {
    setSaving(true);
    setError(null);
    try {
      const options = { schema: savedSchema, json: body };
      const saved = await (id
        ? apiClient.put(`${apiPath}/${id}`, options)
        : apiClient.post(apiPath, options));
      router.push(redirectTo ? redirectTo(saved.id) : listHref);
      router.refresh();
    } catch (caught) {
      if (caught instanceof ApiClientError && caught.status === 401) {
        router.replace(`/admin/login?next=${encodeURIComponent(listHref)}`);
        return;
      }
      setError(adminActionError(caught));
      setSaving(false);
    }
  }

  return { save, saving, error };
}
