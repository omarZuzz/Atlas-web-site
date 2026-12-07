import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Token de inyección con la versión de la app (tomada de package.json). */
export const APP_VERSION = Symbol('APP_VERSION');

/**
 * Lee la versión del package.json de la app. Passenger (cPanel) arranca la app
 * con el directorio de la aplicación como cwd, igual que `npm run` en desarrollo.
 */
export const readAppVersion = (cwd: string = process.cwd()): string => {
  try {
    const pkg = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8')) as {
      version?: unknown;
    };
    return typeof pkg.version === 'string' ? pkg.version : '0.0.0';
  } catch {
    return '0.0.0';
  }
};
