import { PrismaMariaDb } from '@prisma/adapter-mariadb';

const DEFAULT_CONNECTION_LIMIT = 5;

/**
 * Crea el driver adapter de Prisma 7 para MySQL 8 / MariaDB a partir de DATABASE_URL.
 * El driver `mariadb` es compatible con ambos motores.
 *   - `connection_limit` (query string) limita el pool: los hostings compartidos tienen tope de conexiones.
 *   - `allowPublicKeyRetrieval` es necesario para la autenticación caching_sha2_password de MySQL 8.
 */
export const createPrismaAdapter = (databaseUrl: string): PrismaMariaDb => {
  const url = new URL(databaseUrl);
  const connectionLimit = Number(
    url.searchParams.get('connection_limit') ?? DEFAULT_CONNECTION_LIMIT,
  );

  return new PrismaMariaDb({
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, '')),
    connectionLimit: Number.isFinite(connectionLimit) ? connectionLimit : DEFAULT_CONNECTION_LIMIT,
    allowPublicKeyRetrieval: true,
    connectTimeout: 3000,
    acquireTimeout: 5000,
  });
};
