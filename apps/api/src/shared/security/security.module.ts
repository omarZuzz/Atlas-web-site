import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import type { Env } from '../../config/env.schema.js';
import { Argon2PasswordHasher } from './argon2-password-hasher.js';
import { PASSWORD_HASHER } from './password-hasher.js';
import { TWO_FACTOR_ENCRYPTION_KEY, TwoFactorSecretCipher } from './two-factor-secret-cipher.js';

/**
 * Piezas de seguridad compartidas: JWT (access token), hash de contraseñas y cifrado 2FA.
 * Los endpoints de login, refresh y 2FA los implementará el módulo `auth`.
 */
@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_ACCESS_SECRET', { infer: true }),
        signOptions: {
          expiresIn: config.get('JWT_ACCESS_TTL', { infer: true }),
          algorithm: 'HS256',
        },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
  ],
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
  exports: [JwtModule, PASSWORD_HASHER, TwoFactorSecretCipher],
})
export class SecurityModule {}
