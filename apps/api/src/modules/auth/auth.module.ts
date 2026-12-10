import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.schema.js';
import { AuditModule } from '../audit/audit.module.js';
import { RolesModule } from '../roles/roles.module.js';
import { UsersModule } from '../users/users.module.js';
import { ChangePasswordUseCase } from './application/change-password.use-case.js';
import { GetSessionProfileUseCase } from './application/get-session-profile.use-case.js';
import { LoginUseCase } from './application/login.use-case.js';
import { LogoutUseCase } from './application/logout.use-case.js';
import { ValidateSessionUseCase } from './application/validate-session.use-case.js';
import { AUTH_POLICY, type AuthPolicy } from './domain/auth-policy.js';
import { LOGIN_ATTEMPT_REPOSITORY } from './domain/login-attempt.js';
import { SESSION_REPOSITORY } from './domain/session.js';
import { PrismaLoginAttemptRepository } from './infrastructure/prisma-login-attempt.repository.js';
import { PrismaSessionRepository } from './infrastructure/prisma-session.repository.js';
import { AdminAuthController } from './interface/admin-auth.controller.js';
import { SessionAuthGuard } from './interface/session-auth.guard.js';
import { SessionCookie } from './interface/session-cookie.js';

/**
 * Autenticación del panel con sesiones en base de datos. Ver README.md.
 * Exporta `SessionAuthGuard`, que AppModule registra como guard global.
 */
@Module({
  imports: [UsersModule, RolesModule, AuditModule],
  controllers: [AdminAuthController],
  providers: [
    LoginUseCase,
    LogoutUseCase,
    ChangePasswordUseCase,
    GetSessionProfileUseCase,
    ValidateSessionUseCase,
    SessionCookie,
    SessionAuthGuard,
    { provide: SESSION_REPOSITORY, useClass: PrismaSessionRepository },
    { provide: LOGIN_ATTEMPT_REPOSITORY, useClass: PrismaLoginAttemptRepository },
    {
      provide: AUTH_POLICY,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): AuthPolicy => ({
        idleTtlAdmin: config.get('SESSION_IDLE_TTL_ADMIN', { infer: true }),
        idleTtl: config.get('SESSION_IDLE_TTL', { infer: true }),
        absoluteTtl: config.get('SESSION_ABSOLUTE_TTL', { infer: true }),
        rememberTtl: config.get('SESSION_REMEMBER_TTL', { infer: true }),
        maxFailedAttempts: config.get('LOGIN_MAX_FAILED_ATTEMPTS', { infer: true }),
        lockWindow: config.get('LOGIN_LOCK_WINDOW', { infer: true }),
        lockDuration: config.get('LOGIN_LOCK_DURATION', { infer: true }),
      }),
    },
  ],
  exports: [SessionAuthGuard, ValidateSessionUseCase, SessionCookie],
})
export class AuthModule {}
