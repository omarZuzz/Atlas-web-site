import 'dotenv/config';
import { runDevSeed } from './database/run-dev-seed.js';

/** Datos de ejemplo de los catálogos para desarrollo: `npm run db:seed:dev`. Nunca en producción. */
runDevSeed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
