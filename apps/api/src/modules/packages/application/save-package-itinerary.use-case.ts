import { Injectable, Inject, UnprocessableEntityException } from '@nestjs/common';
import type { SavePackageItineraryRequest } from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { CatalogLookupService } from '../../catalogs/application/catalog-lookup.service.js';
import { checkMediaFiles } from '../../media/application/media-checks.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import {
  PACKAGE_REPOSITORY,
  type PackageRecord,
  type PackageRepository,
} from '../domain/package.js';
import type { ItineraryDayRecord } from '../domain/package-travel.js';
import { PACKAGE_ITINERARY_MESSAGES as M } from './package-messages.js';
import { failIfNotSaved, findForSave, orNull } from './package-step-support.js';
import { PublishedPackageRefresher } from './package-publish.use-cases.js';
import { findPackageOrFail } from './package-support.js';

/**
 * HU-CRU-15 · Paso 3: itinerario. Reemplaza los días en una transacción (quedan 1..N sin huecos,
 * criterio 5) y, salvo duración manual, deja días = N y noches = N − 1 (criterio 3).
 */
@Injectable()
export class SavePackageItineraryUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly catalogs: CatalogLookupService,
    private readonly media: MediaLookupService,
    private readonly audit: AuditService,
    private readonly refresher: PublishedPackageRefresher,
  ) {}

  async execute(
    id: string,
    input: SavePackageItineraryRequest,
    actor: ActorContext,
  ): Promise<PackageRecord> {
    const { before, expected } = await findForSave(this.packages, id, input.updatedAt);
    const days = input.days.map((day): ItineraryDayRecord => ({
      dayType: day.dayType,
      portId: orNull(day.portId),
      arrivalTime: orNull(day.arrivalTime),
      departureTime: orNull(day.departureTime),
      note: orNull(day.note),
      imageMediaId: orNull(day.imageMediaId),
      descriptionOverride: orNull(day.descriptionOverride),
    }));
    await this.validate(before, days);
    const duration =
      !before.durationIsManual && days.length >= 2
        ? { days: days.length, nights: days.length - 1 }
        : null;

    failIfNotSaved(
      await this.packages.saveItinerary(id, expected, { days, duration }, actor.actorId),
    );
    await this.audit.record({
      userId: actor.actorId,
      action: 'package.itinerary.update',
      entity: 'packages',
      entityId: id,
      before: {
        days: before.itineraryDays.map((day) => ({ ...day })),
        durationDays: before.durationDays,
        durationNights: before.durationNights,
      },
      after: {
        days: days.map((day) => ({ ...day })),
        durationDays: duration?.days ?? before.durationDays,
        durationNights: duration?.nights ?? before.durationNights,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    const after = await findPackageOrFail(this.packages, id);
    await this.refresher.afterSave(before, after);
    return after;
  }

  private async validate(before: PackageRecord, days: readonly ItineraryDayRecord[]) {
    const fail = (message: string): never => {
      throw new UnprocessableEntityException(message);
    };
    const usedPorts = new Set(before.itineraryDays.map((day) => day.portId));
    const last = days.length;
    for (const [index, day] of days.entries()) {
      const n = index + 1;
      if (day.dayType === 'AT_SEA') {
        // Criterio 1 (y CHECK package_itinerary_days_sea_chk): sin puerto, horas ni imagen.
        if (day.portId || day.arrivalTime || day.departureTime || day.imageMediaId) {
          fail(M.seaWithPort(n));
        }
        continue;
      }
      if (!day.portId) fail(M.portRequired(n));
      const port = await this.catalogs.port(day.portId!);
      if (!port) fail(M.portNotFound(n));
      // Un puerto que se desactivó puede quedarse en el día que ya lo tenía.
      if (!port!.isActive && !usedPorts.has(port!.id)) fail(M.portInactive(n));
      if (n === 1 && day.arrivalTime) fail(M.firstDayArrival);
      if (n === last && last > 1 && day.departureTime) fail(M.lastDayDeparture(n));
      if (day.arrivalTime && day.departureTime && day.departureTime <= day.arrivalTime) {
        fail(M.departureBeforeArrival(n));
      }
    }
    const images = days.flatMap((day) => (day.imageMediaId ? [day.imageMediaId] : []));
    if (images.length > 0) {
      await checkMediaFiles(this.media, images, 'photo', {
        notFound: M.imageNotFound,
        profile: M.imageProfile,
      });
    }
  }
}
