import { Inject, Injectable, Logger } from '@nestjs/common';
import { AUDIT_REPOSITORY, type AuditEntry, type AuditRepository } from '../domain/audit-entry.js';

/**
 * Servicio público del módulo audit: el único punto por el que otros módulos escriben en la bitácora.
 * Un fallo al auditar se registra en el log pero no interrumpe la acción del usuario.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(@Inject(AUDIT_REPOSITORY) private readonly repository: AuditRepository) {}

  async record(entry: AuditEntry): Promise<void> {
    try {
      await this.repository.save(entry);
    } catch (error) {
      this.logger.error(
        `No se pudo registrar la auditoría ${entry.action}: ${(error as Error).message}`,
      );
    }
  }
}
