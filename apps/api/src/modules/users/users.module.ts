import { Module } from '@nestjs/common';
import { UserAccountsService } from './application/user-accounts.service.js';
import { USER_ACCOUNT_REPOSITORY } from './domain/user-account.js';
import { PrismaUserAccountRepository } from './infrastructure/prisma-user-account.repository.js';

/**
 * Módulo users. Ver README.md.
 * TODO(users): CRUD del equipo interno (HU-USR-01 a 06).
 */
@Module({
  providers: [
    UserAccountsService,
    { provide: USER_ACCOUNT_REPOSITORY, useClass: PrismaUserAccountRepository },
  ],
  exports: [UserAccountsService],
})
export class UsersModule {}
