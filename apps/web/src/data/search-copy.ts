import type { CruiseType, PublicPackageSort } from '@atlas/shared';

const plural = (n: number, singular: string, pluralForm: string) =>
  `${n} ${n === 1 ? singular : pluralForm}`;

/** Buscador de cruceros `/buscar` (D-83). */
export const searchCopy = {
  metaTitle: 'Buscador de cruceros',
  metaDescription: 'Encuentra tu crucero por destino, mes de zarpe o naviera.',
  eyebrow: 'Salidas garantizadas',
  title: 'Buscador de cruceros',
  filtersLabel: 'Filtrar cruceros',
  region: { label: 'Destino', all: 'Todos los destinos' },
  month: { label: 'Mes de zarpe', all: 'Cualquier mes' },
  cruiseLine: { label: 'Naviera', all: 'Todas las navieras' },
  /** D-86 */
  cruiseType: {
    label: 'Tipo de crucero',
    all: 'Marítimos y fluviales',
    options: { MARITIME: 'Marítimo', RIVER: 'Fluvial' } satisfies Record<CruiseType, string>,
  },
  sort: {
    label: 'Ordenar por',
    options: {
      'next-departure': 'Salida más próxima',
      'price-asc': 'Menor precio',
      recent: 'Más recientes',
    } satisfies Record<PublicPackageSort, string>,
  },
  optionCount: (name: string, count: number) => `${name} (${count})`,
  submit: 'Buscar',
  clear: 'Limpiar filtros',
  count: (n: number) => plural(n, 'crucero encontrado', 'cruceros encontrados'),
  empty: {
    title: 'No encontramos cruceros con esos filtros',
    body: 'Prueba con otro destino, mes, naviera o tipo de crucero.',
  },
  none: {
    title: 'Aún no hay cruceros a la venta',
    body: 'Estamos preparando nuevas salidas. Escríbenos y te ayudamos a planificar tu viaje.',
  },
  outOfRange: 'Esta página ya no tiene cruceros.',
  firstPage: 'Ir a la primera página',
  unavailable: {
    title: 'El buscador no está disponible en este momento',
    body: 'Intenta de nuevo en unos minutos o escríbenos y te ayudamos a encontrar tu crucero.',
  },
  pagination: {
    label: 'Páginas de resultados',
    prev: 'Anterior',
    next: 'Siguiente',
    page: (n: number) => `Página ${n}`,
  },
} as const;
