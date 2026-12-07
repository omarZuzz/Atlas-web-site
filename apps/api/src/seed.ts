import 'dotenv/config';
import { runSeed } from './database/run-seed.js';

/**
 * Entrada del seed compilada a `dist/seed.js` para producción (cPanel, por SSH):
 *   node dist/seed.js
 * En desarrollo se usa `npm run db:seed` (prisma/seed.ts con tsx).
 */
runSeed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
