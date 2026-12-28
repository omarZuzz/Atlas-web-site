import { Module } from '@nestjs/common';
import { AuditService } from './application/audit.service.js';
import { ListEntityAuditUseCase } from './application/list-entity-audit.use-case.js';
import { AUDIT_REPOSITORY } from './domain/audit-entry.js';
import { PrismaAuditRepository } from './infrastructure/prisma-audit.repository.js';

/**
 * Bitácora de auditoría. Ver README.md.
 * Exporta `AuditService` (registrar) y `ListEntityAuditUseCase` (historial de una entidad).
 */
@Module({
  providers: [
    AuditService,
    ListEntityAuditUseCase,
    { provide: AUDIT_REPOSITORY, useClass: PrismaAuditRepository },
  ],
  exports: [AuditService, ListEntityAuditUseCase],
})
export class AuditModule {}
