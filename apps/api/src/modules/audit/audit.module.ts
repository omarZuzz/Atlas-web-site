import { Module } from '@nestjs/common';
import { AuditService } from './application/audit.service.js';
import { AUDIT_REPOSITORY } from './domain/audit-entry.js';
import { PrismaAuditRepository } from './infrastructure/prisma-audit.repository.js';

/** Bitácora de auditoría. Ver README.md. Exporta `AuditService` para los demás módulos. */
@Module({
  providers: [AuditService, { provide: AUDIT_REPOSITORY, useClass: PrismaAuditRepository }],
  exports: [AuditService],
})
export class AuditModule {}
