import type { PermissionKey, RoleName } from '@atlas/shared';

/**
 * `soon`: sección aún sin construir; no se muestra en el menú (D-94). Al construirla, quita `soon`.
 * `roles` / `permissions`: si se indican, el ítem solo se muestra a quien tenga alguno de esos roles
 * o permisos. Es solo para ocultar: la API valida igual.
 */
export const adminNav: readonly {
  href: string;
  label: string;
  soon?: boolean;
  roles?: readonly RoleName[];
  permissions?: readonly [PermissionKey, ...PermissionKey[]];
}[] = [
  { href: '/admin', label: 'Resumen' },
  { href: '/admin', label: 'Reportes y métricas', soon: true },
  {
    href: '/admin/paquetes',
    label: 'Paquetes',
    permissions: ['packages.view', 'packages.create', 'packages.edit'],
  },
  {
    href: '/admin/pre-reservas',
    label: 'Pre-reservas',
    permissions: ['bookings.view'],
  },
  { href: '/admin', label: 'Destinos', soon: true },
  {
    href: '/admin/catalogos',
    label: 'Catálogos',
    permissions: ['catalogs.manage'],
  },
  { href: '/admin', label: 'Salidas y tarifas', soon: true },
  { href: '/admin', label: 'Promociones', soon: true },
  { href: '/admin', label: 'Reservas', soon: true },
  { href: '/admin', label: 'Partners y conexiones', soon: true },
  { href: '/admin/roles', label: 'Usuarios y roles', roles: ['ADMIN'] },
  {
    href: '/admin/configuracion/tipo-de-cambio',
    label: 'Tipo de cambio',
    permissions: ['settings.exchange'],
  },
  { href: '/admin', label: 'Auditoría', soon: true },
];

export const layoutCopy = {
  adminTitle: 'Panel administrador',
} as const;
