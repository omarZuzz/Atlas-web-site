/** Navegación y textos de layout. TODO(contenido): validar con el cliente. */
export const publicNav = [
  { href: '/', label: 'Inicio' },
  { href: '/buscar', label: 'Buscar viajes' },
  { href: '/paquetes/punta-cana-todo-incluido', label: 'Paquetes' },
  { href: '/cruceros/caribe-occidental', label: 'Cruceros' },
] as const;

export const adminNav = [
  { href: '/admin', label: 'Resumen' },
  { href: '/admin', label: 'Reportes y métricas', soon: true },
  { href: '/admin', label: 'Paquetes', soon: true },
  { href: '/admin', label: 'Destinos', soon: true },
  { href: '/admin', label: 'Salidas y tarifas', soon: true },
  { href: '/admin', label: 'Promociones', soon: true },
  { href: '/admin', label: 'Reservas', soon: true },
  { href: '/admin', label: 'Partners y conexiones', soon: true },
  { href: '/admin', label: 'Usuarios y roles', soon: true },
  { href: '/admin', label: 'Auditoría', soon: true },
] as const;

export const layoutCopy = {
  headerCta: 'Cotizar viaje',
  footerLegal: 'Atlas Travel · Agencia de viajes en Chile',
  adminTitle: 'Panel administrador',
  placeholderNotice: 'Página de ejemplo: el contenido real llegará desde la API.',
  soonBadge: 'Pronto',
} as const;
