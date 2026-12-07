/** Datos generales del sitio. Los textos del sitio viven en src/data, no en los componentes. */
export const siteConfig = {
  name: 'Atlas Travel',
  description:
    'Atlas Travel: paquetes turísticos, cruceros y experiencias de lujo. Distribuidor oficial autorizado Palace Resort.',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
} as const;
