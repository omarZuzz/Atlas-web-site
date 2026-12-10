'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ApiRoutes, rolePermissionsMatrixSchema, type RolePermissionsMatrix } from '@atlas/shared';
import { sessionCopy } from '@/data/admin-auth-copy';
import { rolesCopy as copy } from '@/data/roles-copy';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { changedRoles, toDraft, togglePermission } from './role-permissions-state';

const errorMessage = (error: unknown): string => {
  if (!(error instanceof ApiClientError)) return copy.errors.generic;
  if (error.status === 0) return copy.errors.network;
  if (error.status === 403) return copy.errors.forbidden;
  if (error.status === 400 || error.status === 422) return error.userMessage;
  return copy.errors.generic;
};

/**
 * HU-CRU-51 · criterios 3 y 4: matriz de permisos por rol. El Administrador queda fijo (D-21).
 * Guarda solo los roles que cambiaron; la API valida, audita y devuelve la matriz vigente.
 */
export function RolePermissionsEditor({ initial }: { initial: RolePermissionsMatrix }) {
  const router = useRouter();
  const [matrix, setMatrix] = useState(initial);
  const [draft, setDraft] = useState(() => toDraft(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const pending = changedRoles(matrix, draft);
  const dirty = pending.length > 0;

  // RNF-CRU-18: avisa antes de salir con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      let latest = matrix;
      for (const change of pending) {
        latest = await apiClient.put(ApiRoutes.adminRolePermissions, {
          schema: rolePermissionsMatrixSchema,
          json: change,
        });
      }
      setMatrix(latest);
      setDraft(toDraft(latest));
      setSaved(true);
      router.refresh();
    } catch (caught) {
      if (caught instanceof ApiClientError && caught.status === 401) {
        router.replace('/admin/login?next=/admin/roles');
        return;
      }
      setError(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  const permissionOrder = new Set(matrix.permissions.map((permission) => permission.key));

  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      ) : null}
      <p role="status" className={saved ? 'text-sm font-bold text-navy' : 'sr-only'}>
        {saved ? copy.saved : ''}
      </p>

      <div className="overflow-x-auto rounded-card bg-white shadow-card">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <caption className="sr-only">{copy.title}</caption>
          <thead>
            <tr className="border-b border-gray-200 text-left">
              <th scope="col" className="px-6 py-4 font-bold text-navy">
                {copy.permissionColumn}
              </th>
              {matrix.roles.map((role) => (
                <th key={role.name} scope="col" className="w-36 px-4 py-4 text-center">
                  <span className="block font-bold text-navy">
                    {sessionCopy.roleLabels[role.name]}
                  </span>
                  {role.locked ? (
                    <span className="mt-1 inline-block rounded-pill bg-navy-50 px-2 text-[10px] font-bold uppercase text-navy">
                      {copy.lockedBadge}
                    </span>
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          {copy.groups.map((group) => (
            <tbody key={group.title}>
              <tr className="bg-bg-soft">
                <th
                  scope="colgroup"
                  colSpan={matrix.roles.length + 1}
                  className="px-6 py-2 text-left text-xs font-bold uppercase tracking-wide text-gray-600"
                >
                  {group.title}
                </th>
              </tr>
              {group.keys
                .filter((key) => permissionOrder.has(key))
                .map((key) => (
                  <tr key={key} className="border-b border-gray-200 last:border-b-0">
                    <th scope="row" className="px-6 py-3 text-left font-normal text-navy">
                      {copy.permissionLabels[key]}
                    </th>
                    {matrix.roles.map((role) => {
                      const checked = role.locked
                        ? role.permissions.includes(key)
                        : (draft[role.name] ?? []).includes(key);
                      return (
                        <td key={role.name} className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={role.locked || saving}
                            onChange={() => {
                              setSaved(false);
                              setDraft((current) => togglePermission(current, role.name, key));
                            }}
                            aria-label={copy.toggleLabel(
                              copy.permissionLabels[key],
                              sessionCopy.roleLabels[role.name],
                            )}
                            className="size-5 cursor-pointer accent-navy disabled:cursor-not-allowed disabled:opacity-60"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
            </tbody>
          ))}
        </table>
      </div>

      <p className="text-xs text-gray-600">{copy.lockedHint}</p>

      {dirty ? (
        <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-card bg-navy px-6 py-4 text-white shadow-panel">
          <p className="text-sm">{copy.pendingChanges(pending.length)}</p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setDraft(toDraft(matrix));
                setError(null);
              }}
              className="rounded-[var(--radius-field)] px-4 py-2 text-sm text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-60"
            >
              {copy.discard}
            </button>
            <button
              type="button"
              disabled={saving}
              aria-busy={saving}
              onClick={() => void save()}
              className="rounded-[var(--radius-field)] bg-gold-bright px-5 py-2 text-sm font-bold text-navy transition hover:bg-gold-light disabled:cursor-wait disabled:opacity-70"
            >
              {saving ? copy.saving : copy.save}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
