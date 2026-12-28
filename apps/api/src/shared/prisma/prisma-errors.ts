import { Prisma } from '../../generated/prisma/client.js';
import { DuplicateEntryError, ReferencedEntryError } from '../persistence/persistence-errors.js';

const PRISMA_UNIQUE = 'P2002';
const PRISMA_FOREIGN_KEY = 'P2003';

const targetFields = (meta: Record<string, unknown> | undefined): string[] => {
  const target = meta?.target;
  if (Array.isArray(target)) return target.map(String);
  return typeof target === 'string' ? [target] : [];
};

/** Traduce las violaciones de unicidad y de llave foránea a errores de dominio; el resto sigue. */
export const translatePrismaError = (error: unknown): never => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === PRISMA_UNIQUE) throw new DuplicateEntryError(targetFields(error.meta));
    if (error.code === PRISMA_FOREIGN_KEY) throw new ReferencedEntryError();
  }
  throw error;
};
