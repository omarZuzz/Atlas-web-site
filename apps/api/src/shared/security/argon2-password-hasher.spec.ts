import { Argon2PasswordHasher, hashPassword, verifyPassword } from './argon2-password-hasher.js';

// Hash generado con la librería nativa `argon2` (mismos parámetros) para la clave "Clave-Segura-123".
const NATIVE_ARGON2_HASH =
  '$argon2id$v=19$m=19456,t=2,p=1$0jZhl8Qyc3sVjbcfBNOi6w$NIEzAuvpRp5OLVAHhn43VSmOu86tx1zuFks5Ph8FdYs';

describe('Argon2PasswordHasher', () => {
  const hasher = new Argon2PasswordHasher();

  it('genera un hash argon2id en formato PHC que se verifica', async () => {
    const hash = await hasher.hash('Clave-Segura-123');
    expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    await expect(hasher.verify(hash, 'Clave-Segura-123')).resolves.toBe(true);
  });

  it('usa una sal distinta en cada hash', async () => {
    expect(await hashPassword('igual')).not.toBe(await hashPassword('igual'));
  });

  it('rechaza una clave incorrecta', async () => {
    const hash = await hasher.hash('Clave-Segura-123');
    await expect(hasher.verify(hash, 'otra-clave')).resolves.toBe(false);
  });

  it('verifica hashes generados con la librería nativa argon2', async () => {
    await expect(verifyPassword(NATIVE_ARGON2_HASH, 'Clave-Segura-123')).resolves.toBe(true);
    await expect(verifyPassword(NATIVE_ARGON2_HASH, 'otra-clave')).resolves.toBe(false);
  });

  it('devuelve false con un hash inválido en vez de lanzar', async () => {
    await expect(verifyPassword('no-es-un-hash', 'x')).resolves.toBe(false);
  });
});
