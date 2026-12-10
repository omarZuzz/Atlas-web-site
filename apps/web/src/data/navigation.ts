import type { RoleName } from '@atlas/shared';

/** Navegación y textos de layout. TODO(contenido): validar con el cliente. */
export const publicNav = [
  { href: '/', label: 'Inicio' },
  { href: '/buscar', label: 'Buscar viajes' },
  { href: '/paquetes/punta-cana-todo-incluido', label: 'Paquetes' },
  { href: '/cruceros/caribe-occidental', label: 'Cruceros' },
] as const;

/** `roles`: si se indica, el ítem solo se muestra a esos roles (la API valida igual). */
export const adminNav: readonly {
  href: string;
  label: string;
  soon?: boolean;
  roles?: readonly RoleName[];
}[] = [
  { href: '/admin', label: 'Resumen' },
  { href: '/admin', label: 'Reportes y métricas', soon: true },
  { href: '/admin', label: 'Paquetes', soon: true },
  { href: '/admin', label: 'Destinos', soon: true },
  { href: '/admin', label: 'Salidas y tarifas', soon: true },
  { href: '/admin', label: 'Promociones', soon: true },
  { href: '/admin', label: 'Reservas', soon: true },
  { href: '/admin', label: 'Partners y conexiones', soon: true },
  { href: '/admin/roles', label: 'Usuarios y roles', roles: ['ADMIN'] },
  { href: '/admin', label: 'Auditoría', soon: true },
];

export const layoutCopy = {
  headerCta: 'Cotizar viaje',
  footerLegal: 'Atlas Travel · Agencia de viajes en Chile',
  adminTitle: 'Panel administrador',
  placeholderNotice: 'Página de ejemplo: el contenido real llegará desde la API.',
  soonBadge: 'Pronto',
} as const;
