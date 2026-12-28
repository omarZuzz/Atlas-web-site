import {
  ConflictException,
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { toBusinessDate, type SavePackageDeparturesRequest } from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  PACKAGE_REPOSITORY,
  type PackageRecord,
  type PackageRepository,
} from '../domain/package.js';
import type { DepartureData, PackageDeparturesData } from '../domain/package-dates.js';
import { PACKAGE_DEPARTURE_MESSAGES as M, PACKAGE_MESSAGES } from './package-messages.js';
import { PublishedPackageRefresher } from './package-publish.use-cases.js';
import { findPackageOrFail } from './package-support.js';

const orNull = (text: string | null | undefined): string | null => text?.trim() || null;

const snapshot = (data: PackageDeparturesData | PackageRecord) => ({
  dateMode: data.dateMode,
  faresByDeparture: data.faresByDeparture,
  departures: data.departures.map((row) => ({
    id: row.id,
    departureDate: row.departureDate,
    returnDate: row.returnDate,
    priceFromUsd: row.priceFromUsd,
    taxesUsd: row.taxesUsd,
    capacity: row.capacity,
    status: row.status,
    saleClosesAt: row.saleClosesAt?.toISOString() ?? null,
  })),
});

/**
 * HU-CRU-11 y HU-CRU-12 · Paso 2: modalidad de fechas y salidas, en una transacción. Las salidas
 * que no vienen se eliminan con sus tarifas (así se aplica el cambio de varias salidas a fecha
 * única, que el panel confirma antes). El precio "desde" es opcional mientras es borrador (D-49).
 */
@Injectable()
export class SavePackageDeparturesUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly audit: AuditService,
    private readonly refresher: PublishedPackageRefresher,
  ) {}

  async execute(
    id: string,
    input: SavePackageDeparturesRequest,
    actor: ActorContext,
    now: Date = new Date(),
  ): Promise<PackageRecord> {
    const before = await findPackageOrFail(this.packages, id);
    const expected = new Date(input.updatedAt);
    if (before.updatedAt.getTime() !== expected.getTime()) {
      throw new ConflictException(PACKAGE_MESSAGES.conflict);
    }
    const today = toBusinessDate(now);
    const data = this.normalize(input);
    this.validate(before, data, today);

    const saved = await this.packages.saveDepartures(id, expected, data, actor.actorId, today);
    if (!saved) throw new ConflictException(PACKAGE_MESSAGES.conflict);

    await this.audit.record({
      userId: actor.actorId,
      action: 'package.departures.update',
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

  private normalize(input: SavePackageDeparturesRequest): PackageDeparturesData {
    return {
      dateMode: input.dateMode,
      // Con fecha única hay una sola salida: una tabla de tarifas sirve para ella (criterio 3).
      faresByDeparture: input.dateMode === 'MULTIPLE' && input.faresByDeparture,
      departures: input.departures.map((row): DepartureData => ({
        id: orNull(row.id),
        departureDate: row.departureDate,
        returnDate: row.returnDate,
        priceFromUsd: orNull(row.priceFromUsd),
        taxesUsd: orNull(row.taxesUsd),
        capacity: row.capacity ?? null,
        status: row.status,
        saleClosesAt: row.saleClosesAt ? new Date(row.saleClosesAt) : null,
      })),
    };
  }

  private validate(before: PackageRecord, data: PackageDeparturesData, today: string): void {
    const fail = (message: string): never => {
      throw new UnprocessableEntityException(message);
    };
    if (data.dateMode === 'SINGLE' && data.departures.length > 1) {
      fail(M.singleOnlyOne(data.departures.length));
    }
    const existing = new Map(before.departures.map((row) => [row.id, row]));
    const rowByDate = new Map<string, number>();
    data.departures.forEach((row, index) => {
      const n = index + 1;
      const previous = row.id ? existing.get(row.id) : undefined;
      if (row.id && !previous) fail(M.notFound(n));
      const firstRow = rowByDate.get(row.departureDate);
      if (firstRow) fail(M.duplicated(row.departureDate, firstRow, n));
      rowByDate.set(row.departureDate, n);
      // Una salida que ya zarpó puede quedar como está; nueva o con otra fecha, debe ser futura.
      if (row.departureDate <= today && previous?.departureDate !== row.departureDate) {
        fail(M.past(n, row.departureDate));
      }
      if (row.returnDate < row.departureDate) fail(M.returnBefore(n));
      if (row.status === 'EXPIRED' && previous?.status !== 'EXPIRED') fail(M.expiredManual(n));
      if (row.saleClosesAt && toBusinessDate(row.saleClosesAt) > row.departureDate) {
        fail(M.saleClosesAfter(n));
      }
    });
    if (data.faresByDeparture && !before.faresByDeparture) {
      const general = before.fares.filter((fare) => fare.departureId === null).length;
      if (general > 0) fail(M.faresWithoutDeparture(general));
    }
  }
}
