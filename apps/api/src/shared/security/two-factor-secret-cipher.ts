import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';

export const TWO_FACTOR_ENCRYPTION_KEY = Symbol('TWO_FACTOR_ENCRYPTION_KEY');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const VERSION = 'v1';

/**
 * Cifra y descifra los secretos TOTP (2FA) antes de guardarlos en `users.two_factor_secret`.
 * Formato almacenado: `v1:<iv>:<authTag>:<cifrado>` (base64url).
 * La generación y verificación de códigos TOTP se hará con `otplib` en el módulo auth.
 */
@Injectable()
export class TwoFactorSecretCipher {
  private readonly key: Buffer;

  constructor(@Inject(TWO_FACTOR_ENCRYPTION_KEY) hexKey: string) {
    this.key = Buffer.from(hexKey, 'hex');
    if (this.key.length !== 32) {
      throw new Error('TWO_FACTOR_ENCRYPTION_KEY debe tener 32 bytes (64 caracteres hex)');
    }
  }

  encrypt(plain: string): string {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.key, iv);
    const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
    return [VERSION, iv, cipher.getAuthTag(), encrypted]
      .map((part) => (typeof part === 'string' ? part : part.toString('base64url')))
      .join(':');
  }

  decrypt(stored: string): string {
    const [version, iv, tag, data] = stored.split(':');
    if (version !== VERSION || !iv || !tag || !data) {
      throw new Error('Formato de secreto 2FA inválido');
    }
    const decipher = createDecipheriv(ALGORITHM, this.key, Buffer.from(iv, 'base64url'));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([
      decipher.update(Buffer.from(data, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  }
}
