import { createHash, randomBytes } from 'node:crypto';

/** Token de sesión: 256 bits aleatorios en base64url (RNF-02). Solo viaja en la cookie. */
export const generateSessionToken = (): string => randomBytes(32).toString('base64url');

/** Identificador guardado en base de datos: SHA-256 del token, en hexadecimal (64 caracteres). */
export const hashSessionToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
