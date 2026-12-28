import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * Configuración de Prisma 7. La URL de la base sale de DATABASE_URL
 * (archivo .env en desarrollo, variables de entorno de la Web App en Hostinger).
 * Se lee con process.env y no con env(): `prisma generate` no necesita la base, y así el
 * postinstall del monorepo no falla donde DATABASE_URL no existe (p. ej. la Web App de la web).
 * `prisma migrate deploy` sí la exige y falla con un error claro si falta.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
