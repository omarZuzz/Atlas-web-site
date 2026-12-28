import type { Metadata } from 'next';
import { ApiRoutes, rolePermissionsMatrixSchema, type RolePermissionsMatrix } from '@atlas/shared';
import { RolePermissionsEditor } from '@/components/admin/roles/role-permissions-editor';
import { rolesCopy as copy } from '@/data/roles-copy';
import { adminApiGet } from '@/lib/admin-api';
import { ApiClientError } from '@/lib/api-client';

export const metadata: Metadata = { title: copy.metaTitle };

/** HU-CRU-51 · Permisos del módulo por rol. La API exige el rol Administrador. */
export default async function RolesPage() {
  let matrix: RolePermissionsMatrix | null = null;
  let message: string | null = null;
  try {
    matrix = await adminApiGet(ApiRoutes.adminRolePermissions, rolePermissionsMatrixSchema);
  } catch (error) {
    message =
      error instanceof ApiClientError && error.status === 403
        ? copy.errors.forbidden
        : copy.errors.load;
  }

  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-gold-deep">{copy.eyebrow}</p>
        <h1 className="font-serif text-4xl text-navy">{copy.title}</h1>
        <p className="max-w-3xl text-gray-600">{copy.intro}</p>
      </header>
      {matrix ? (
        <RolePermissionsEditor initial={matrix} />
      ) : (
        <div role="alert" className="rounded-card bg-white p-6 text-navy shadow-card">
          {message}
        </div>
      )}
    </section>
  );
}
