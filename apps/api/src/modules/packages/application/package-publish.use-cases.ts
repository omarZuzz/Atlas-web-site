import { Inject, Injectable, UnprocessableEntityException } from '@nestjs/common';
import {
  PACKAGE_PUBLISH_ISSUE_STEPS,
  businessDateTimeToInstant,
  deadlineDaysSetting,
  deadlineTimeSetting,
  latestDeadline,
  suggestedDeadline,
  isBusinessDateTime,
  type PackagePublishCheck,
  type RoleName,
} from '@atlas/shared';
import { AuditService } from '../../audit/application/audit.service.js';
import { RolePermissionsService } from '../../roles/application/role-permissions.service.js';
import { SystemSettingsService } from '../../settings/application/system-settings.service.js';
import {
  WEB_REVALIDATOR,
  type WebRevalidator,
} from '../../../shared/web-revalidation/web-revalidator.js';
import type { ActorContext } from '../../../shared/http/request-context.js';
import {
  PACKAGE_REPOSITORY,
  type PackageRecord,
  type PackageRepository,
} from '../domain/package.js';
import { packagePublishIssues, sellableDepartures } from '../domain/package-publish.js';
import { PackageStatus } from '../domain/package-status.js';
import { PACKAGE_PUBLISH_MESSAGES as M, formatSantiagoDateTime } from './package-messages.js';
import { findPackageOrFail } from './package-support.js';
import { failIfNotSaved, findForSave } from './package-step-support.js';
import { TransitionPackageStatusUseCase } from './transition-package-status.use-case.js';

/**
 * HU-CRU-25 · criterios 1 y 3 (D-17, sin aprobación): guardar un paquete publicado se aplica de
 * inmediato y regenera su ficha pública (y la del slug anterior, si cambió).
 */
@Injectable()
export class PublishedPackageRefresher {
  constructor(@Inject(WEB_REVALIDATOR) private readonly revalidator: WebRevalidator) {}

  async afterSave(before: PackageRecord, after: PackageRecord): Promise<void> {
    if (after.status !== PackageStatus.PUBLISHED) return;
    await this.revalidator.revalidatePackage(after.slug);
    if (before.slug !== after.slug) await this.revalidator.revalidatePackage(before.slug);
  }
}

/** Claves de `system_settings` de la fecha límite sugerida (HU-CRU-30). */
export const DEADLINE_SETTING_KEYS = {
  days: 'packages.default_deadline_days',
  time: 'packages.default_deadline_time',
} as const;

/**
 * D-63 · La lista completa de lo que falta para publicar, con el paso de cada faltante, más la
 * fecha límite sugerida y la más tardía permitida (HU-CRU-30 · criterios 1 y 2).
 */
@Injectable()
export class GetPackagePublishCheckUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly settings: SystemSettingsService,
  ) {}

  async execute(id: string, now: Date = new Date()): Promise<PackagePublishCheck> {
    const pkg = await findPackageOrFail(this.packages, id);
    const stored = await this.settings.getMany(Object.values(DEADLINE_SETTING_KEYS));
    const days = deadlineDaysSetting(stored.get(DEADLINE_SETTING_KEYS.days)?.value);
    const time = deadlineTimeSetting(stored.get(DEADLINE_SETTING_KEYS.time)?.value);
    const dates = saleDates(pkg, now);
    const suggested = dates.first ? suggestedDeadline(dates.first, days, time) : null;
    return {
      ...publishCheck(pkg, now),
      // Una sugerencia ya pasada no sirve: se omite.
      suggestedDeadline: suggested && businessDateTimeToInstant(suggested) > now ? suggested : null,
      latestDeadline: dates.last ? latestDeadline(dates.last) : null,
    };
  }
}

/** Primera y última salida vendible (`AAAA-MM-DD`). */
const saleDates = (pkg: PackageRecord, now: Date) => {
  const dates = sellableDepartures(pkg, now)
    .map((departure) => departure.departureDate)
    .sort();
  return { first: dates[0] ?? null, last: dates.at(-1) ?? null };
};

const publishCheck = (
  pkg: PackageRecord,
  now: Date,
): Omit<PackagePublishCheck, 'suggestedDeadline' | 'latestDeadline'> => {
  const lastDeparture = saleDates(pkg, now).last;
  const issues = packagePublishIssues(pkg, now).map((code) => ({
    code,
    step: PACKAGE_PUBLISH_ISSUE_STEPS[code],
    message: M.issues[code](lastDeparture),
  }));
  const scheduledFor =
    pkg.publishFrom && pkg.publishFrom > now ? pkg.publishFrom.toISOString() : null;
  return { ready: issues.length === 0, issues, scheduledFor };
};

export interface SavePackageScheduleCommand {
  updatedAt: string;
  /** Fecha y hora de Santiago `AAAA-MM-DDTHH:mm`. */
  saleDeadlineAt: string | null;
  publishFrom: string | null;
}

const instant = (value: string | null): Date | null => {
  if (value === null) return null;
  if (!isBusinessDateTime(value)) throw new UnprocessableEntityException(M.invalidDateTime);
  return businessDateTimeToInstant(value);
};

/** Paso 8 (versión mínima de HU-CRU-30, D-64): fecha límite y publicación programada. */
@Injectable()
export class SavePackageScheduleUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly refresher: PublishedPackageRefresher,
    private readonly audit: AuditService,
  ) {}

  async execute(
    id: string,
    command: SavePackageScheduleCommand,
    actor: ActorContext,
    now: Date = new Date(),
  ): Promise<PackageRecord> {
    const { before, expected } = await findForSave(this.packages, id, command.updatedAt);
    const saleDeadlineAt = instant(command.saleDeadlineAt);
    const publishFrom = instant(command.publishFrom);
    // Igual que el CHECK packages_publish_window_chk, con un mensaje claro.
    if (saleDeadlineAt && publishFrom && publishFrom >= saleDeadlineAt) {
      throw new UnprocessableEntityException(M.publishFromAfterDeadline);
    }
    // Igual que el CHECK packages_published_deadline_chk: un publicado conserva una fecha futura.
    if (before.status === PackageStatus.PUBLISHED && (!saleDeadlineAt || saleDeadlineAt <= now)) {
      throw new UnprocessableEntityException(M.publishedNeedsDeadline);
    }

    failIfNotSaved(
      await this.packages.saveSchedule(
        id,
        expected,
        { saleDeadlineAt, publishFrom },
        actor.actorId,
      ),
    );
    await this.audit.record({
      userId: actor.actorId,
      action: 'package.schedule.update',
      entity: 'packages',
      entityId: id,
      before: {
        saleDeadlineAt: before.saleDeadlineAt?.toISOString() ?? null,
        publishFrom: before.publishFrom?.toISOString() ?? null,
      },
      after: {
        saleDeadlineAt: saleDeadlineAt?.toISOString() ?? null,
        publishFrom: publishFrom?.toISOString() ?? null,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    const after = await findPackageOrFail(this.packages, id);
    await this.refresher.afterSave(before, after);
    return after;
  }
}

/**
 * HU-CRU-29 adaptada (D-17, D-63): publicar un paquete completo. Si falta algo, responde 422 y el
 * formulario muestra la lista de `publish-check`. El cambio de estado pasa por el punto único.
 */
@Injectable()
export class PublishPackageUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly transition: TransitionPackageStatusUseCase,
    private readonly permissions: RolePermissionsService,
  ) {}

  async execute(
    id: string,
    updatedAt: string,
    actor: ActorContext,
    /** Roles de la sesión: los permisos se leen en cada petición (CONTEXTO). */
    roles: readonly RoleName[],
    now: Date = new Date(),
  ): Promise<PackageRecord> {
    const { before } = await findForSave(this.packages, id, updatedAt);
    const check = publishCheck(before, now);
    if (!check.ready) throw new UnprocessableEntityException(M.notReady(check.issues.length));
    if (before.publishFrom && before.publishFrom > now) {
      throw new UnprocessableEntityException(
        M.scheduled(formatSantiagoDateTime(before.publishFrom)),
      );
    }
    await this.transition.execute(
      {
        packageId: id,
        to: PackageStatus.PUBLISHED,
        actor: {
          type: 'USER',
          userId: actor.actorId,
          permissions: await this.permissions.permissionsOf(roles),
        },
        ip: actor.ip,
        userAgent: actor.userAgent,
      },
      now,
    );
    return findPackageOrFail(this.packages, id);
  }
}
