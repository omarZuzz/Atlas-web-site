import 'dotenv/config';
import { runCreateUser } from './database/create-user.js';

/**
 * Crea o restablece un usuario del panel desde la consola.
 *   Desarrollo:        npm run user:create
 *   Producción (SSH):  node dist/create-user.js --email ana@atlastravel.cl --name "Ana" --role ADMIN
 */
runCreateUser(process.argv.slice(2)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
