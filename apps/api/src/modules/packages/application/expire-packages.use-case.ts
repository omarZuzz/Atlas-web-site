import { HttpException, Inject, Injectable } from '@nestjs/common';
import { toBusinessDate } from '@atlas/shared';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  WEB_REVALIDATOR,
  type WebRevalidator,
} from '../../../shared/web-revalidation/web-revalidator.js';
import { PACKAGE_REPOSITORY, type PackageRepository } from '../domain/package.js';
import { packagePublishIssues } from '../domain/package-publish.js';
import { PackageStatus, type PackageExpiredReason } from '../domain/package-status.js';
import { SCHEDULED_PUBLISH_REASON } from './package-messages.js';
import { TransitionPackageStatusUseCase } from './transition-package-status.use-case.js';

export interface ExpirePackagesResult {
  /** Programados que se publicaron al llegar su "Publicar desde". */
  published: number;
  /** Programados que siguen Inactivos porque les falta algo (D-73). */
  notReady: number;
  departuresExpired: number;
  expiredByDeadline: number;
  expiredWithoutDepartures: number;
}

/**
 * HU-CRU-31 (y HU-CRU-30 · criterio 3) · Tarea `expire-packages`, cada 15 minutos. Idempotente:
 * cada paso solo toma lo que aún está pendiente, así que correrla dos veces no duplica nada.
 * Todo cambio de estado pasa por el punto único con el Sistema como origen.
 */
@Injectable()
export class ExpirePackagesUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly transition: TransitionPackageStatusUseCase,
    @Inject(WEB_REVALIDATOR) private readonly revalidator: WebRevalidator,
    private readonly audit: AuditService,
  ) {}

  async execute(now: Date = new Date()): Promise<ExpirePackagesResult> {
    const today = toBusinessDate(now);
    const result: ExpirePackagesResult = {
      published: 0,
      notReady: 0,
      departuresExpired: 0,
      expiredByDeadline: 0,
      expiredWithoutDepartures: 0,
    };

    // 1. Publicar los programados que están completos.
    const notReadyTitles: string[] = [];
    for (const id of await this.packages.findDueForPublishing(now)) {
      const pkg = await this.packages.findById(id);
      if (!pkg) continue;
      if (packagePublishIssues(pkg, now).length > 0) {
        result.notReady += 1;
        notReadyTitles.push(pkg.title);
        continue;
      }
      if (await this.change(id, PackageStatus.PUBLISHED, now, SCHEDULED_PUBLISH_REASON)) {
        result.published += 1;
      }
    }

    // 2. Salidas que ya zarparon o cerraron su venta; se recalcula el precio "desde".
    const touched = await this.packages.expireDepartures(now, today);
    result.departuresExpired = touched.length;
    for (const id of touched) {
      await this.packages.recalculatePricing(id, today);
      const pkg = await this.packages.findById(id);
      if (pkg?.status === PackageStatus.PUBLISHED)
        await this.revalidator.revalidatePackage(pkg.slug);
    }

    // 3 y 4. Publicados con la fecha límite cumplida o sin salidas a la venta.
    for (const { id, reason } of await this.packages.findPublishedToExpire(now, today)) {
      if (!(await this.change(id, PackageStatus.EXPIRED, now, null, reason))) continue;
      if (reason === 'DEADLINE_REACHED') result.expiredByDeadline += 1;
      else result.expiredWithoutDepartures += 1;
    }

    await this.audit.record({
      userId: null,
      action: 'cron.expire-packages',
      entity: 'packages',
      entityId: null,
      before: null,
      after: { ...result, notReadyTitles },
      ip: null,
      userAgent: null,
    });
    return result;
  }

  /** Un paquete que cambió mientras corría la tarea se deja para la próxima ejecución. */
  private async change(
    packageId: string,
    to: PackageStatus,
    now: Date,
    reason: string | null,
    expiredReason?: PackageExpiredReason,
  ): Promise<boolean> {
    try {
      await this.transition.execute(
        { packageId, to, actor: { type: 'SYSTEM' }, reason, expiredReason },
        now,
      );
      return true;
    } catch (error) {
      if (error instanceof HttpException) return false;
      throw error;
    }
  }
}
