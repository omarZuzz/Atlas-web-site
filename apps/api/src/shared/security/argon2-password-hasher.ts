import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { argon2id, argon2Verify } from 'hash-wasm';
import type { PasswordHasher } from './password-hasher.js';

/**
 * argon2id con los parámetros recomendados por OWASP (19 MiB, 2 iteraciones).
 * Se usa `hash-wasm` (WebAssembly) y no la librería nativa `argon2`: sus binarios exigen
 * GLIBC 2.34 y el servidor de Hostinger tiene una versión anterior. El formato PHC
 * (`$argon2id$v=19$m=19456,t=2,p=1$…`) es el mismo, así que los hashes son intercambiables.
 */
export const ARGON2_OPTIONS = {
  memorySize: 19456,
  iterations: 2,
  parallelism: 1,
  hashLength: 32,
} as const;

const SALT_BYTES = 16;

/** Hash argon2id en formato PHC, listo para guardar en la base. */
export function hashPassword(plain: string): Promise<string> {
  return argon2id({
    ...ARGON2_OPTIONS,
    password: plain,
    salt: randomBytes(SALT_BYTES),
    outputType: 'encoded',
  });
}

/** `false` si la clave no coincide o el hash no es válido. */
export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2Verify({ password: plain, hash });
  } catch {
    return false;
  }
}

@Injectable()
export class Argon2PasswordHasher implements PasswordHasher {
  hash(plain: string): Promise<string> {
    return hashPassword(plain);
  }

  verify(hash: string, plain: string): Promise<boolean> {
    return verifyPassword(hash, plain);
  }
}
