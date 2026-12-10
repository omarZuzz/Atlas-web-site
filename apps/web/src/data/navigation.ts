import type { PermissionKey, RoleName } from '@atlas/shared';

/** Navegación y textos de layout. TODO(contenido): validar con el cliente. */
export const publicNav = [
  { href: '/', label: 'Inicio' },
  { href: '/buscar', label: 'Buscar viajes' },
  { href: '/paquetes/punta-cana-todo-incluido', label: 'Paquetes' },
  { href: '/cruceros/caribe-occidental', label: 'Cruceros' },
] as const;

/**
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
  headerCta: 'Cotizar viaje',
  footerLegal: 'Atlas Travel · Agencia de viajes en Chile',
  adminTitle: 'Panel administrador',
  placeholderNotice: 'Página de ejemplo: el contenido real llegará desde la API.',
  soonBadge: 'Pronto',
} as const;
