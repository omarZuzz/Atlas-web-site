import { Inject, Injectable, Logger } from '@nestjs/common';
import { AUDIT_REPOSITORY, type AuditEntry, type AuditRepository } from '../domain/audit-entry.js';
import { redactSensitive } from '../domain/redact-sensitive.js';

/**
 * Servicio público del módulo audit: el único punto por el que otros módulos escriben en la bitácora.
 * Un fallo al auditar se registra en el log pero no interrumpe la acción del usuario (D-16).
 * Antes de guardar oculta los datos sensibles de `before` y `after`.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(@Inject(AUDIT_REPOSITORY) private readonly repository: AuditRepository) {}

  async record(entry: AuditEntry): Promise<void> {
    try {
      await this.repository.save({
        ...entry,
        before: entry.before ? redactSensitive(entry.before) : entry.before,
        after: entry.after ? redactSensitive(entry.after) : entry.after,
      });
    } catch (error) {
      this.logger.error(
        `No se pudo registrar la auditoría ${entry.action}: ${(error as Error).message}`,
      );
    }
  }
}
