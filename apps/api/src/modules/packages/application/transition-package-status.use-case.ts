import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  findTransition,
  PackageStatus,
  type PackageExpiredReason,
  type StatusActor,
} from '../domain/package-status.js';
import {
  PACKAGE_STATUS_REPOSITORY,
  type PackageStatusRepository,
  type PackageStatusTransition,
} from '../domain/package-status.repository.js';
import {
  WEB_REVALIDATOR,
  type WebRevalidator,
} from '../../../shared/web-revalidation/web-revalidator.js';
import { PACKAGE_MESSAGES, SYSTEM_EXPIRED_REASONS } from './package-messages.js';

export interface TransitionPackageStatusCommand {
  packageId: string;
  to: PackageStatus;
  actor: StatusActor;
  /** Motivo del cambio (obligatorio al desactivar un paquete publicado). Máx. 255. */
  reason?: string | null;
  /** Solo para vencimientos del Sistema. Por defecto, fecha límite cumplida. */
  expiredReason?: PackageExpiredReason;
  ip?: string | null;
  userAgent?: string | null;
}

export interface TransitionPackageStatusResult {
  packageId: string;
  from: PackageStatus;
  to: PackageStatus;
}

const REASON_MAX_LENGTH = 255;

/**
 * Punto único de cambio de estado de un paquete (CONTEXTO, D-17, D-22).
 * Valida la transición y quién la hace, actualiza `packages` y guarda `package_status_changes`
 * en una transacción, registra la auditoría y, si el paquete entra o sale del sitio,
 * revalida su ficha pública (D-12).
 *
 * Pendiente (módulos 04 a 08): exigir que el paquete esté completo antes de publicar y, al
 * reactivar un vencido, al menos una salida activa (HU-CRU-33).
 */
@Injectable()
export class TransitionPackageStatusUseCase {
  constructor(
    @Inject(PACKAGE_STATUS_REPOSITORY) private readonly repository: PackageStatusRepository,
    @Inject(WEB_REVALIDATOR) private readonly revalidator: WebRevalidator,
    private readonly audit: AuditService,
  ) {}

  async execute(
    command: TransitionPackageStatusCommand,
    now: Date = new Date(),
  ): Promise<TransitionPackageStatusResult> {
    const current = await this.repository.findForTransition(command.packageId);
    if (!current) throw new NotFoundException(PACKAGE_MESSAGES.notFound);

    const from = current.status;
    const { to, actor } = command;
    if (from === to) throw new UnprocessableEntityException(PACKAGE_MESSAGES.sameStatus(from));

    const rule = findTransition(from, to);
    if (!rule) {
      throw new UnprocessableEntityException(PACKAGE_MESSAGES.transitionNotAllowed(from, to));
    }

    if (actor.type === 'USER') {
      if (rule.permission === null) {
        throw new UnprocessableEntityException(PACKAGE_MESSAGES.systemOnly);
      }
      if (!actor.permissions.includes(rule.permission)) {
        throw new ForbiddenException(PACKAGE_MESSAGES.forbidden);
      }
    }

    const expiredReason = command.expiredReason ?? 'DEADLINE_REACHED';
    const reason =
      command.reason?.trim().slice(0, REASON_MAX_LENGTH) ||
      (to === PackageStatus.EXPIRED && actor.type === 'SYSTEM'
        ? SYSTEM_EXPIRED_REASONS[expiredReason]
        : null);
    if (rule.requiresReason && actor.type === 'USER' && !reason) {
      throw new UnprocessableEntityException(PACKAGE_MESSAGES.reasonRequired);
    }

    if (to === PackageStatus.PUBLISHED) {
      // Igual que el CHECK packages_published_deadline_chk, con un mensaje claro (HU-CRU-30).
      if (!current.saleDeadlineAt) {
        throw new UnprocessableEntityException(PACKAGE_MESSAGES.deadlineRequired);
      }
      if (current.saleDeadlineAt <= now) {
        throw new UnprocessableEntityException(PACKAGE_MESSAGES.deadlinePast);
      }
    }

    const userId = actor.type === 'USER' ? actor.userId : null;
    const transition: PackageStatusTransition = {
      packageId: current.id,
      from,
      to,
      triggeredBy: actor.type,
      userId,
      reason,
      at: now,
      fields: { ...this.fieldsFor(from, to, now, expiredReason), updatedById: userId ?? undefined },
    };

    const applied = await this.repository.applyTransition(transition);
    if (!applied) throw new ConflictException(PACKAGE_MESSAGES.conflict);

    await this.audit.record({
      userId,
      action: 'package.status.update',
      entity: 'packages',
      entityId: current.id,
      before: { status: from },
      after: { status: to, reason, triggeredBy: actor.type },
      ip: command.ip ?? null,
      userAgent: command.userAgent ?? null,
    });

    if (from === PackageStatus.PUBLISHED || to === PackageStatus.PUBLISHED) {
      await this.revalidator.revalidatePackage(current.slug);
    }

    return { packageId: current.id, from, to };
  }

  private fieldsFor(
    from: PackageStatus,
    to: PackageStatus,
    now: Date,
    expiredReason: PackageExpiredReason,
  ): PackageStatusTransition['fields'] {
    switch (to) {
      case PackageStatus.PUBLISHED:
        return { publishedAt: now, expiredAt: null, expiredReason: null };
      case PackageStatus.EXPIRED:
        return { expiredAt: now, expiredReason };
      case PackageStatus.TRASHED:
        return { trashedAt: now };
      default:
        // Restaurar desde la papelera vuelve a Inactivo y quita la fecha de borrado (D-18).
        return from === PackageStatus.TRASHED ? { trashedAt: null } : {};
    }
  }
}
