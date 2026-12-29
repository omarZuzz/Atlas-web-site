// Configuración de Next.js en JavaScript (ESM) y no en TypeScript: así Next no necesita el
// compilador SWC para leerla. En Hostinger (CloudLinux 8, GLIBC 2.28) el SWC nativo no carga y
// Next cae a la versión WebAssembly, que trata next.config.ts como módulo ES sin `__dirname`.

const isDev = process.env.NODE_ENV !== 'production';
const apiOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL ?? '').origin;
  } catch {
    return '';
  }
})();

/**
 * CSP básica. Next.js necesita 'unsafe-inline' para sus scripts de hidratación
 * (TODO: migrar a nonces vía middleware cuando el sitio esté en producción).
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  // La API sirve los archivos de la biblioteca (en desarrollo, http://localhost:3001).
  `img-src 'self' data: blob: https:${apiOrigin ? ` ${apiOrigin}` : ''}`,
  "font-src 'self' data:",
  `connect-src 'self'${apiOrigin ? ` ${apiOrigin}` : ''}${isDev ? ' ws:' : ''}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Sin optimización de imágenes en el servidor: no consume CPU del hosting compartido.
  // TODO: si se usa un CDN de imágenes, reemplazar por un `loaderFile`.
  images: { unoptimized: true },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
