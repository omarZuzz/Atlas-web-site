/**
 * Datos de MUESTRA para las páginas de ejemplo (ISR) mientras no existan los módulos
 * packages/destinations en la API. TODO(api): reemplazar por apiClient + esquemas de @atlas/shared.
 * TODO(contenido): precios e itinerarios son ilustrativos, no son ofertas reales.
 */
export interface SamplePackage {
  slug: string;
  kind: 'package' | 'cruise';
  title: string;
  destination: string;
  summary: string;
  nights: number;
  priceFromUsd: number;
  itinerary: { day: number; title: string }[];
  includes: string[];
}

export const samplePackages: SamplePackage[] = [
  {
    slug: 'punta-cana-todo-incluido',
    kind: 'package',
    title: 'Punta Cana todo incluido',
    destination: 'Punta Cana, República Dominicana',
    summary: 'Paquete de ejemplo para validar la ficha de paquete con regeneración estática (ISR).',
    nights: 7,
    priceFromUsd: 1048,
    itinerary: [
      { day: 1, title: 'Llegada y traslado al hotel' },
      { day: 2, title: 'Día libre en la playa' },
      { day: 8, title: 'Traslado al aeropuerto' },
    ],
    includes: [
      'Vuelo ida y vuelta',
      'Traslados',
      'Alojamiento todo incluido',
      'Asistencia en viaje',
    ],
  },
  {
    slug: 'caribe-occidental',
    kind: 'cruise',
    title: 'Crucero Caribe occidental',
    destination: 'Miami, Cozumel y Gran Caimán',
    summary: 'Crucero de ejemplo para validar la ficha de crucero.',
    nights: 6,
    priceFromUsd: 890,
    itinerary: [
      { day: 1, title: 'Embarque en Miami' },
      { day: 3, title: 'Cozumel' },
      { day: 7, title: 'Desembarque en Miami' },
    ],
    includes: ['Cabina interior', 'Pensión completa a bordo', 'Tasas portuarias'],
  },
];

export const findSample = (kind: SamplePackage['kind'], slug: string) =>
  samplePackages.find((item) => item.kind === kind && item.slug === slug);
