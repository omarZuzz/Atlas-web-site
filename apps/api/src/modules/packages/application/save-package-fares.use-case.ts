import {
  ConflictException,
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { fareKey, toBusinessDate, type SavePackageFaresRequest } from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { CatalogLookupService } from '../../catalogs/application/catalog-lookup.service.js';
import {
  PACKAGE_REPOSITORY,
  type PackageRecord,
  type PackageRepository,
} from '../domain/package.js';
import type { FareData } from '../domain/package-dates.js';
import { PACKAGE_FARE_MESSAGES as M, PACKAGE_MESSAGES } from './package-messages.js';
import { PublishedPackageRefresher } from './package-publish.use-cases.js';
import { findPackageOrFail } from './package-support.js';

const orNull = (text: string | null | undefined): string | null => text?.trim() || null;

/** Compara montos USD sin `number`: `'1048.5'` vs `'1048.50'`. */
const cents = (value: string): bigint => {
  const [units = '0', decimals = ''] = value.split('.');
  return BigInt(units) * 100n + BigInt(decimals.padEnd(2, '0'));
};

const faresSnapshot = (record: PackageRecord) => {
  const variants = new Map(record.fareVariants.map((variant) => [variant.id, variant.name]));
  return record.fares.map((fare) => ({
    cabinCategoryId: fare.cabinCategoryId,
    variantName: fare.variantId ? (variants.get(fare.variantId) ?? null) : null,
    departureId: fare.departureId,
    isGuaranteed: fare.isGuaranteed,
    occupancy: fare.occupancy,
    programPriceUsd: fare.programPriceUsd,
    taxesUsd: fare.taxesUsd,
    previousPriceUsd: fare.previousPriceUsd,
  }));
};

/**
 * HU-CRU-13 · Tarifas por cabina. Reemplaza la tabla completa en una transacción, crea en línea
 * las variantes nuevas y recalcula el precio "desde" de cada salida y del paquete (criterio 2).
 */
@Injectable()
export class SavePackageFaresUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly catalogs: CatalogLookupService,
    private readonly audit: AuditService,
    private readonly refresher: PublishedPackageRefresher,
  ) {}

  async execute(
    id: string,
    input: SavePackageFaresRequest,
    actor: ActorContext,
    now: Date = new Date(),
  ): Promise<PackageRecord> {
    const before = await findPackageOrFail(this.packages, id);
    const expected = new Date(input.updatedAt);
    if (before.updatedAt.getTime() !== expected.getTime()) {
      throw new ConflictException(PACKAGE_MESSAGES.conflict);
    }
    const fares = input.fares.map((fare): FareData => ({
      cabinCategoryId: fare.cabinCategoryId,
      variantName: orNull(fare.variantName)?.replace(/\s+/g, ' ') ?? null,
      departureId: orNull(fare.departureId),
      isGuaranteed: fare.isGuaranteed,
      occupancy: fare.occupancy,
      programPriceUsd: fare.programPriceUsd,
      taxesUsd: fare.taxesUsd,
      previousPriceUsd: orNull(fare.previousPriceUsd),
    }));
    await this.validate(before, fares);

    const saved = await this.packages.saveFares(
      id,
      expected,
      fares,
      actor.actorId,
      toBusinessDate(now),
    );
    if (!saved) throw new ConflictException(PACKAGE_MESSAGES.conflict);
    const after = await findPackageOrFail(this.packages, id);

    await this.audit.record({
      userId: actor.actorId,
      action: 'package.fares.update',
      entity: 'packages',
      entityId: id,
      before: { fares: faresSnapshot(before), minPriceUsd: before.minPriceUsd },
      after: { fares: faresSnapshot(after), minPriceUsd: after.minPriceUsd },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    await this.refresher.afterSave(before, after);
    return after;
  }

  private async validate(before: PackageRecord, fares: readonly FareData[]): Promise<void> {
    const fail = (message: string): never => {
      throw new UnprocessableEntityException(message);
    };
    // Criterio 3 y validación del campo: solo categorías activas del barco del paquete. Una que se
    // desactivó después puede quedarse en la tarifa que ya la usaba.
    const categories = new Map(
      (await this.catalogs.cabinCategories(before.shipId)).map((row) => [row.id, row]),
    );
    const inUse = new Set(before.fares.map((fare) => fare.cabinCategoryId));
    const departures = new Set(before.departures.map((row) => row.id));
    const rowByKey = new Map<string, number>();
    fares.forEach((fare, index) => {
      const n = index + 1;
      const category = categories.get(fare.cabinCategoryId);
      if (!category || (!category.isActive && !inUse.has(category.id))) fail(M.category(n));
      if (fare.departureId && !departures.has(fare.departureId)) fail(M.departure(n));
      if (!fare.departureId && before.faresByDeparture) fail(M.departureRequired(n));
      if (
        fare.previousPriceUsd !== null &&
        cents(fare.previousPriceUsd) <= cents(fare.programPriceUsd)
      ) {
        fail(M.previousPrice(n));
      }
      const key = fareKey(fare);
      const first = rowByKey.get(key);
      if (first) fail(M.duplicated(first, n));
      rowByKey.set(key, n);
    });
  }
}
