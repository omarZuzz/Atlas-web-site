import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.schema.js';
import { Argon2PasswordHasher } from './argon2-password-hasher.js';
import { PASSWORD_HASHER } from './password-hasher.js';
import { TWO_FACTOR_ENCRYPTION_KEY, TwoFactorSecretCipher } from './two-factor-secret-cipher.js';

/**
 * Piezas de seguridad compartidas: hash de contraseñas (argon2id) y cifrado de secretos 2FA.
 * Las sesiones del panel las gestiona el módulo `auth`.
 */
@Global()
@Module({
  providers: [
    { provide: PASSWORD_HASHER, useClass: Argon2PasswordHasher },
    {
      provide: TWO_FACTOR_ENCRYPTION_KEY,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        config.get('TWO_FACTOR_ENCRYPTION_KEY', { infer: true }),
    },
    TwoFactorSecretCipher,
  ],
  exports: [PASSWORD_HASHER, TwoFactorSecretCipher],
})
export class SecurityModule {}
