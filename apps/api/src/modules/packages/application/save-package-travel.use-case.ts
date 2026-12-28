import { Inject, Injectable, UnprocessableEntityException } from '@nestjs/common';
import type { SavePackageTravelRequest } from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  PACKAGE_REPOSITORY,
  type PackageRecord,
  type PackageRepository,
} from '../domain/package.js';
import type { PackageTravelData } from '../domain/package-travel.js';
import { PACKAGE_TRAVEL_MESSAGES as M } from './package-messages.js';
import { failIfNotSaved, findForSave, orNull } from './package-step-support.js';
import { PublishedPackageRefresher } from './package-publish.use-cases.js';
import { findPackageOrFail } from './package-support.js';

const snapshot = (data: PackageTravelData | PackageRecord) => ({
  includesFlights: data.includesFlights,
  flights: data.flights.map((segment) => ({ ...segment })),
  hotelStays: data.hotelStays.map((stay) => ({ ...stay })),
  transfers: [...data.transfers],
});

/**
 * HU-CRU-16 y HU-CRU-17 · Paso 4. D-56: un vuelo de ida y uno de regreso por paquete, escritos a
 * mano y solo informativos (sin reglas de horarios); hotel y traslados escritos a mano. Sin
 * "Incluye vuelo" no se guardan tramos. Los ítems de "Incluye" se eligen en el paso 5.
 */
@Injectable()
export class SavePackageTravelUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly audit: AuditService,
    private readonly refresher: PublishedPackageRefresher,
  ) {}

  async execute(
    id: string,
    input: SavePackageTravelRequest,
    actor: ActorContext,
  ): Promise<PackageRecord> {
    const { before, expected } = await findForSave(this.packages, id, input.updatedAt);
    const data: PackageTravelData = {
      includesFlights: input.includesFlights,
      flights: input.includesFlights
        ? input.flights.map((segment) => ({
            segmentType: segment.segmentType,
            airlineName: segment.airlineName.trim(),
            departsAtLocal: segment.departsAtLocal,
            arrivalTime: orNull(segment.arrivalTime),
          }))
        : [],
      hotelStays: input.hotelStays.map((stay) => ({
        departureId: orNull(stay.departureId),
        timing: stay.timing,
        hotelName: stay.hotelName.trim(),
        city: orNull(stay.city),
        checkInDate: stay.checkInDate,
        checkOutDate: stay.checkOutDate,
        boardBasis: orNull(stay.boardBasis),
      })),
      transfers: input.transfers.map((route) => route.trim()).filter(Boolean),
    };
    this.validate(before, data);

    failIfNotSaved(await this.packages.saveTravel(id, expected, data, actor.actorId));
    await this.audit.record({
      userId: actor.actorId,
      action: 'package.travel.update',
      entity: 'packages',
      entityId: id,
      before: snapshot(before),
      after: snapshot(data),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    const after = await findPackageOrFail(this.packages, id);
    await this.refresher.afterSave(before, after);
    return after;
  }

  private validate(before: PackageRecord, data: PackageTravelData): void {
    const fail = (message: string): never => {
      throw new UnprocessableEntityException(message);
    };
    const types = data.flights.map((segment) => segment.segmentType);
    if (new Set(types).size !== types.length) fail(M.flightTypeRepeated);
    const departures = new Set(before.departures.map((row) => row.id));
    data.hotelStays.forEach((stay, index) => {
      const n = index + 1;
      if (stay.departureId && !departures.has(stay.departureId)) fail(M.hotelDeparture(n));
      // CHECK package_hotel_stays_dates_chk. El aviso de HU-CRU-17 · criterio 2 lo da el panel.
      if (stay.checkOutDate <= stay.checkInDate) fail(M.hotelDates(n));
    });
  }
}
